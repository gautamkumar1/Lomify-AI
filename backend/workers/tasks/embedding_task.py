"""Celery task for generating text embeddings with retry, backoff, and tenant context."""
from __future__ import annotations

import asyncio
import logging

import structlog

from app.core.config import get_settings
from app.llm.azure_openai_service import AzureOpenAIService
from app.llm.errors import AzureOpenAIError

from workers.celery_app import app

logger = structlog.get_logger(__name__)
_std_logger = logging.getLogger(__name__)


@app.task(bind=True)
def embed_texts_task(
    self: "embed_texts_task",
    texts: list[str],
    tenant_id: str | None = None,
) -> list[list[float]]:
    """
    Generate embedding vectors for a list of texts. Used by document pipeline and retrieval.
    Propagates tenant_id for logging and RLS context in downstream usage.
    """
    tenant_str = tenant_id or "unknown"
    _std_logger.info(
        "embed_texts_task started",
        extra={
            "task_id": self.request.id,
            "tenant_id": tenant_str,
            "num_texts": len(texts),
        },
    )
    structlog.contextvars.bind_contextvars(tenant_id=tenant_str, task_id=self.request.id)

    try:
        settings = get_settings()
        llm = AzureOpenAIService()
        vectors = asyncio.run(_embed_batch(llm, texts))
        _std_logger.info(
            "embed_texts_task completed",
            extra={"task_id": self.request.id, "tenant_id": tenant_str, "num_vectors": len(vectors)},
        )
        return vectors
    except AzureOpenAIError as e:
        _std_logger.warning(
            "embed_texts_task failed (Azure OpenAI), retrying",
            extra={"task_id": self.request.id, "tenant_id": tenant_str, "error": str(e)},
        )
        raise self.retry(
            exc=e,
            countdown=2 ** (self.request.retries or 0),
            max_retries=5,
        )
    except Exception as e:
        _std_logger.exception(
            "embed_texts_task failed",
            extra={"task_id": self.request.id, "tenant_id": tenant_str},
        )
        raise self.retry(
            exc=e,
            countdown=2 ** (self.request.retries or 0),
            max_retries=3,
        )


async def _embed_batch(llm: AzureOpenAIService, texts: list[str]) -> list[list[float]]:
    """Run embedding in async context."""
    if not texts:
        return []
    return await llm.generate_embeddings_batch(texts)
