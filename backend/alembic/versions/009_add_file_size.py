"""Add file_size to documents table.

Revision ID: 009_add_file_size
Revises: 008_documents_blob_path_chunk_count
Create Date: 2026-03-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "009_add_file_size"
down_revision: Union[str, None] = "008_blob_path"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("file_size", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("documents", "file_size")