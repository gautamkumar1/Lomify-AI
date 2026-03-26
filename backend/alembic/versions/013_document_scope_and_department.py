"""Add document scope and department columns.

Revision ID: 013_doc_scope_dept
Revises: 012_seed_default_branches
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "013_doc_scope_dept"
down_revision: Union[str, None] = "012_seed_default_branches"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("scope", sa.String(length=20), nullable=False, server_default="tenant"),
    )
    op.create_check_constraint(
        "ck_documents_scope_allowed",
        "documents",
        "scope IN ('private', 'tenant', 'department', 'branch')",
    )
    op.add_column(
        "documents",
        sa.Column("branch_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "documents",
        sa.Column("department_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("department_id", postgresql.UUID(as_uuid=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "department_id")
    op.drop_column("documents", "department_id")
    op.drop_column("documents", "branch_id")
    op.drop_constraint("ck_documents_scope_allowed", "documents", type_="check")
    op.drop_column("documents", "scope")
