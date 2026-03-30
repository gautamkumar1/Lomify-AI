"""Default new documents.scope to private (data safety).

Revision ID: 015_scope_default_private
Revises: 014_branch_docs_single_row
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "015_scope_default_private"
down_revision: Union[str, None] = "014_branch_docs_single_row"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "documents",
        "scope",
        existing_type=sa.String(length=20),
        server_default="private",
    )


def downgrade() -> None:
    op.alter_column(
        "documents",
        "scope",
        existing_type=sa.String(length=20),
        server_default="tenant",
    )
