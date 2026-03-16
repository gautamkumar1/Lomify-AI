"""Add blob_path and chunk_count to documents for Azure Blob + Search indexer flow.

Revision ID: 008_blob_path
Revises: 007_audit_logs
Create Date: 2026-03-14

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "008_blob_path"
down_revision: Union[str, None] = "007_audit_logs"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("documents", sa.Column("blob_path", sa.String(length=1024), nullable=True))
    op.add_column(
        "documents",
        sa.Column("chunk_count", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("documents", "chunk_count")
    op.drop_column("documents", "blob_path")
