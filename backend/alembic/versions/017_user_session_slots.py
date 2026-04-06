"""user desktop/mobile session slots for license control

Revision ID: 017_user_session_slots
Revises: 016_add_transcript_col
Create Date: 2026-04-06
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "017_user_session_slots"
down_revision: Union[str, None] = "016_add_transcript_col"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("current_desktop_session_id", sa.String(length=128), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("current_mobile_session_id", sa.String(length=128), nullable=True),
    )
    op.create_index(
        "ix_users_current_desktop_session_id",
        "users",
        ["current_desktop_session_id"],
        unique=False,
    )
    op.create_index(
        "ix_users_current_mobile_session_id",
        "users",
        ["current_mobile_session_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_users_current_mobile_session_id", table_name="users")
    op.drop_index("ix_users_current_desktop_session_id", table_name="users")
    op.drop_column("users", "current_mobile_session_id")
    op.drop_column("users", "current_desktop_session_id")
