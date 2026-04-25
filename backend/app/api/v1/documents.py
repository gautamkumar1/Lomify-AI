from __future__ import annotations

import io
import json
import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.responses import Response
from pydantic import BaseModel, Field, conint
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.dependencies import get_db
from app.domain.audit import AuditEvent, audit_log
from app.infrastructure.blob_storage import download_document, generate_sas_url
from app.infrastructure.blob_storage import upload_document as upload_document_to_blob
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
from app.infrastructure.database.models.tenant_model import TenantModel
from app.llm.errors import AzureOpenAIError
from app.orchestration.document_external_cleanup import cleanup_document_external_storage
from app.orchestration.retrieval_service import RetrievalService


router = APIRouter(prefix="/documents", tags=["documents"])
logger = logging.getLogger(__name__)


class DocumentUploadResponse(BaseModel):
    document_id: UUID
    status: str = DocumentStatus.INDEXING.value


class DocumentItem(BaseModel):
    id: UUID
    filename: str
    user_id: UUID
    content_type: str
    scope: str
    status: str
    created_at: str
    chunk_count: int
    file_size: int

class DocumentsListResponse(BaseModel):
    documents: list[DocumentItem]


class DocumentSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, description="Search query text")
    top_k: conint(ge=1, le=50) | None = Field(
        default=None,
        description="Number of chunks to return (default 5, max 50)",
    )


class DocumentSearchResultItem(BaseModel):
    document_id: UUID
    chunk_id: str  # Azure Search document id
    chunk_index: int
    content: str
    score: float


class DocumentSearchResponse(BaseModel):
    results: list[DocumentSearchResultItem]


def _client_info(request: Request) -> tuple[str | None, str | None]:
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    return ip, user_agent


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
)
async def upload_document(
    request: Request,
    background_tasks: BackgroundTasks,
    file: Annotated[UploadFile, File(..., description="Document file to ingest")],
    current_user: CurrentUser,
    scope: Annotated[str, Form()] = "private",
    session: AsyncSession = Depends(get_db),
) -> DocumentUploadResponse:
    """Upload a document to Azure Blob; Azure AI Search indexer will chunk and embed. Returns document id and status INDEXING."""
    try:
        content = await file.read()
        file_size = len(content)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "file_read_error", "message": "Failed to read uploaded file"},
        )

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "empty_file", "message": "Uploaded file is empty"},
        )
    scope = (scope or "private").strip().lower()
    if scope not in {"private", "tenant"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_scope", "message": "scope must be 'private' or 'tenant'"},
        )

    await set_request_tenant_id(session, current_user.tenant_id)
    filename = file.filename or "upload"
    content_type = file.content_type or "application/octet-stream"
    doc = DocumentModel(
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        filename=filename,
        content_type=content_type,
        status=DocumentStatus.INDEXING.value,
        scope=scope,
        blob_path=None,
        chunk_count=0,
        file_size=file_size,
    )
    session.add(doc)
    await session.flush()

    try:
        blob_path = upload_document_to_blob(
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
            filename=filename,
            content=content,
            content_type=content_type,
        )
    except Exception as e:
        logger.exception("Blob upload failed for document %s", doc.id)
        doc.status = DocumentStatus.FAILED.value
        await session.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "blob_upload_failed", "message": "Failed to upload file to storage"},
        ) from e

    doc.blob_path = blob_path
    await session.commit()

    # Replace run_indexer() with app-side ingestion background task.
    background_tasks.add_task(
        _run_ingestion,
        file_content=content,
        filename=filename,
        content_type=content_type,
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        document_id=doc.id,
    )

    logger.info(
        "Document uploaded to Blob",
        extra={"document_id": str(doc.id), "tenant_id": str(current_user.tenant_id), "blob_path": blob_path},
    )
    ip, user_agent = _client_info(request)
    audit_log(
        AuditEvent(
            action="document_upload",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
            resource_type="document",
            resource_id=str(doc.id),
            ip=ip,
            user_agent=user_agent,
        )
    )
    return DocumentUploadResponse(document_id=doc.id, status=DocumentStatus.INDEXING.value)


async def _run_ingestion(
    *,
    file_content: bytes,
    filename: str,
    content_type: str,
    tenant_id: UUID,
    user_id: UUID,
    document_id: UUID,
) -> None:
    """Background task: chunk, embed and push document to Azure Search."""
    from app.infrastructure.database.session import async_session_maker
    from app.orchestration.document_service import DocumentService
    from app.llm.azure_openai_service import AzureOpenAIService

    async with async_session_maker() as session:
        service = DocumentService(
            session=session,
            llm_service=AzureOpenAIService(),
        )
        await service.ingest_document(
            file_content=file_content,
            filename=filename,
            content_type=content_type,
            tenant_id=tenant_id,
            user_id=user_id,
            document_id=document_id,
        )


