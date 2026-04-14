"""Add branches.system_prompt.

Revision ID: 018_branch_system_prompt
Revises: 017_user_session_slots
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "018_branch_system_prompts"
down_revision: Union[str, None] = "017_user_session_slots"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "branches",
        sa.Column("system_prompt", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("branches", "system_prompt")
