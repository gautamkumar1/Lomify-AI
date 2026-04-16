"""DocumentService: ingest documents (extract text, chunk, embed, store). No retrieval."""
from __future__ import annotations

import logging
import re
import time
from uuid import UUID


def _extract_page_number(chunk_text: str) -> tuple[int | None, str]:
    """If chunk contains <<<PAGE_N>>> markers, extract the first page number and strip all markers.

    Returns (page_number, clean_text). Returns (None, chunk_text) when no markers are present.
    """
    marker_re = re.compile(r"<<<PAGE_(\d+)>>>\n?")
    matches = list(marker_re.finditer(chunk_text))
    if not matches:
        return None, chunk_text
    page_number = int(matches[0].group(1))
    clean = marker_re.sub("", chunk_text).strip()
    return page_number, clean

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_chunk_model import DocumentChunkModel
from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
from app.infrastructure.document_extraction import (
    UnsupportedContentTypeError,
    extract_text_from_bytes,
)
from app.llm.azure_openai_service import AzureOpenAIService
from app.llm.errors import AzureOpenAIError
from app.orchestration.chunking_service import ChunkingConfig, ChunkingService

logger = logging.getLogger(__name__)

# Max chunks per embedding API call (Azure allows large batches; keep moderate for timeouts)
EMBEDDING_BATCH_SIZE = 20


class DocumentIngestionError(Exception):
    """Raised when document ingestion fails (extraction, embedding, or DB)."""

    def __init__(self, message: str, code: str = "ingestion_error") -> None:
        self.code = code
        super().__init__(message)


class DocumentService:
    """Ingest documents: extract text, chunk, generate embeddings, store document + chunks."""

    def __init__(
        self,
        session: AsyncSession,
        *,
        chunking_config: ChunkingConfig | None = None,
        embedding_batch_size: int = EMBEDDING_BATCH_SIZE,
        llm_service: AzureOpenAIService | None = None,
    ) -> None:
        self._session = session
        self._chunking = ChunkingService(config=chunking_config)
        self._embedding_batch_size = max(1, embedding_batch_size)
        self._llm = llm_service or AzureOpenAIService()

    async def update_document_status(
        self,
        document_id: UUID,
        tenant_id: UUID,
        status: DocumentStatus,
    ) -> None:
        """Update document status (e.g. PROCESSING, READY, FAILED). Caller must commit."""
        await set_request_tenant_id(self._session, tenant_id)
        await self._session.execute(
            update(DocumentModel)
            .where(
                DocumentModel.id == document_id,
                DocumentModel.tenant_id == tenant_id,
            )
            .values(status=status.value)
        )

    async def ingest_document(
        self,
        *,
        file_content: bytes,
        filename: str,
        content_type: str,
        tenant_id: UUID,
        user_id: UUID,
        document_id: UUID | None = None,
    ) -> tuple[UUID, int]:
        """
        Ingest a document: extract text, create or use existing document record, chunk, embed, store chunks.
        When document_id is provided, the document row must already exist (e.g. created by API for async ingestion).
        Uses the injected session; caller must commit. RLS context (app.tenant_id) is set here.
        Returns (document id, chunk count). Logs ingestion time. Does not implement retrieval.
        """
        start = time.perf_counter()
        await set_request_tenant_id(self._session, tenant_id)

        try:
            text = extract_text_from_bytes(file_content, content_type)
        except UnsupportedContentTypeError as e:
            logger.warning("Document ingestion skipped: %s", e)
            raise DocumentIngestionError(
                f"Unsupported content type: {e.content_type}",
                code="unsupported_content_type",
            ) from e
        except Exception as e:
            logger.exception("Text extraction failed for %s", filename)
            raise DocumentIngestionError(
                "Text extraction failed",
                code="extraction_failed",
            ) from e

        if not text or not text.strip():
            raise DocumentIngestionError("No text extracted from document", code="empty_content")

        if document_id is not None:
            # Branch-scoped documents belong to a branch, not a tenant.
            # For those, we must not enforce document.tenant_id == tenant_id.
            result = await self._session.execute(select(DocumentModel).where(DocumentModel.id == document_id))
            doc = result.scalars().first()
            if doc is None:
                raise DocumentIngestionError(
                    "Document not found or tenant mismatch",
                    code="document_not_found",
                )
            if doc.scope != "branch" and doc.tenant_id != tenant_id:
                raise DocumentIngestionError("Document not found or tenant mismatch", code="document_not_found")
        else:
            doc = DocumentModel(
                tenant_id=tenant_id,
                user_id=user_id,
                filename=filename,
                content_type=content_type,
                status=DocumentStatus.PENDING.value,
            )
            self._session.add(doc)
            await self._session.flush()

        chunks_text = [c for c in self._chunking.chunk_text(text) if c and c.strip()]
        if not chunks_text:
            chunks_text = [text.strip()[:1] or " "]  # ensure at least one chunk

        try:
            embeddings = await self._embed_chunks_batched(chunks_text)
        except AzureOpenAIError as e:
            logger.warning("Embedding failed during ingestion: %s", e)
            raise DocumentIngestionError(
                f"Embedding failed: {e.message}",
                code="embedding_failed",
            ) from e

        chunk_models: list[DocumentChunkModel] = []
        for idx, (raw_content, embedding) in enumerate(zip(chunks_text, embeddings)):
            page_number, content = _extract_page_number(raw_content)
            chunk = DocumentChunkModel(
                document_id=doc.id,
                tenant_id=tenant_id,
                content=content,
                embedding=embedding,
                chunk_index=idx,
                page_number=page_number,
            )
            chunk_models.append(chunk)
            self._session.add(chunk)

        # Ensure rows are staged in the DB before pushing to the external index.
        await self._session.flush()

        # Push chunks to Azure Search
        from app.infrastructure.azure_search_service import index_chunks

        search_chunks = [
            {
                # Azure Search uses `id` as the document key.
                # For branch-scoped documents we may ingest into multiple tenants; the
                # key must therefore include tenant_id to avoid upserts overwriting
                # each other's chunks.
                "id": (
                    f"{str(tenant_id)}_{str(doc.id)}_{chunk.chunk_index}"
                    if doc.scope == "branch"
                    else f"{str(doc.id)}_{chunk.chunk_index}"
                ),
                "tenant_id": str(tenant_id),
                "document_id": str(doc.id),
                "filename": filename,
                "chunk_index": chunk.chunk_index,
                "page_number": chunk.page_number,
                "content": chunk.content,
                "content_vector": chunk.embedding,
            }
            for chunk in chunk_models
        ]
        try:
            index_chunks(search_chunks)
            doc.status = "READY"
            doc.chunk_count = len(chunk_models)
        except Exception as exc:
            logger.error("Failed to index chunks in Azure Search: %s", exc)
            doc.status = "FAILED"
        await self._session.commit()

        elapsed_ms = int((time.perf_counter() - start) * 1000)
        logger.info(
            "Document ingestion completed",
            extra={
                "document_id": str(doc.id),
                "tenant_id": str(tenant_id),
                "chunks": len(chunk_models),
                "ingestion_time_ms": elapsed_ms,
            },
        )
        return doc.id, len(chunk_models)

    async def _embed_chunks_batched(self, chunks: list[str]) -> list[list[float]]:
        """Call embedding API in batches; return list of vectors in order."""
        all_vectors: list[list[float]] = []
        for i in range(0, len(chunks), self._embedding_batch_size):
            batch = chunks[i : i + self._embedding_batch_size]
            vectors = await self._llm.generate_embeddings_batch(batch)
            all_vectors.extend(vectors)
        return all_vectors
