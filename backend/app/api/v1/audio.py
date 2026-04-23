"""Audio file upload, list, and delete routes.
Uses same DocumentModel as documents but filtered to audio content types.
Processing: upload to Blob under audio/ prefix → Celery transcription task → RAG pipeline."""
from __future__ import annotations

import json
import logging
import os
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import JSONResponse, StreamingResponse
from openai import (
    APIConnectionError,
    APIError,
    APITimeoutError,
    AsyncAzureOpenAI,
    AuthenticationError,
    RateLimitError,
)
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import Response

from app.api.deps import CurrentUser
from app.core.config import get_settings
from app.core.dependencies import get_db
from app.domain.audit import AuditEvent, audit_log
from app.infrastructure.blob_storage import upload_audio
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
from app.infrastructure.document_extraction import AUDIO_CONTENT_TYPES, AUDIO_EXTENSIONS
from app.infrastructure.database.session import async_session_maker
from app.llm.errors import (
    AzureOpenAIAuthError,
    AzureOpenAIError,
    AzureOpenAIRateLimitError,
    AzureOpenAIServiceError,
    AzureOpenAITimeoutError,
)
from app.orchestration.document_external_cleanup import cleanup_document_external_storage

router = APIRouter(prefix="/audio", tags=["audio"])
logger = logging.getLogger(__name__)


_INSIGHTS_SYSTEM_PROMPT = """You are an AI assistant that analyzes transcripts from voice recordings and meetings.
Analyze the transcript and return insights in the following exact JSON structure:
{
  "summary": "2-3 sentence overview of what was discussed",
  "key_topics": ["topic 1", "topic 2", "topic 3"],
  "action_items": ["action 1", "action 2"],
  "sentiment": {
    "overall": "positive|neutral|negative|mixed",
    "explanation": "one sentence explanation"
  },
  "strategic_insights": {
    "what_was_decided": "One clear sentence on the key outcome. If nothing was decided, write null.",
    "next_steps": [
      {
        "step": 1,
        "title": "Short title",
        "description": "Concrete actionable description of how to execute",
        "owner": "Name or role if mentioned in transcript, otherwise null",
        "timeline": "Urgency if mentioned in transcript (e.g. 'by Friday', 'this week'). If not mentioned, suggest one based on context (immediate / this week / this month)."
      }
    ],
    "note": "Only include what is grounded in the transcript. For anything not explicitly mentioned, make a reasonable suggestion based on context and mark it as suggested."
  }
}
Return ONLY valid JSON. No markdown, no backticks, no extra text."""


def _map_openai_exception(err: Exception) -> AzureOpenAIError:
    """Map OpenAI SDK errors to structured Azure OpenAI domain errors."""
    if isinstance(err, APITimeoutError):
        return AzureOpenAITimeoutError(str(err))
    if isinstance(err, RateLimitError):
        return AzureOpenAIRateLimitError(str(err))
    if isinstance(err, AuthenticationError):
        return AzureOpenAIAuthError(str(err))
    if isinstance(err, APIConnectionError):
        return AzureOpenAIServiceError(str(err), code="connection_error")
    if isinstance(err, APIError):
        return AzureOpenAIServiceError(str(err), code=getattr(err, "code", "api_error"))
    if isinstance(err, AzureOpenAIError):
        return err
    return AzureOpenAIServiceError(str(err), code="unknown")


def _detect_content_type(filename: str, provided: str | None) -> str:
    ext = os.path.splitext(filename or "")[1].lower()
    ext_map = {
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".mp4": "video/mp4",
        ".webm": "audio/webm",
        ".m4a": "audio/mp4",
    }
    if provided and provided in AUDIO_CONTENT_TYPES:
        return provided
    return ext_map.get(ext, provided or "application/octet-stream")


def _client_info(request: Request) -> tuple[str | None, str | None]:
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    return ip, user_agent


class AudioUploadResponse(BaseModel):
    document_id: UUID
    status: str


class AudioItem(BaseModel):
    id: UUID
    filename: str
    user_id: UUID
    content_type: str
    scope: str
    status: str
    created_at: str
    file_size: int


class AudioListResponse(BaseModel):
    audio_files: list[AudioItem]


class AudioTranscriptResponse(BaseModel):
    document_id: UUID
    filename: str
    transcript: str
    status: str


class InsightsRequest(BaseModel):
    regenerate: bool = False


def _format_insights_sse_chunk(chunk: str) -> str:
    """Server-Sent Event line for insights stream: ``data: <json-encoded chunk>\\n\\n``."""
    return f"data: {json.dumps(chunk)}\n\n"


async def _persist_document_ai_insights(
    *,
    tenant_id: UUID,
    document_id: UUID,
    full_text: str,
) -> None:
    async with async_session_maker() as sess:
        await set_request_tenant_id(sess, tenant_id)
        result = await sess.execute(
            select(DocumentModel).where(
                DocumentModel.id == document_id,
                DocumentModel.tenant_id == tenant_id,
                DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES),
            )
        )
        row = result.scalars().first()
        if row:
            row.ai_insights = full_text
            await sess.commit()


