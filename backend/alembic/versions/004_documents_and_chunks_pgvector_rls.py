"""Documents and document_chunks tables with pgvector embedding and RLS.

Revision ID: 004_documents_chunks
Revises: 003_conversations_messages
Create Date: 2026-03-02

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "004_documents_chunks"
down_revision: Union[str, None] = "003_conversations_messages"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Embedding dimension must match DocumentChunkModel.EMBEDDING_DIM (e.g. Azure text-embedding-3-small)
EMBEDDING_DIM = 1536


def upgrade() -> None:
    # Ensure pgvector extension is enabled (idempotent).
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    # Documents (tenant- and user-scoped)
    op.create_table(
        "documents",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("filename", sa.String(length=512), nullable=False),
        sa.Column("content_type", sa.String(length=255), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_documents_tenant_id", "documents", ["tenant_id"], unique=False)
    op.create_index("ix_documents_user_id", "documents", ["user_id"], unique=False)

    # Document chunks: table first, then add pgvector embedding column via raw SQL
    op.create_table(
        "document_chunks",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("document_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("chunk_index", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_document_chunks_document_id",
        "document_chunks",
        ["document_id"],
        unique=False,
    )
    op.create_index(
        "ix_document_chunks_tenant_id",
        "document_chunks",
        ["tenant_id"],
        unique=False,
    )

    # Add embedding column as native pgvector type (required for ivfflat index)
    op.execute(
        "ALTER TABLE document_chunks ADD COLUMN embedding vector(%s)" % EMBEDDING_DIM
    )
    op.execute(
        "CREATE INDEX ix_document_chunks_embedding_ivfflat ON document_chunks "
        "USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)"
    )

    # RLS for documents and document_chunks
    op.execute("ALTER TABLE documents ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE documents FORCE ROW LEVEL SECURITY")
    op.execute(
        "CREATE POLICY documents_tenant_isolation ON documents "
        "USING (tenant_id = (current_setting('app.tenant_id', true)::uuid)) "
        "WITH CHECK (tenant_id = (current_setting('app.tenant_id', true)::uuid))"
    )

    op.execute("ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE document_chunks FORCE ROW LEVEL SECURITY")
    op.execute(
        "CREATE POLICY document_chunks_tenant_isolation ON document_chunks "
        "USING (tenant_id = (current_setting('app.tenant_id', true)::uuid)) "
        "WITH CHECK (tenant_id = (current_setting('app.tenant_id', true)::uuid))"
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS document_chunks_tenant_isolation ON document_chunks")
    op.execute("DROP POLICY IF EXISTS documents_tenant_isolation ON documents")
    op.execute("ALTER TABLE document_chunks DISABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE documents DISABLE ROW LEVEL SECURITY")

    op.execute("DROP INDEX IF EXISTS ix_document_chunks_embedding_ivfflat")
    op.drop_index("ix_document_chunks_tenant_id", table_name="document_chunks")
    op.drop_index("ix_document_chunks_document_id", table_name="document_chunks")
    op.drop_table("document_chunks")
    op.drop_index("ix_documents_user_id", table_name="documents")
    op.drop_index("ix_documents_tenant_id", table_name="documents")
    op.drop_table("documents")
