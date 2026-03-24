"""Add branches table and tenants.branch_id.

Revision ID: 011_branches_tenants
Revises: 010_invite_reset
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "011_branches_tenants"
down_revision: Union[str, None] = "010_invite_reset"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("branches"):
        op.create_table(
            "branches",
            sa.Column(
                "id",
                postgresql.UUID(as_uuid=True),
                nullable=False,
            ),
            sa.Column("name", sa.String(length=255), nullable=False),
            sa.Column("description", sa.String(length=500), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("now()"),
            ),
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("now()"),
            ),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("name", name="uq_branches_name"),
        )

    tenant_columns = {col["name"] for col in inspector.get_columns("tenants")}
    if "branch_id" not in tenant_columns:
        op.add_column("tenants", sa.Column("branch_id", postgresql.UUID(as_uuid=True), nullable=True))

    tenant_indexes = {idx["name"] for idx in inspector.get_indexes("tenants")}
    if "ix_tenants_branch_id" not in tenant_indexes:
        op.create_index("ix_tenants_branch_id", "tenants", ["branch_id"], unique=False)

    tenant_fks = {fk["name"] for fk in inspector.get_foreign_keys("tenants")}
    if "fk_tenants_branch_id_branches" not in tenant_fks:
        op.create_foreign_key(
            "fk_tenants_branch_id_branches",
            "tenants",
            "branches",
            ["branch_id"],
            ["id"],
            ondelete="SET NULL",
        )

def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    tenant_fks = {fk["name"] for fk in inspector.get_foreign_keys("tenants")}
    if "fk_tenants_branch_id_branches" in tenant_fks:
        op.drop_constraint("fk_tenants_branch_id_branches", "tenants", type_="foreignkey")

    tenant_indexes = {idx["name"] for idx in inspector.get_indexes("tenants")}
    if "ix_tenants_branch_id" in tenant_indexes:
        op.drop_index("ix_tenants_branch_id", table_name="tenants")

    tenant_columns = {col["name"] for col in inspector.get_columns("tenants")}
    if "branch_id" in tenant_columns:
        op.drop_column("tenants", "branch_id")

    if inspector.has_table("branches"):
        op.drop_table("branches")
