"""Set otp_enabled=true for all existing tenants and change column default to true.

Revision ID: 021_set_otp_enabled_true_for_all
Revises: 020_add_otp_enabled_to_tenants
Create Date: 2026-04-16
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "021_set_otp_enabled_true_for_all"
down_revision: Union[str, None] = "020_add_otp_enabled_to_tenants"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Backfill all existing tenants
    op.execute("UPDATE tenants SET otp_enabled = true")
    # Change column server default so every future tenant also gets OTP on
    op.alter_column(
        "tenants",
        "otp_enabled",
        server_default=sa.text("true"),
    )


def downgrade() -> None:
    op.execute("UPDATE tenants SET otp_enabled = false")
    op.alter_column(
        "tenants",
        "otp_enabled",
        server_default=sa.text("false"),
    )