@router.get(
    "",
    response_model=DocumentsListResponse,
)
async def list_documents(
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> DocumentsListResponse:
    """Return all documents for the current tenant (chunk_count from DocumentModel; Azure indexer may update it separately)."""
    await set_request_tenant_id(session, current_user.tenant_id)

    tenant_branch_id = await session.execute(
        select(TenantModel.branch_id).where(TenantModel.id == current_user.tenant_id)
    )
    tenant_branch_id = tenant_branch_id.scalar_one_or_none()

    allowed_conditions = [
        and_(
            DocumentModel.scope == "tenant",
            DocumentModel.tenant_id == current_user.tenant_id,
        ),
        and_(
            DocumentModel.scope == "private",
            DocumentModel.user_id == current_user.id,
        ),
    ]
    if tenant_branch_id is not None:
        allowed_conditions.append(
            and_(
                DocumentModel.scope == "branch",
                DocumentModel.branch_id == tenant_branch_id,
            )
        )

    from app.infrastructure.document_extraction import AUDIO_CONTENT_TYPES
    from sqlalchemy import not_

    stmt = (
        select(DocumentModel)
        .where(or_(*allowed_conditions))
        .where(not_(DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES)))
        .order_by(DocumentModel.created_at.desc())
    )
    result = await session.execute(stmt)
    rows = result.scalars().all()

    documents = [
        DocumentItem(
            id=doc.id,
            filename=doc.filename,
            user_id=doc.user_id,
            content_type=doc.content_type,
            scope=doc.scope,
            status=doc.status,
            created_at=doc.created_at.isoformat(),
            chunk_count=doc.chunk_count or 0,
            file_size=doc.file_size or 0,
        )
        for doc in rows
    ]
    return DocumentsListResponse(documents=documents)


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_document(
    request: Request,
    document_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> Response:
    """Delete a document: remove from Blob, delete chunks in Azure Search, then delete DB row."""
    ip, user_agent = _client_info(request)
    await set_request_tenant_id(session, current_user.tenant_id)
    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
        )
    )
    doc = result.scalars().first()
    if not doc:
        audit_log(
            AuditEvent(
                action="document_delete",
                outcome="failure",
                actor_id=current_user.id,
                tenant_id=current_user.tenant_id,
                resource_type="document",
                resource_id=str(document_id),
                details="document_not_found",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_not_found", "message": "Document not found"},
        )
    if doc.scope == "branch":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "branch_document_delete_forbidden",
                "message": "Branch-level documents can only be deleted by admin",
            },
        )
    if doc.scope not in {"tenant", "private"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "document_scope_forbidden", "message": "Document cannot be deleted from this endpoint"},
        )
    external_failures = cleanup_document_external_storage(
        document_id=doc.id,
        blob_path=doc.blob_path,
    )
    await session.delete(doc)
    await session.commit()
    if external_failures:
        audit_log(
            AuditEvent(
                action="document_delete",
                outcome="partial",
                actor_id=current_user.id,
                tenant_id=current_user.tenant_id,
                resource_type="document",
                resource_id=str(document_id),
                details=json.dumps(
                    {
                        "code": "document_delete_partial",
                        "external_failures": [
                            {"document_id": str(f.document_id), "stage": f.stage, "detail": f.detail}
                            for f in external_failures
                        ],
                    },
                    default=str,
                ),
                ip=ip,
                user_agent=user_agent,
            )
        )
        logger.warning(
            "Document deleted from DB with external cleanup failures",
            extra={"document_id": str(document_id), "tenant_id": str(current_user.tenant_id)},
        )
        return JSONResponse(
            status_code=status.HTTP_207_MULTI_STATUS,
            content={
                "code": "document_delete_partial",
                "message": "Document removed from the database but blob or search cleanup failed.",
                "document_id": str(doc.id),
                "external_failures": [
                    {"document_id": str(f.document_id), "stage": f.stage, "detail": f.detail}
                    for f in external_failures
                ],
            },
        )

    audit_log(
        AuditEvent(
            action="document_delete",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
            resource_type="document",
            resource_id=str(document_id),
            ip=ip,
            user_agent=user_agent,
        )
    )
    logger.info(
        "Document deleted",
        extra={"document_id": str(document_id), "tenant_id": str(current_user.tenant_id)},
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/search",
    response_model=DocumentSearchResponse,
)
async def search_documents(
    body: DocumentSearchRequest,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> DocumentSearchResponse:
    """Search document chunks by semantic similarity using pgvector retrieval."""
    if not body.query or not body.query.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "validation_error", "message": "query must not be empty"},
        )

    top_k = body.top_k or 5

    service = RetrievalService(session=session)
    try:
        chunks = await service.retrieve_relevant_chunks(
            query=body.query,
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            top_k=top_k,
        )
    except AzureOpenAIError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": e.code, "message": e.message},
        )
    except Exception as e:  # pragma: no cover
        logger.exception("Document search failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "internal_error", "message": "Unexpected error during document search"},
        ) from e

    results = []
    for chunk in chunks:
        if not chunk.document_id:
            continue
        try:
            doc_uuid = UUID(chunk.document_id)
        except ValueError:
            continue
        results.append(
            DocumentSearchResultItem(
                document_id=doc_uuid,
                chunk_id=chunk.id,
                chunk_index=chunk.chunk_index,
                content=chunk.content,
                score=chunk.similarity_score,
            )
        )
    return DocumentSearchResponse(results=results)


