"""RetrievalService: vector similarity search over document chunks (pgvector). No Redis."""
from __future__ import annotations

import logging
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.context import set_request_tenant_id
from app.llm.azure_openai_service import AzureOpenAIService
from app.llm.errors import AzureOpenAIError

logger = logging.getLogger(__name__)

DEFAULT_TOP_K = 5
# Minimum cosine similarity (0–1) for a chunk to be returned; below this, chunk is excluded.
# Kept low (0.3) so RAG finds document content for short or specific queries (e.g. "Who is X").
DEFAULT_MIN_SIMILARITY = 0.3


@dataclass
class RetrievedChunk:
    """A single chunk returned from vector retrieval."""

    id: UUID
    document_id: UUID
    content: str
    chunk_index: int
    similarity_score: float  # 1 - cosine_distance (higher = more similar)


class RetrievalService:
    """Retrieve relevant document chunks by query embedding and cosine similarity (pgvector)."""

    def __init__(
        self,
        session: AsyncSession,
        *,
        llm_service: AzureOpenAIService | None = None,
    ) -> None:
        self._session = session
        self._llm = llm_service or AzureOpenAIService()

    async def retrieve_relevant_chunks(
        self,
        query: str,
        tenant_id: UUID,
        top_k: int = DEFAULT_TOP_K,
        min_similarity: float | None = DEFAULT_MIN_SIMILARITY,
    ) -> list[RetrievedChunk]:
        """
        Generate query embedding, run cosine similarity search in pgvector, filter by tenant_id.
        Returns up to top_k chunks with similarity_score >= min_similarity; logs similarity scores.
        Uses ivfflat index (vector_cosine_ops). If min_similarity is None, no threshold is applied.
        """
        if not query or not query.strip():
            return []

        top_k = max(1, min(top_k, 100))

        try:
            query_embedding = await self._llm.generate_embedding(query.strip())
        except AzureOpenAIError as e:
            logger.warning("Retrieval embedding failed: %s", e)
            raise

        await set_request_tenant_id(self._session, tenant_id)

        # pgvector cosine distance operator <=> uses vector_cosine_ops.
        # distance = 1 - cosine_similarity; we return similarity = 1 - distance.
        vector_str = "[" + ",".join(str(x) for x in query_embedding) + "]"
        stmt = text("""
            SELECT id, document_id, content, chunk_index,
                   1 - (embedding <=> CAST(:qv AS vector)) AS similarity
            FROM document_chunks
            WHERE tenant_id = :tid AND embedding IS NOT NULL
            ORDER BY embedding <=> CAST(:qv AS vector)
            LIMIT :k
        """)
        result = await self._session.execute(
            stmt,
            {"qv": vector_str, "tid": str(tenant_id), "k": top_k},
        )
        rows = result.mappings().all()

        out: list[RetrievedChunk] = []
        for row in rows:
            chunk = RetrievedChunk(
                id=row["id"],
                document_id=row["document_id"],
                content=row["content"],
                chunk_index=row["chunk_index"],
                similarity_score=float(row["similarity"]),
            )
            out.append(chunk)
            logger.debug(
                "Retrieval chunk score",
                extra={
                    "chunk_id": str(chunk.id),
                    "document_id": str(chunk.document_id),
                    "chunk_index": chunk.chunk_index,
                    "similarity_score": round(chunk.similarity_score, 4),
                },
            )
        if min_similarity is not None:
            before_count = len(out)
            out = [c for c in out if c.similarity_score >= min_similarity]
            if before_count > 0 and len(out) < before_count:
                logger.debug(
                    "Retrieval filtered by min_similarity",
                    extra={
                        "tenant_id": str(tenant_id),
                        "min_similarity": min_similarity,
                        "before": before_count,
                        "after": len(out),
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
