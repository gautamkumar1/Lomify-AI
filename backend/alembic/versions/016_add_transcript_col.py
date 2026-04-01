"""add transcript column to documents

Revision ID: 016_add_transcript_col
Revises: 015_scope_default_private
Create Date: 2026-03-31
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "016_add_transcript_col"
down_revision: Union[str, None] = "015_scope_default_private"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("transcript", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("documents", "transcript")
