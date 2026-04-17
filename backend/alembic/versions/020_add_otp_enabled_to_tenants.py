"""Add otp_enabled to tenants.

Revision ID: 020_add_otp_enabled_to_tenants
Revises: 019_add_page_number_to_chunks
Create Date: 2026-04-16
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "020_add_otp_enabled_to_tenants"
down_revision: Union[str, None] = "019_add_page_number_to_chunks"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "tenants",
        sa.Column(
            "otp_enabled",
            sa.Boolean(),
            nullable=False,
            server_default="false",
        ),
    )


def downgrade() -> None:
    op.drop_column("tenants", "otp_enabled")
