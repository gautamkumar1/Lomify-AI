"""Admin-only API (e.g. audit log access). Requires superuser."""

import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentSuperuser
from app.core.config import get_settings
from app.core.dependencies import get_db
from app.core.email import send_email
from app.domain.tenants.service import TenantService
from app.domain.users.service import UserService
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.repositories.audit_repo import AuditRepository
from app.infrastructure.repositories.invite_token_repo import InviteTokenRepository
from app.shared.exceptions import BadRequestError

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


class InviteUserBody(BaseModel):
    tenant_id: UUID
    email: EmailStr


class MessageResponse(BaseModel):
    message: str


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


@router.post("/invite-user", response_model=MessageResponse)
async def invite_user(
    body: InviteUserBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> MessageResponse:
    """Create an invite token and send email. Enforces tenant seat limit."""
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_id(body.tenant_id)
    if not tenant or not tenant.is_active:
        raise BadRequestError(detail="Tenant not found or inactive")
    await set_request_tenant_id(session, tenant.id)
    user_svc = UserService(session)
    count = await user_svc.count_active_for_tenant(tenant.id)
    if count >= tenant.seat_limit:
        raise BadRequestError(detail="Seat limit reached")
    existing = await user_svc.get_by_email(body.email.lower().strip(), tenant.id)
    if existing:
        raise BadRequestError(detail="User with this email already exists in this tenant")
    raw = secrets.token_urlsafe(32)
    expires_at = _utcnow() + timedelta(hours=72)
    invite_repo = InviteTokenRepository(session)
    await invite_repo.create(
        tenant_id=tenant.id,
        email=body.email.lower().strip(),
        token=raw,
        expires_at=expires_at,
    )
    settings = get_settings()
    link = f"{settings.frontend_url.rstrip('/')}/accept-invite?token={raw}"
    html = (
        f"<p>You have been invited to join the platform.</p>"
        f'<p><a href="{link}">Accept invitation</a></p>'
    )
    await send_email(to=body.email.lower().strip(), subject="You've been invited", html_body=html)
    return MessageResponse(message="Invitation sent")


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
