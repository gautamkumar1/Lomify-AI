"""Azure AI Search client for RAG: search, tenant check, delete by document, optional indexer run."""
from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

from azure.core.credentials import AzureKeyCredential
from azure.search.documents import SearchClient
from azure.search.documents.indexes import SearchIndexerClient
from azure.search.documents.models import SearchMode

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_search_client_singleton: SearchClient | None = None


def _search_client() -> SearchClient:
    """Return a process-wide SearchClient instance."""
    global _search_client_singleton
    if _search_client_singleton is not None:
        return _search_client_singleton

    settings = get_settings()
    if not settings.azure_search_endpoint or not settings.azure_search_api_key:
        raise ValueError("AZURE_SEARCH_ENDPOINT and AZURE_SEARCH_API_KEY must be set")

    _search_client_singleton = SearchClient(
        endpoint=settings.azure_search_endpoint.rstrip("/"),
        index_name=settings.azure_search_index_name,
        credential=AzureKeyCredential(settings.azure_search_api_key),
    )
    return _search_client_singleton


def search(query_text: str, tenant_id: str, top_k: int = 5) -> list[dict[str, Any]]:
    """
    Search index with filter tenant_id eq '<tenant_id>'. Returns list of dicts with
    id, document_id, chunk_index, content, score.
    """
    if not query_text or not query_text.strip():
        return []
    top_k = max(1, min(top_k, 100))
    client = _search_client()
    query = query_text.strip()

    start = time.monotonic()  # FIX: was asyncio.get_event_loop().time() — not safe in threads
    results = client.search(
        search_text=query,
        filter=f"tenant_id eq '{tenant_id.replace(chr(39), chr(39) + chr(39))}'",
        top=top_k,
        search_mode=SearchMode.any,
        select=["id", "document_id", "chunk_index", "content"],
    )
    out: list[dict[str, Any]] = []
    for r in results:
        out.append(
            {
                "id": r.get("id"),
                "document_id": r.get("document_id"),
                "chunk_index": r.get("chunk_index", 0),
                "content": r.get("content") or "",
                "score": r.get("@search.score"),
            }
        )

    elapsed_ms = int((time.monotonic() - start) * 1000)  # FIX: same as above
    try:
        logger.info(
            "AzureSearch query completed",
            extra={
                "tenant_id": tenant_id,
                "top_k": top_k,
                "returned": len(out),
                "query_length": len(query),
                "latency_ms": elapsed_ms,
                "metric_type": "search_latency",
            },
        )
    except Exception:
        # Logging must never break search path.
        pass

    return out


async def async_search(query_text: str, tenant_id: str, top_k: int = 5) -> list[dict[str, Any]]:
    """
    Async wrapper around search() that runs the sync client in a thread pool.
    This keeps Azure Search calls off the event loop while preserving the same API.
    """
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(
        None,
        lambda: search(query_text=query_text, tenant_id=tenant_id, top_k=top_k),
    )


def tenant_has_chunks(tenant_id: str) -> bool:
    """Return True if the index has at least one chunk for this tenant."""
    client = _search_client()
    results = client.search(
        search_text="*",
        filter=f"tenant_id eq '{tenant_id.replace(chr(39), chr(39) + chr(39))}'",
        top=1,
        select=["id"],
    )
    return next(iter(results), None) is not None


def delete_chunks_by_document_id(document_id: str) -> None:
    """Find all chunks with document_id and delete them from the index."""
    client = _search_client()
    results = client.search(
        search_text="*",
        filter=f"document_id eq '{document_id.replace(chr(39), chr(39) + chr(39))}'",
        select=["id"],
        top=10_000,
    )
    ids = [r.get("id") for r in results if r.get("id")]
    if not ids:
        return
    client.delete_documents(documents=[{"id": id_} for id_ in ids])
    logger.info("Deleted %s chunks for document_id=%s", len(ids), document_id)


def run_indexer(indexer_name: str | None = None) -> None:
    """Trigger the indexer so it runs shortly after upload. No-op if endpoint/key not set."""
    settings = get_settings()
    if not settings.azure_search_endpoint or not settings.azure_search_api_key:
        return
    name = indexer_name or settings.azure_search_indexer_name
    if not name:
        return
    try:
        indexer_client = SearchIndexerClient(
            endpoint=settings.azure_search_endpoint.rstrip("/"),
            credential=AzureKeyCredential(settings.azure_search_api_key),
        )
        indexer_client.run_indexer(name)
        logger.info("Triggered indexer: %s", name)
    except Exception as e:
        logger.warning("Failed to run indexer %s: %s", name, e)