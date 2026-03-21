"""RetrievalService: semantic search over document chunks via Azure AI Search."""
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.azure_search_service import async_search as azure_search
from app.core.config import get_settings

logger = logging.getLogger(__name__)

DEFAULT_TOP_K = 5


@dataclass
class RetrievedChunk:
    """A single chunk returned from Azure AI Search retrieval."""

    id: str  # Search document id (e.g. document_id + chunk_index)
    document_id: str  # UUID string from index
    filename: str
    content: str
    chunk_index: int
    similarity_score: float


class RetrievalService:
    """Retrieve relevant document chunks via Azure AI Search (no pgvector/session)."""

    def __init__(
        self,
        session: AsyncSession | None = None,
        *,
        llm_service: object = None,
    ) -> None:
        self._session = session
        # llm_service unused; Azure Search handles search (optional vector later)

    async def retrieve_relevant_chunks(
        self,
        query: str,
        tenant_id: UUID,
        top_k: int = DEFAULT_TOP_K,
    ) -> list[RetrievedChunk]:
        """
        Search Azure AI Search for tenant-scoped chunks; return top_k results.
        """
        if not query or not query.strip():
            return []

        top_k = max(1, min(top_k, 100))
        settings = get_settings()
        timeout = float(settings.rag_timeout_seconds or 0)
        search_coro = azure_search(
            query_text=query.strip(),
            tenant_id=str(tenant_id),
            top_k=top_k,
        )
        try:
            hits = (
                await asyncio.wait_for(search_coro, timeout=timeout)
                if timeout > 0
                else await search_coro
            )
        except asyncio.TimeoutError:
            logger.warning(
                "RAG retrieval timed out; proceeding without context",
                extra={"tenant_id": str(tenant_id), "timeout_seconds": timeout, "top_k": top_k},
            )
            return []

        out: list[RetrievedChunk] = []
        for h in hits:
            chunk = RetrievedChunk(
                id=str(h.get("id") or ""),
                document_id=str(h.get("document_id") or ""),
                filename=str(h.get("filename") or ""),
                content=h.get("content") or "",
                chunk_index=int(h.get("chunk_index") or 0),
                similarity_score=float(h.get("score") or 0.0),
            )
            out.append(chunk)
            logger.debug(
                "Retrieval chunk score",
                extra={
                    "chunk_id": chunk.id,
                    "document_id": chunk.document_id,
                    "filename": chunk.filename,
                    "chunk_index": chunk.chunk_index,
                    "similarity_score": round(chunk.similarity_score, 4),
                },
            )
        if out:
            logger.info(
                "Retrieval completed",
                extra={
                    "tenant_id": str(tenant_id),
                    "top_k": top_k,
                    "returned": len(out),
                    "similarity_scores": [round(c.similarity_score, 4) for c in out],
                },
            )
        return out