@router.post("/upload", response_model=AudioUploadResponse)
async def upload_audio_file(
    request: Request,
    background_tasks: BackgroundTasks,
    file: Annotated[UploadFile, File(...)],
    current_user: CurrentUser,
    scope: Annotated[str, Form()] = "private",
    session: AsyncSession = Depends(get_db),
) -> AudioUploadResponse:
    """Upload an audio file → store in Blob under audio/ → trigger Celery transcription task."""
    # Validate file
    filename = file.filename or "upload"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_audio_format", "message": f"Supported formats: mp3, wav, mp4"},
        )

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

    scope = (scope or "private").strip().lower()
    if scope not in {"private", "tenant"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_scope", "message": "scope must be 'private' or 'tenant'"},
        )

    content_type = _detect_content_type(filename, file.content_type)
    await set_request_tenant_id(session, current_user.tenant_id)

    # Save to DB
    doc = DocumentModel(
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        filename=filename,
        content_type=content_type,
        status=DocumentStatus.PENDING.value,
        scope=scope,
        blob_path=None,
        chunk_count=0,
        file_size=len(content),
    )
    session.add(doc)
    await session.flush()

    # Upload to Blob under audio/ prefix
    try:
        blob_path = upload_audio(
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
            filename=filename,
            content=content,
            content_type=content_type,
        )
    except Exception:
        logger.exception("Audio blob upload failed for document %s", doc.id)
        doc.status = DocumentStatus.FAILED.value
        await session.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "blob_upload_failed", "message": "Failed to upload audio to storage"},
        )

    doc.blob_path = blob_path
    doc.status = DocumentStatus.INDEXING.value
    await session.commit()

    background_tasks.add_task(
        _run_transcription,
        blob_path=blob_path,
        filename=filename,
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        document_id=doc.id,
    )

    ip, ua = _client_info(request)
    audit_log(AuditEvent(
        action="audio_upload",
        outcome="success",
        actor_id=current_user.id,
        tenant_id=current_user.tenant_id,
        resource_type="document",
        resource_id=str(doc.id),
        ip=ip,
        user_agent=ua,
    ))

    return AudioUploadResponse(document_id=doc.id, status=DocumentStatus.INDEXING.value)


@router.get("", response_model=AudioListResponse)
async def list_audio_files(
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> AudioListResponse:
    """Return all audio files for the current tenant."""
    await set_request_tenant_id(session, current_user.tenant_id)

    stmt = (
        select(DocumentModel)
        .where(
            DocumentModel.tenant_id == current_user.tenant_id,
            DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES),
        )
        .order_by(DocumentModel.created_at.desc())
    )
    result = await session.execute(stmt)
    rows = result.scalars().all()

    return AudioListResponse(
        audio_files=[
            AudioItem(
                id=doc.id,
                filename=doc.filename,
                user_id=doc.user_id,
                content_type=doc.content_type,
                scope=doc.scope,
                status=doc.status,
                created_at=doc.created_at.isoformat(),
                file_size=doc.file_size or 0,
            )
            for doc in rows
        ]
    )


@router.get("/{document_id}/transcript", response_model=AudioTranscriptResponse)
async def get_audio_transcript(
    document_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> AudioTranscriptResponse:
    """Return the transcript text for a processed audio document."""
    await set_request_tenant_id(session, current_user.tenant_id)

    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
            DocumentModel.tenant_id == current_user.tenant_id,
            DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES),
        )
    )
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "audio_not_found", "message": "Audio file not found"},
        )
    if doc.status != "READY":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "not_ready", "message": f"Audio is still processing (status: {doc.status})"},
        )

    transcript = doc.transcript or ""

    return AudioTranscriptResponse(
        document_id=doc.id,
        filename=doc.filename,
        transcript=transcript,
        status=doc.status,
    )


