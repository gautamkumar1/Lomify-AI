"""Per-request DB session context for RLS: set app.tenant_id so row-level security applies."""
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def set_request_tenant_id(session: AsyncSession, tenant_id: UUID) -> None:
    """Set app.tenant_id for the current transaction. Required for RLS on tenant-scoped tables.
    Call before any query that touches tenant-scoped data; do not bypass RLS in application code."""
    await session.execute(
        text("SELECT set_config('app.tenant_id', :tid, true)"),
        {"tid": str(tenant_id)},
    )
