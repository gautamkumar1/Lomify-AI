"""Enable RLS on users for multi-tenant isolation.

Revision ID: 002_rls_users
Revises: 001_initial
Create Date: 2026-03-02

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "002_rls_users"
down_revision: Union[str, None] = "001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Enable RLS on tenant-scoped table (users). Tenants table is not RLS-enabled so login/register
    # can resolve tenant by slug; set app.tenant_id per request before any users query.
    op.execute("ALTER TABLE users ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE users FORCE ROW LEVEL SECURITY")
    op.execute(
        "CREATE POLICY users_tenant_isolation ON users "
        "USING (tenant_id = (current_setting('app.tenant_id', true)::uuid)) "
        "WITH CHECK (tenant_id = (current_setting('app.tenant_id', true)::uuid))"
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS users_tenant_isolation ON users")
    op.execute("ALTER TABLE users DISABLE ROW LEVEL SECURITY")
