"""Admin-only API (e.g. audit log access). Requires superuser."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentSuperuser
from app.core.dependencies import get_db
from app.infrastructure.repositories.audit_repo import AuditRepository

router = APIRouter(prefix="/admin", tags=["admin"])


class AuditLogItem(BaseModel):
    """Single audit log entry for API response. No passwords or tokens."""

    id: str
    timestamp: datetime
    actor_id: str | None
    tenant_id: str | None
    action: str
    resource_type: str | None
    resource_id: str | None
    outcome: str
    ip: str | None
    user_agent: str | None
    details: str | None

    class Config:
        from_attributes = True


class AuditLogsListResponse(BaseModel):
    logs: list[AuditLogItem]


@router.get("/audit-logs", response_model=AuditLogsListResponse)
async def list_audit_logs(
    current_user: CurrentSuperuser,
    session: AsyncSession = Depends(get_db),
    tenant_id: UUID | None = Query(None, description="Filter by tenant"),
    actor_id: UUID | None = Query(None, description="Filter by actor (user)"),
    action: str | None = Query(None, description="Filter by action (e.g. login_success)"),
    from_ts: datetime | None = Query(None, description="From timestamp (UTC)"),
    to_ts: datetime | None = Query(None, description="To timestamp (UTC)"),
    limit: int = Query(100, ge=1, le=500, description="Max rows to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
) -> AuditLogsListResponse:
    """List audit logs. Superuser only. Use for compliance and incident response."""
    repo = AuditRepository(session)
    rows = await repo.list_logs(
        tenant_id=tenant_id,
        actor_id=actor_id,
        action=action,
        from_ts=from_ts,
        to_ts=to_ts,
        limit=limit,
        offset=offset,
    )
    return AuditLogsListResponse(
        logs=[
            AuditLogItem(
                id=str(r.id),
                timestamp=r.timestamp,
                actor_id=str(r.actor_id) if r.actor_id else None,
                tenant_id=str(r.tenant_id) if r.tenant_id else None,
                action=r.action,
                resource_type=r.resource_type,
                resource_id=r.resource_id,
                outcome=r.outcome,
                ip=r.ip,
                user_agent=r.user_agent,
                details=r.details,
            )
            for r in rows
        ]
    )
