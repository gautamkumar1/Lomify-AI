"""Add page_number to document_chunks.

Revision ID: 019_add_page_number_to_chunks
Revises: 018_branch_system_prompts
Create Date: 2026-04-15
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "019_add_page_number_to_chunks"
down_revision: Union[str, None] = "018_branch_system_prompts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "document_chunks",
        sa.Column("page_number", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("document_chunks", "page_number")
