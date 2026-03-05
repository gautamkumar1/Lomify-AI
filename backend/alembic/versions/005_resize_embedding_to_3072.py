"""Resize document_chunks.embedding to 3072 dimensions (text-embedding-3-large).

Revision ID: 005_resize_embedding_3072
Revises: 004_documents_chunks
Create Date: 2026-03-02

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "005_resize_embedding_3072"
down_revision: Union[str, None] = "004_documents_chunks"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop existing ANN index before changing vector dimension
    op.execute("DROP INDEX IF EXISTS ix_document_chunks_embedding_ivfflat")
    op.execute("DROP INDEX IF EXISTS ix_document_chunks_embedding_hnsw")
    # Change embedding column to vector(3072). ANN indexes (ivfflat/hnsw) do not
    # support > 2000 dimensions, so we intentionally do NOT recreate an index here.
    op.execute("ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector(3072)")


def downgrade() -> None:
    # Reverse back to 1536 and restore ivfflat index
    op.execute("DROP INDEX IF EXISTS ix_document_chunks_embedding_hnsw")
    op.execute("ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector(1536)")
    op.execute(
        "CREATE INDEX ix_document_chunks_embedding_ivfflat ON document_chunks "
        "USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)"
    )

