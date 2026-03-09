"""Celery task for document ingestion pipeline: extract, chunk, embed, store. Enqueued by upload endpoint."""
from __future__ import annotations

import asyncio
import base64
import logging
from uuid import UUID

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.document_model import DocumentStatus
from app.infrastructure.database.session import async_session_maker
from app.orchestration.document_service import DocumentIngestionError, DocumentService

from workers.celery_app import app

logger = structlog.get_logger(__name__)
_std_logger = logging.getLogger(__name__)

# Retry: exponential backoff, max 5 retries (countdown 2^retries seconds)
_MAX_RETRIES = 5


@app.task(bind=True)
def run_document_ingestion_task(
    self: "run_document_ingestion_task",
    document_id: str,
    file_content_base64: str,
    filename: str,
    content_type: str,
    tenant_id: str,
    user_id: str,
) -> dict:
    """
    Run full document ingestion for an existing document row: extract text, chunk, embed, store chunks.
    The document row must already exist (created by the upload endpoint). Propagates tenant_id for RLS.
    Retries on transient failures with exponential backoff. Do not retry on DocumentIngestionError (validation).
    """
    doc_uuid = UUID(document_id)
    tenant_uuid = UUID(tenant_id)
    user_uuid = UUID(user_id)
    tenant_str = tenant_id

    _std_logger.info(
        "run_document_ingestion_task started",
        extra={
            "task_id": self.request.id,
            "document_id": document_id,
            "tenant_id": tenant_str,
        },
    )
    structlog.contextvars.bind_contextvars(
        tenant_id=tenant_str,
        task_id=self.request.id,
        document_id=document_id,
    )

    try:
        content = base64.b64decode(file_content_base64)
    except Exception as e:
        _std_logger.exception("run_document_ingestion_task: invalid base64 content")
        raise

    try:
        result = asyncio.run(
            _run_ingestion(
                document_id=doc_uuid,
                file_content=content,
                filename=filename,
                content_type=content_type,
                tenant_id=tenant_uuid,
                user_id=user_uuid,
            )
        )
    except DocumentIngestionError:
        # Do not retry validation / unsupported type / empty content
        raise
    except Exception as e:
        _std_logger.warning(
            "run_document_ingestion_task retrying",
            extra={
                "task_id": self.request.id,
                "document_id": document_id,
                "tenant_id": tenant_str,
                "retries": self.request.retries or 0,
                "error": str(e),
            },
        )
        raise self.retry(
            exc=e,
            countdown=2 ** (self.request.retries or 0),
            max_retries=_MAX_RETRIES,
        )

    _std_logger.info(
        "run_document_ingestion_task completed",
        extra={
            "task_id": self.request.id,
            "document_id": document_id,
            "tenant_id": tenant_str,
            "chunks": result["chunks"],
        },
    )
    return result


async def _run_ingestion(
    document_id: UUID,
    file_content: bytes,
    filename: str,
    content_type: str,
    tenant_id: UUID,
    user_id: UUID,
) -> dict:
    """Execute document ingestion: set PROCESSING, extract/chunk/embed/store, set READY or FAILED."""
    async with async_session_maker() as session:
        service = DocumentService(session=session)
        try:
            await session.begin()
            await service.update_document_status(document_id, tenant_id, DocumentStatus.PROCESSING)
            await session.commit()
        except Exception:
            await session.rollback()
            raise

        try:
            await session.begin()
            _, chunk_count = await service.ingest_document(
                file_content=file_content,
                filename=filename,
                content_type=content_type,
                tenant_id=tenant_id,
                user_id=user_id,
                document_id=document_id,
            )
            await service.update_document_status(document_id, tenant_id, DocumentStatus.READY)
            await session.commit()
            return {"document_id": str(document_id), "chunks": chunk_count}
        except DocumentIngestionError:
            await session.rollback()
            await session.begin()
            await service.update_document_status(document_id, tenant_id, DocumentStatus.FAILED)
            await session.commit()
            raise
        except Exception:
            await session.rollback()
            try:
                await session.begin()
                await service.update_document_status(document_id, tenant_id, DocumentStatus.FAILED)
                await session.commit()
            except Exception:
                await session.rollback()
            raise
