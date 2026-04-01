"""Celery task: transcribe audio via Azure OpenAI gpt-4o-transcribe, 
then ingest transcript into existing RAG pipeline."""
from __future__ import annotations

import asyncio
import logging
import os
import tempfile
from uuid import UUID

import structlog
from workers.celery_app import app

logger = structlog.get_logger(__name__)
_std_logger = logging.getLogger(__name__)
_MAX_RETRIES = 3


@app.task(bind=True)
def run_transcription_task(
    self,
    blob_path: str,
    filename: str,
    tenant_id: str,
    user_id: str,
    document_id: str,
    **kwargs,
) -> dict:
    """
    1. Download audio from Azure Blob Storage
    2. Transcribe via Azure OpenAI gpt-4o-transcribe
    3. Feed transcript into existing RAG pipeline (ingest_document)
    4. Update document status to READY or FAILED
    """
    structlog.contextvars.bind_contextvars(
        tenant_id=tenant_id,
        task_id=self.request.id,
    )
    _std_logger.info(
        "run_transcription_task started",
        extra={"task_id": self.request.id, "tenant_id": tenant_id, "document_id": document_id},
    )
    try:
        asyncio.run(_run_async(
            blob_path=blob_path,
            filename=filename,
            tenant_id=UUID(tenant_id),
            user_id=UUID(user_id),
            document_id=UUID(document_id),
        ))
        _std_logger.info(
            "run_transcription_task completed",
            extra={"task_id": self.request.id, "document_id": document_id},
        )
        return {"status": "completed", "document_id": document_id}
    except Exception as e:
        _std_logger.warning(
            "run_transcription_task retrying",
            extra={"task_id": self.request.id, "retries": self.request.retries, "error": str(e)},
        )
        raise self.retry(
            exc=e,
            countdown=2 ** (self.request.retries or 0),
            max_retries=_MAX_RETRIES,
        )


async def _run_async(
    *,
    blob_path: str,
    filename: str,
    tenant_id: UUID,
    user_id: UUID,
    document_id: UUID,
) -> None:
    from app.core.config import get_settings
    from app.infrastructure.blob_storage import download_audio
    from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
    from app.infrastructure.database.session import async_session_maker
    from app.llm.azure_openai_service import AzureOpenAIService
    from app.orchestration.document_service import DocumentService
    from sqlalchemy import select
    import openai

    settings = get_settings()

    async with async_session_maker() as session:
        # Fetch document and mark PROCESSING
        result = await session.execute(
            select(DocumentModel).where(DocumentModel.id == document_id)
        )
        doc = result.scalar_one_or_none()
        if not doc:
            raise RuntimeError(f"Document {document_id} not found")

        doc.status = DocumentStatus.PROCESSING.value
        await session.commit()

        try:
            # 1. Download audio bytes from Azure Blob
            audio_bytes = download_audio(blob_path)

            # 2. Write to temp file and call Azure OpenAI transcription
            ext = os.path.splitext(filename)[1].lower() or ".mp3"
            with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
                tmp.write(audio_bytes)
                tmp_path = tmp.name

            try:
                client = openai.AzureOpenAI(
                    api_key=settings.azure_openai_api_key,
                    azure_endpoint=settings.azure_openai_endpoint,
                    api_version="2025-03-01-preview",
                )
                with open(tmp_path, "rb") as audio_file:
                    transcription = client.audio.transcriptions.create(
                        model=settings.azure_openai_transcription_deployment,
                        file=audio_file,
                        response_format="text",
                    )
                transcript_text = (
                    transcription if isinstance(transcription, str) else transcription.text
                )
                doc.transcript = transcript_text
                await session.commit()
            finally:
                os.unlink(tmp_path)

            # 3. Feed transcript into existing RAG pipeline as plain text
            service = DocumentService(
                session=session,
                llm_service=AzureOpenAIService(),
            )
            await service.ingest_document(
                file_content=transcript_text.encode("utf-8"),
                filename=filename,
                content_type="text/plain",
                tenant_id=tenant_id,
                user_id=user_id,
                document_id=document_id,
            )
            # ingest_document sets status to READY on success

        except Exception:
            doc.status = DocumentStatus.FAILED.value
            await session.commit()
            raise
