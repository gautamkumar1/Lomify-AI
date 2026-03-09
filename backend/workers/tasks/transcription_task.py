"""Celery task for audio/video transcription. Placeholder with retry, backoff, and tenant context."""
from __future__ import annotations

import logging

import structlog
from workers.celery_app import app

logger = structlog.get_logger(__name__)
_std_logger = logging.getLogger(__name__)

_MAX_RETRIES = 5


@app.task(bind=True)
def run_transcription_task(
    self: "run_transcription_task",
    source_url: str,
    tenant_id: str,
    user_id: str | None = None,
    **kwargs: object,
) -> dict:
    """
    Transcribe audio/video from a source URL. Propagates tenant_id for logging and downstream.
    Retries with exponential backoff on transient failures.
    """
    tenant_str = tenant_id
    _std_logger.info(
        "run_transcription_task started",
        extra={
            "task_id": self.request.id,
            "tenant_id": tenant_str,
            "source_url": source_url[:200] if source_url else None,
        },
    )
    structlog.contextvars.bind_contextvars(
        tenant_id=tenant_str,
        task_id=self.request.id,
    )

    try:
        # Placeholder: implement actual transcription (e.g. Whisper, pyannote) when needed
        result = {"tenant_id": tenant_str, "source_url": source_url, "transcript": "", "status": "pending_implementation"}
        _std_logger.info(
            "run_transcription_task completed",
            extra={"task_id": self.request.id, "tenant_id": tenant_str},
        )
        return result
    except Exception as e:
        _std_logger.warning(
            "run_transcription_task retrying",
            extra={
                "task_id": self.request.id,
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
