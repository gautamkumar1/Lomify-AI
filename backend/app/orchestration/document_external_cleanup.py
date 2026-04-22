"""Best-effort Azure Blob + Azure AI Search cleanup for GDPR hard deletes and document removal."""

from __future__ import annotations

import logging
import traceback
from dataclasses import dataclass
from typing import Literal
from uuid import UUID

from app.infrastructure.azure_search_service import delete_chunks_by_document_id as search_delete_chunks
from app.infrastructure.blob_storage import delete_document as blob_delete_document

logger = logging.getLogger(__name__)

ExternalCleanupStage = Literal["blob", "search"]


@dataclass(frozen=True)
class ExternalCleanupFailureRecord:
    """One failed external cleanup step (blob or search) for a document."""

    document_id: UUID
    stage: ExternalCleanupStage
    detail: str


def cleanup_document_external_storage(
    *,
    document_id: UUID,
    blob_path: str | None,
) -> list[ExternalCleanupFailureRecord]:
    """Delete blob (if path set) and search chunks for ``document_id``.

    Logs failures with full traceback via ``logger.exception``. Never raises;
    returns a list of failure records (empty when both steps succeed).
    """
    failures: list[ExternalCleanupFailureRecord] = []

    if blob_path:
        try:
            blob_delete_document(blob_path)
        except Exception:
            logger.exception(
                "Blob delete failed document_id=%s blob_path=%s",
                document_id,
                blob_path,
            )
            failures.append(
                ExternalCleanupFailureRecord(
                    document_id=document_id,
                    stage="blob",
                    detail=traceback.format_exc(),
                )
            )

    try:
        search_delete_chunks(str(document_id))
    except Exception:
        logger.exception("Azure Search chunk delete failed document_id=%s", document_id)
        failures.append(
            ExternalCleanupFailureRecord(
                document_id=document_id,
                stage="search",
                detail=traceback.format_exc(),
            )
        )

    return failures
