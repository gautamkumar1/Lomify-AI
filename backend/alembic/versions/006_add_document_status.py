"""Add document status column (PENDING, PROCESSING, READY, FAILED).

Revision ID: 006_document_status
Revises: 005_resize_embedding_3072
Create Date: 2026-03-06

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "006_document_status"
down_revision: Union[str, None] = "005_resize_embedding_3072"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("status", sa.String(length=32), nullable=False, server_default="PENDING"),
    )
    op.create_index("ix_documents_status", "documents", ["status"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_documents_status", table_name="documents")
    op.drop_column("documents", "status")
