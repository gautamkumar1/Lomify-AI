from __future__ import annotations

import base64
import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from pydantic import BaseModel, Field, conint
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.dependencies import get_db
from app.domain.audit import AuditEvent, audit_log
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_chunk_model import DocumentChunkModel
from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
from app.llm.errors import AzureOpenAIError
from app.orchestration.document_service import DocumentIngestionError, DocumentService
from app.orchestration.retrieval_service import RetrievalService
from workers.tasks.document_pipeline_task import run_document_ingestion_task


router = APIRouter(prefix="/documents", tags=["documents"])
logger = logging.getLogger(__name__)


class DocumentUploadResponse(BaseModel):
    document_id: UUID
    status: str = DocumentStatus.PENDING.value


class DocumentItem(BaseModel):
    id: UUID
    filename: str
    content_type: str
    status: str
    created_at: str
    chunk_count: int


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
    chunk_id: UUID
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
    file: Annotated[UploadFile, File(..., description="Document file to ingest")],
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> DocumentUploadResponse:
    """Upload a document, enqueue background ingestion (extract, chunk, embed), and return document id. Chunks are 0 until the worker completes."""
    try:
        content = await file.read()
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

    await set_request_tenant_id(session, current_user.tenant_id)
    doc = DocumentModel(
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        filename=file.filename or "upload",
        content_type=file.content_type or "application/octet-stream",
        status=DocumentStatus.PENDING.value,
    )
    session.add(doc)
    await session.flush()

    file_content_base64 = base64.b64encode(content).decode("ascii")
    run_document_ingestion_task.delay(
        document_id=str(doc.id),
        file_content_base64=file_content_base64,
        filename=file.filename or "upload",
        content_type=file.content_type or "application/octet-stream",
        tenant_id=str(current_user.tenant_id),
        user_id=str(current_user.id),
    )

    logger.info(
        "Document upload enqueued",
        extra={"document_id": str(doc.id), "tenant_id": str(current_user.tenant_id)},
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
    return DocumentUploadResponse(document_id=doc.id, status=DocumentStatus.PENDING.value)


@router.get(
    "",
    response_model=DocumentsListResponse,
)
async def list_documents(
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> DocumentsListResponse:
    """Return all documents for the current tenant with chunk counts."""
    # Ensure RLS context is set for this session as well.
    await set_request_tenant_id(session, current_user.tenant_id)

    stmt = (
        select(
            DocumentModel.id,
            DocumentModel.filename,
            DocumentModel.content_type,
            DocumentModel.status,
            DocumentModel.created_at,
            func.count(DocumentChunkModel.id).label("chunk_count"),
        )
        .join(
            DocumentChunkModel,
            DocumentChunkModel.document_id == DocumentModel.id,
            isouter=True,
        )
        .where(DocumentModel.tenant_id == current_user.tenant_id)
        .group_by(
            DocumentModel.id,
            DocumentModel.filename,
            DocumentModel.content_type,
            DocumentModel.status,
            DocumentModel.created_at,
        )
        .order_by(DocumentModel.created_at.desc())
    )
    result = await session.execute(stmt)
    rows = result.all()

    documents = [
        DocumentItem(
            id=row.id,
            filename=row.filename,
            content_type=row.content_type,
            status=row.status,
            created_at=row.created_at.isoformat(),
            chunk_count=row.chunk_count or 0,
        )
        for row in rows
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
) -> None:
    """Delete a document and its chunks. Only documents belonging to the current tenant can be deleted."""
    ip, user_agent = _client_info(request)
    await set_request_tenant_id(session, current_user.tenant_id)
    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
            DocumentModel.tenant_id == current_user.tenant_id,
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
    await session.delete(doc)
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

    results = [
        DocumentSearchResultItem(
            document_id=chunk.document_id,
            chunk_id=chunk.id,
            chunk_index=chunk.chunk_index,
            content=chunk.content,
            score=chunk.similarity_score,
        )
        for chunk in chunks
    ]
    return DocumentSearchResponse(results=results)

