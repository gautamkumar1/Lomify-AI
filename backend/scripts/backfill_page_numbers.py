"""Backfill page_number for old document chunks that were ingested before migration 019.

How it works:
  1. Finds all READY documents with a blob_path whose chunks all have page_number = NULL.
  2. Downloads the original file from Azure Blob Storage.
  3. Deletes the old chunks from Postgres and Azure AI Search.
  4. Re-ingests the document (same document_id) through the current pipeline,
     which now extracts page numbers and stores clean content.

Only PDF files benefit (PDFs get <<<PAGE_N>>> markers injected during extraction).
DOCX/TXT files are skipped because they have no page concept — their chunks will
always show "Chunk N" citations, which is correct behaviour.

Run from the backend directory:
  cd backend && python -m scripts.backfill_page_numbers

Optional env overrides:
  DRY_RUN=1          — print what would be processed without making changes
  TENANT_ID=<uuid>   — restrict to one tenant (leave unset to process all)
  LIMIT=50           — max documents to process in one run (default: all)
"""
from __future__ import annotations

import asyncio
import logging
import os
import sys
from uuid import UUID

# ── make sure app imports resolve ───────────────────────────────────────────
_backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, _backend_root)
os.chdir(_backend_root)

from sqlalchemy import and_, select, func  # noqa: E402

from app.infrastructure.azure_search_service import (  # noqa: E402
    delete_chunks_by_document_id as search_delete_chunks,
)
from app.infrastructure.blob_storage import download_document  # noqa: E402
from app.infrastructure.database.context import set_request_tenant_id  # noqa: E402
from app.infrastructure.database.models.document_chunk_model import (  # noqa: E402
    DocumentChunkModel,
)
from app.infrastructure.database.models.document_model import (  # noqa: E402
    DocumentModel,
    DocumentStatus,
)
from app.infrastructure.database.session import async_session_maker, init_db  # noqa: E402
from app.orchestration.document_service import DocumentService  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("backfill")

# ── config from env ──────────────────────────────────────────────────────────
DRY_RUN: bool = os.environ.get("DRY_RUN", "0") == "1"
TENANT_FILTER: str | None = os.environ.get("TENANT_ID")
LIMIT: int | None = int(os.environ["LIMIT"]) if os.environ.get("LIMIT") else None

# Only PDF content type gets page numbers — skip everything else.
PDF_CONTENT_TYPE = "application/pdf"


async def find_documents_needing_backfill(session) -> tuple[list[DocumentModel], int]:
    """Return (tenant-scoped READY PDF docs needing backfill, count of skipped branch docs).

    Branch-scoped documents (tenant_id IS NULL) are excluded because they require
    a different RLS context that this script cannot safely reconstruct. Re-upload
    those through the admin UI instead.
    """

    # Subquery: count of chunks with page_number already set
    filled_subq = (
        select(func.count(DocumentChunkModel.id))
        .where(
            DocumentChunkModel.document_id == DocumentModel.id,
            DocumentChunkModel.page_number.is_not(None),
        )
        .correlate(DocumentModel)
        .scalar_subquery()
    )

    base_filters = [
        DocumentModel.status == DocumentStatus.READY.value,
        DocumentModel.content_type == PDF_CONTENT_TYPE,
        DocumentModel.blob_path.is_not(None),
        filled_subq == 0,          # no chunk has a page number yet
    ]

    # Count branch-scoped (tenant=None) docs so we can warn about them
    branch_stmt = select(func.count(DocumentModel.id)).where(
        *base_filters,
        DocumentModel.tenant_id.is_(None),
    )
    branch_count = (await session.execute(branch_stmt)).scalar_one()

    # Only process tenant-scoped documents
    stmt = (
        select(DocumentModel)
        .where(
            *base_filters,
            DocumentModel.tenant_id.is_not(None),
        )
        .order_by(DocumentModel.created_at.asc())
    )

    if TENANT_FILTER:
        stmt = stmt.where(DocumentModel.tenant_id == UUID(TENANT_FILTER))

    if LIMIT:
        stmt = stmt.limit(LIMIT)

    result = await session.execute(stmt)
    return list(result.scalars().all()), branch_count


