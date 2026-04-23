"""add ai_insights column to documents

Revision ID: 024_add_ai_insights_to_documents
Revises: 023_landing_content
Create Date: 2026-04-23
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "024_add_ai_insights_to_documents"
down_revision: Union[str, None] = "023_landing_content"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("ai_insights", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("documents", "ai_insights")
