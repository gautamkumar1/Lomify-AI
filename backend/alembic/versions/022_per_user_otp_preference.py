"""Add otp_enabled to users (per-user 2FA preference); reset tenants.otp_enabled default to false.

Revision ID: 022_per_user_otp_preference
Revises: 021_set_otp_enabled_true_for_all
Create Date: 2026-04-16
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "022_per_user_otp_preference"
down_revision: Union[str, None] = "021_set_otp_enabled_true_for_all"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Per-user 2FA opt-in: every user starts with OTP off
    op.add_column(
        "users",
        sa.Column(
            "otp_enabled",
            sa.Boolean(),
            nullable=False,
            server_default="false",
        ),
    )
    # OTP is now user-controlled; reset the tenant-level flag to false
    op.execute("UPDATE tenants SET otp_enabled = false")
    op.alter_column(
        "tenants",
        "otp_enabled",
        server_default=sa.text("false"),
    )


def downgrade() -> None:
    op.drop_column("users", "otp_enabled")
    op.alter_column(
        "tenants",
        "otp_enabled",
        server_default=sa.text("true"),
    )