async def reindex_document(session, doc: DocumentModel) -> bool:
    """Delete old chunks and re-ingest from blob. Returns True on success."""
    doc_id = doc.id
    tenant_id = doc.tenant_id

    logger.info(
        "Processing  doc_id=%-38s  tenant=%-38s  file=%s",
        doc_id,
        tenant_id,
        doc.filename,
    )

    if DRY_RUN:
        logger.info("  [DRY RUN] would delete + re-ingest — skipping")
        return True

    # 1. Download original file from blob storage
    try:
        file_bytes = download_document(doc.blob_path)
    except Exception as exc:
        logger.error("  Blob download failed: %s — skipping", exc)
        return False

    logger.info("  Downloaded %.1f KB from blob", len(file_bytes) / 1024)

    # 2. Delete old chunks from Azure AI Search (sync call is fine in executor)
    try:
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(None, search_delete_chunks, str(doc_id))
        logger.info("  Deleted old chunks from Azure Search")
    except Exception as exc:
        logger.warning("  Azure Search delete failed (continuing): %s", exc)

    # 3. Delete old chunk rows from Postgres
    chunks_result = await session.execute(
        select(DocumentChunkModel).where(DocumentChunkModel.document_id == doc_id)
    )
    old_chunks = chunks_result.scalars().all()
    for chunk in old_chunks:
        await session.delete(chunk)
    await session.flush()
    logger.info("  Deleted %d old chunk rows from DB", len(old_chunks))

    # 4. Re-ingest through the current pipeline (same document_id → reuses the document row)
    await set_request_tenant_id(session, tenant_id)
    service = DocumentService(session=session)
    try:
        _, chunk_count = await service.ingest_document(
            file_content=file_bytes,
            filename=doc.filename,
            content_type=doc.content_type,
            tenant_id=tenant_id,
            user_id=doc.user_id,
            document_id=doc_id,
        )
        logger.info("  Re-ingested successfully — %d chunks with page numbers", chunk_count)
        return True
    except Exception as exc:
        logger.error("  Re-ingestion failed: %s", exc)
        return False


async def main() -> None:
    await init_db()

    if DRY_RUN:
        logger.info("=== DRY RUN MODE — no changes will be made ===")
    if TENANT_FILTER:
        logger.info("Filtering to tenant: %s", TENANT_FILTER)
    if LIMIT:
        logger.info("Processing at most %d documents", LIMIT)

    async with async_session_maker() as session:
        docs, branch_skipped = await find_documents_needing_backfill(session)
        # Extract IDs while session is still open — avoids detached-instance issues
        # when the session expires ORM objects after it closes.
        doc_ids: list[UUID] = [doc.id for doc in docs]
        total = len(doc_ids)

    if branch_skipped:
        logger.warning(
            "%d branch-scoped document(s) (tenant=None) were SKIPPED — "
            "they require re-upload through the admin UI to get page numbers.",
            branch_skipped,
        )

    if not doc_ids:
        logger.info("No tenant-scoped documents need backfilling. All done.")
        return

    logger.info("Found %d document(s) to backfill", total)

    success = 0
    failed = 0
    skipped = 0

    for doc_id in doc_ids:
        # Each document gets its own fresh session so a failure doesn't affect others.
        async with async_session_maker() as session:
            try:
                doc = await session.get(DocumentModel, doc_id)
                if doc is None:
                    logger.warning("doc %s not found in DB — skipping", doc_id)
                    skipped += 1
                    continue
                ok = await reindex_document(session, doc)
                if ok:
                    success += 1
                else:
                    failed += 1
            except Exception as exc:
                logger.error("Unexpected error for doc %s: %s", doc_id, exc)
                failed += 1

    logger.info(
        "Backfill complete — success: %d  failed: %d  skipped: %d",
        success,
        failed,
        skipped,
    )
    if failed:
        logger.warning("%d document(s) failed — check logs above and re-run.", failed)


if __name__ == "__main__":
    asyncio.run(main())
