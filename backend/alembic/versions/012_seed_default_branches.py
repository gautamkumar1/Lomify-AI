"""Seed default branches.

Revision ID: 012_seed_default_branches
Revises: 011_branches_tenants
"""
from typing import Sequence, Union

from alembic import op

revision: str = "012_seed_default_branches"
down_revision: Union[str, None] = "011_branches_tenants"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        INSERT INTO branches (id, name, description, is_active)
        VALUES
          (gen_random_uuid(), 'Construction', NULL, true),
          (gen_random_uuid(), 'Restaurant', NULL, true),
          (gen_random_uuid(), 'Transport', NULL, true),
          (gen_random_uuid(), 'Legal', NULL, true)
        ON CONFLICT (name) DO NOTHING
        """
    )


def downgrade() -> None:
    pass
