"""Branch-scoped documents: tenant_id is nullable + RLS policy updated.

Milestone 5 requires a single `documents` row for branch documents.
Tenants should see those rows when their `tenants.branch_id` matches `documents.branch_id`.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "014_branch_docs_single_row"
down_revision: Union[str, None] = "013_doc_scope_dept"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Allow documents.tenant_id to be NULL for scope='branch' rows.
    op.alter_column(
        "documents",
        "tenant_id",
        existing_type=postgresql.UUID(as_uuid=True),
        nullable=True,
    )

    # Update RLS so scope='branch' rows are visible to tenants on the same branch.
    op.execute("DROP POLICY IF EXISTS documents_tenant_isolation ON documents")
    op.execute(
        """
        CREATE POLICY documents_tenant_isolation ON documents
        USING (
            (tenant_id = (current_setting('app.tenant_id', true)::uuid))
            OR (
                scope = 'branch'
                AND branch_id = (
                    SELECT t.branch_id
                    FROM tenants t
                    WHERE t.id = (current_setting('app.tenant_id', true)::uuid)
                )
            )
        )
        WITH CHECK (
            (tenant_id = (current_setting('app.tenant_id', true)::uuid))
            OR (
                scope = 'branch'
                AND branch_id = (
                    SELECT t.branch_id
                    FROM tenants t
                    WHERE t.id = (current_setting('app.tenant_id', true)::uuid)
                )
            )
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS documents_tenant_isolation ON documents")
    op.execute(
        """
        CREATE POLICY documents_tenant_isolation ON documents
        USING (tenant_id = (current_setting('app.tenant_id', true)::uuid))
        WITH CHECK (tenant_id = (current_setting('app.tenant_id', true)::uuid))
        """
    )
    op.alter_column(
        "documents",
        "tenant_id",
        existing_type=postgresql.UUID(as_uuid=True),
        nullable=False,
    )