@router.get(
    "/{document_id}/view",
)
async def view_document(
    request: Request,
    document_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """View a PDF document inline (no blob URL exposure)."""
    await set_request_tenant_id(session, current_user.tenant_id)

    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
        )
    )
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_not_found", "message": "Document not found"},
        )

    allowed = False
    if doc.scope == "private":
        allowed = doc.user_id == current_user.id
    elif doc.scope == "tenant":
        allowed = doc.tenant_id == current_user.tenant_id
    elif doc.scope == "branch":
        tenant_branch_id = await session.execute(
            select(TenantModel.branch_id).where(TenantModel.id == current_user.tenant_id)
        )
        tenant_branch_id = tenant_branch_id.scalar_one_or_none()
        allowed = doc.branch_id == tenant_branch_id

    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "document_view_forbidden", "message": "Document cannot be viewed"},
        )

    if doc.status != DocumentStatus.READY.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "document_still_processing", "message": "Document is still processing"},
        )

    if doc.blob_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_file_not_found", "message": "Document file not found"},
        )

    if doc.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "document_not_pdf", "message": "Only PDF documents can be viewed inline"},
        )

    pdf_bytes = download_document(doc.blob_path)
    pdf_file = io.BytesIO(pdf_bytes)
    ip, user_agent = _client_info(request)
    audit_log(
        AuditEvent(
            action="document_view",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
            resource_type="document",
            resource_id=str(document_id),
            ip=ip,
            user_agent=user_agent,
        )
    )

    return StreamingResponse(
        pdf_file,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{doc.filename}"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        },
    )


@router.get(
    "/{document_id}/url",
)
async def get_document_url(
    request: Request,
    document_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> JSONResponse:
    """Return a short-lived SAS URL for tenant/private documents."""
    await set_request_tenant_id(session, current_user.tenant_id)

    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
        )
    )
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_not_found", "message": "Document not found"},
        )

    allowed = False
    if doc.scope == "private":
        allowed = doc.user_id == current_user.id
    elif doc.scope == "tenant":
        allowed = doc.tenant_id == current_user.tenant_id
    elif doc.scope == "branch":
        tenant_branch_id = await session.execute(
            select(TenantModel.branch_id).where(TenantModel.id == current_user.tenant_id)
        )
        tenant_branch_id = tenant_branch_id.scalar_one_or_none()
        allowed = doc.branch_id == tenant_branch_id

    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "document_view_forbidden", "message": "Document cannot be viewed"},
        )

    if doc.scope == "branch":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "branch_document_download_not_allowed",
                "message": "Branch documents cannot be downloaded from this endpoint",
            },
        )

    if doc.status != DocumentStatus.READY.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "document_still_processing", "message": "Document is still processing"},
        )

    if doc.blob_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_file_not_found", "message": "Document file not found"},
        )

    sas_url = generate_sas_url(doc.blob_path, expiry_minutes=60)
    ip, user_agent = _client_info(request)
    audit_log(
        AuditEvent(
            action="document_url_requested",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
            resource_type="document",
            resource_id=str(document_id),
            ip=ip,
            user_agent=user_agent,
        )
    )

    