@router.post(
    "/{document_id}/insights",
    response_class=StreamingResponse,
)
async def stream_audio_insights(
    request: Request,
    document_id: UUID,
    body: InsightsRequest,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Stream AI-generated JSON insights from the transcript via SSE (``text/event-stream``).
    Calls Azure OpenAI with ``AsyncAzureOpenAI`` and streaming when insights are not cached.
    """
    await set_request_tenant_id(session, current_user.tenant_id)

    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
            DocumentModel.tenant_id == current_user.tenant_id,
            DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES),
        )
    )
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "audio_not_found", "message": "Audio file not found"},
        )

    transcript_text = (doc.transcript or "").strip()
    if not transcript_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "transcript_unavailable",
                "message": "Transcript not available yet",
            },
        )

    cached_raw = doc.ai_insights
    use_cache = (
        cached_raw is not None
        and str(cached_raw).strip() != ""
        and not body.regenerate
    )

    cached_text = str(cached_raw).strip() if use_cache else ""

    async def insights_event_generator():
        ip, ua = _client_info(request)

        if use_cache:
            step = 512
            text = cached_text
            for i in range(0, len(text), step):
                yield _format_insights_sse_chunk(text[i : i + step])
            return

        assembled: list[str] = []
        settings = get_settings()
        client = AsyncAzureOpenAI(
            azure_endpoint=settings.azure_openai_endpoint.rstrip("/"),
            api_key=settings.azure_openai_api_key,
            api_version=settings.azure_openai_api_version,
            timeout=30.0,
        )
        try:
            stream = await client.chat.completions.create(
                model=settings.azure_openai_deployment,
                messages=[
                    {"role": "system", "content": _INSIGHTS_SYSTEM_PROMPT},
                    {
                        "role": "user",
                        "content": f"Analyze this transcript:\n\n{transcript_text}",
                    },
                ],
                stream=True,
                max_completion_tokens=settings.azure_openai_max_tokens,
            )
        except Exception as e:
            mapped = _map_openai_exception(e)
            yield _format_insights_sse_chunk(
                json.dumps({"code": mapped.code, "message": mapped.message})
            )
            return

        try:
            async for event in stream:
                try:
                    choice = event.choices[0] if getattr(event, "choices", None) else None
                    delta_text = ""
                    if choice is not None and getattr(choice, "delta", None) is not None:
                        delta_text = choice.delta.content or ""
                    if delta_text:
                        assembled.append(delta_text)
                        yield _format_insights_sse_chunk(delta_text)
                except Exception as inner:
                    mapped = _map_openai_exception(inner)
                    yield _format_insights_sse_chunk(
                        json.dumps({"code": mapped.code, "message": mapped.message})
                    )
                    return
        except Exception as e:
            mapped = _map_openai_exception(e)
            yield _format_insights_sse_chunk(
                json.dumps({"code": mapped.code, "message": mapped.message})
            )
            return

        full_text = "".join(assembled)
        await _persist_document_ai_insights(
            tenant_id=current_user.tenant_id,
            document_id=document_id,
            full_text=full_text,
        )
        audit_log(
            AuditEvent(
                action="audio_insights_generated",
                outcome="success",
                actor_id=current_user.id,
                tenant_id=current_user.tenant_id,
                resource_type="document",
                resource_id=str(document_id),
                ip=ip,
                user_agent=ua,
            )
        )

    headers = {
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
    }
    return StreamingResponse(
        insights_event_generator(),
        media_type="text/event-stream",
        headers=headers,
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_audio_file(
    request: Request,
    document_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> Response:
    """Delete audio file: remove from Blob, delete RAG chunks, delete DB row."""
    await set_request_tenant_id(session, current_user.tenant_id)
    result = await session.execute(
        select(DocumentModel).where(
            DocumentModel.id == document_id,
            DocumentModel.content_type.in_(AUDIO_CONTENT_TYPES),
        )
    )
    doc = result.scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "audio_not_found", "message": "Audio file not found"},
        )
    external_failures = cleanup_document_external_storage(
        document_id=doc.id,
        blob_path=doc.blob_path,
    )

    await session.delete(doc)
    await session.commit()

    ip, ua = _client_info(request)
    if external_failures:
        audit_log(
            AuditEvent(
                action="audio_delete",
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
                user_agent=ua,
            )
        )
        return JSONResponse(
            status_code=status.HTTP_207_MULTI_STATUS,
            content={
                "code": "document_delete_partial",
                "message": "Audio document removed from the database but blob or search cleanup failed.",
                "document_id": str(doc.id),
                "external_failures": [
                    {"document_id": str(f.document_id), "stage": f.stage, "detail": f.detail}
                    for f in external_failures
                ],
            },
        )

    audit_log(
        AuditEvent(
            action="audio_delete",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
            resource_type="document",
            resource_id=str(document_id),
            ip=ip,
            user_agent=ua,
        )
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


async def _run_transcription(
    *,
    blob_path: str,
    filename: str,
    tenant_id: UUID,
    user_id: UUID,
    document_id: UUID,
) -> None:
    """Background task: transcribe audio and feed into RAG pipeline."""
    import os
    import tempfile
    import openai
    from app.infrastructure.database.session import async_session_maker
    from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
    from app.infrastructure.blob_storage import download_audio
    from app.core.config import get_settings
    from app.orchestration.document_service import DocumentService
    from app.llm.azure_openai_service import AzureOpenAIService
    from sqlalchemy import select

    settings = get_settings()

    async with async_session_maker() as session:
        result = await session.execute(
            select(DocumentModel).where(DocumentModel.id == document_id)
        )
        doc = result.scalar_one_or_none()
        if not doc:
            return

        doc.status = DocumentStatus.PROCESSING.value
        await session.commit()

        try:
            # 1. Download from blob
            audio_bytes = download_audio(blob_path)

            # 2. Transcribe via Azure OpenAI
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

            # 3. Feed into existing RAG pipeline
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

        except Exception:
            logger.exception("Transcription failed for document %s", document_id)
            doc.status = DocumentStatus.FAILED.value
            await session.commit()
