"""Admin-only API (e.g. audit log access). Requires superuser."""

import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentSuperuser
from app.core.config import get_settings
from app.core.dependencies import get_db
from app.core.email import send_email
from app.domain.branches.service import BranchService
from app.domain.tenants.service import TenantService
from app.domain.users.service import UserService
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.branch_model import BranchModel
from app.infrastructure.database.models.tenant_model import TenantModel
from app.infrastructure.database.models.user_model import UserModel
from app.infrastructure.repositories.audit_repo import AuditRepository
from app.infrastructure.repositories.invite_token_repo import InviteTokenRepository
from app.shared.exceptions import BadRequestError, NotFoundError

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


class BranchResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class BranchesListResponse(BaseModel):
    branches: list[BranchResponse]


class CreateBranchBody(BaseModel):
    name: str
    description: str | None = None


class UpdateBranchBody(BaseModel):
    name: str | None = None
    description: str | None = None
    is_active: bool | None = None


class TenantResponse(BaseModel):
    id: UUID
    name: str
    slug: str
    branch_id: UUID | None
    branch_name: str | None
    seat_limit: int
    active_user_count: int
    is_active: bool
    created_at: datetime


class TenantsListResponse(BaseModel):
    tenants: list[TenantResponse]


class CreateTenantBody(BaseModel):
    name: str
    slug: str
    branch_id: UUID | None = None
    seat_limit: int = Field(default=10, ge=1)


class UpdateTenantBody(BaseModel):
    name: str | None = None
    slug: str | None = None
    branch_id: UUID | None = None
    seat_limit: int | None = Field(default=None, ge=1)
    is_active: bool | None = None


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: str | None
    is_active: bool
    is_superuser: bool
    created_at: datetime


class UsersListResponse(BaseModel):
    users: list[UserResponse]


class UpdateUserBody(BaseModel):
    tenant_id: UUID
    is_active: bool


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _tenants_with_active_user_count_query():
    active_counts_subq = (
        select(
            UserModel.tenant_id.label("tenant_id"),
            func.count(UserModel.id).label("active_user_count"),
        )
        .where(UserModel.is_active.is_(True))
        .group_by(UserModel.tenant_id)
        .subquery()
    )
    return (
        select(
            TenantModel.id,
            TenantModel.name,
            TenantModel.slug,
            TenantModel.branch_id,
            BranchModel.name.label("branch_name"),
            TenantModel.seat_limit,
            func.coalesce(active_counts_subq.c.active_user_count, 0).label("active_user_count"),
            TenantModel.is_active,
            TenantModel.created_at,
        )
        .outerjoin(BranchModel, BranchModel.id == TenantModel.branch_id)
        .outerjoin(active_counts_subq, active_counts_subq.c.tenant_id == TenantModel.id)
        .order_by(TenantModel.name.asc())
    )


async def _get_tenant_response_by_id(session: AsyncSession, tenant_id: UUID) -> TenantResponse | None:
    result = await session.execute(
        _tenants_with_active_user_count_query().where(TenantModel.id == tenant_id)
    )
    row = result.one_or_none()
    if not row:
        return None
    data = row._mapping
    return TenantResponse(
        id=data["id"],
        name=data["name"],
        slug=data["slug"],
        branch_id=data["branch_id"],
        branch_name=data["branch_name"],
        seat_limit=data["seat_limit"],
        active_user_count=int(data["active_user_count"]),
        is_active=data["is_active"],
        created_at=data["created_at"],
    )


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


@router.get("/branches", response_model=BranchesListResponse)
async def list_branches(
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> BranchesListResponse:
    svc = BranchService(session)
    branches = await svc.get_all_including_inactive()
    return BranchesListResponse(branches=[BranchResponse.model_validate(b) for b in branches])


@router.post("/branches", response_model=BranchResponse)
async def create_branch(
    body: CreateBranchBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> BranchResponse:
    svc = BranchService(session)
    normalized_name = body.name.strip()
    if not normalized_name:
        raise BadRequestError(detail="Branch name is required")

    existing = await svc.get_by_name(normalized_name)
    if existing:
        raise BadRequestError(detail="Branch name already exists")

    created = await svc.create(name=normalized_name, description=body.description)
    return BranchResponse.model_validate(created)


@router.patch("/branches/{branch_id}", response_model=BranchResponse)
async def update_branch(
    branch_id: UUID,
    body: UpdateBranchBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> BranchResponse:
    svc = BranchService(session)

    normalized_name: str | None = None
    if body.name is not None:
        normalized_name = body.name.strip()
        if not normalized_name:
            raise BadRequestError(detail="Branch name cannot be empty")
        existing = await svc.get_by_name(normalized_name)
        if existing and existing.id != branch_id:
            raise BadRequestError(detail="Branch name already exists")

    updated = await svc.update(
        branch_id=branch_id,
        name=normalized_name,
        description=body.description,
        is_active=body.is_active,
    )
    if not updated:
        raise NotFoundError(detail="Branch not found")
    return BranchResponse.model_validate(updated)


@router.get("/tenants", response_model=TenantsListResponse)
async def list_tenants(
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> TenantsListResponse:
    result = await session.execute(_tenants_with_active_user_count_query())
    tenants = [
        TenantResponse(
            id=row.id,
            name=row.name,
            slug=row.slug,
            branch_id=row.branch_id,
            branch_name=row.branch_name,
            seat_limit=row.seat_limit,
            active_user_count=int(row.active_user_count),
            is_active=row.is_active,
            created_at=row.created_at,
        )
        for row in result
    ]
    return TenantsListResponse(tenants=tenants)


@router.post("/tenants", response_model=TenantResponse)
async def create_tenant(
    body: CreateTenantBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> TenantResponse:
    svc = TenantService(session)
    branch_svc = BranchService(session)
    normalized_name = body.name.strip()
    normalized_slug = body.slug.lower().strip()
    if not normalized_name:
        raise BadRequestError(detail="Tenant name is required")
    if not normalized_slug:
        raise BadRequestError(detail="Tenant slug is required")

    existing_slug = await svc.get_by_slug(normalized_slug)
    if existing_slug:
        raise BadRequestError(detail="Tenant slug already exists")

    if body.branch_id is not None:
        branch = await branch_svc.get_by_id(body.branch_id)
        if not branch:
            raise BadRequestError(detail="Branch not found")

    created = await svc.create(
        name=normalized_name,
        slug=normalized_slug,
        branch_id=body.branch_id,
        seat_limit=body.seat_limit,
    )
    tenant_response = await _get_tenant_response_by_id(session, created.id)
    if not tenant_response:
        raise NotFoundError(detail="Tenant not found")
    return tenant_response


@router.patch("/tenants/{tenant_id}", response_model=TenantResponse)
async def update_tenant(
    tenant_id: UUID,
    body: UpdateTenantBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> TenantResponse:
    svc = TenantService(session)
    branch_svc = BranchService(session)

    current = await svc.get_by_id(tenant_id)
    if not current:
        raise NotFoundError(detail="Tenant not found")

    update_payload: dict[str, object] = {}
    if body.name is not None:
        normalized_name = body.name.strip()
        if not normalized_name:
            raise BadRequestError(detail="Tenant name cannot be empty")
        update_payload["name"] = normalized_name

    if body.slug is not None:
        normalized_slug = body.slug.lower().strip()
        if not normalized_slug:
            raise BadRequestError(detail="Tenant slug cannot be empty")
        existing_slug = await svc.get_by_slug(normalized_slug)
        if existing_slug and existing_slug.id != tenant_id:
            raise BadRequestError(detail="Tenant slug already exists")
        update_payload["slug"] = normalized_slug

    if body.branch_id is not None:
        branch = await branch_svc.get_by_id(body.branch_id)
        if not branch:
            raise BadRequestError(detail="Branch not found")
        update_payload["branch_id"] = body.branch_id

    if body.seat_limit is not None:
        update_payload["seat_limit"] = body.seat_limit
    if body.is_active is not None:
        update_payload["is_active"] = body.is_active

    updated = await svc.update(tenant_id=tenant_id, **update_payload)
    if not updated:
        raise NotFoundError(detail="Tenant not found")

    tenant_response = await _get_tenant_response_by_id(session, tenant_id)
    if not tenant_response:
        raise NotFoundError(detail="Tenant not found")
    return tenant_response


@router.get("/tenants/{tenant_id}/users", response_model=UsersListResponse)
async def list_tenant_users(
    tenant_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> UsersListResponse:
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_id(tenant_id)
    if not tenant:
        raise NotFoundError(detail="Tenant not found")

    user_svc = UserService(session)
    users = await user_svc.get_all_for_tenant(tenant_id)
    return UsersListResponse(
        users=[
            UserResponse(
                id=u.id,
                email=u.email,
                full_name=u.full_name,
                is_active=u.is_active,
                is_superuser=u.is_superuser,
                created_at=u.created_at if u.created_at is not None else _utcnow(),
            )
            for u in users
        ]
    )


@router.patch("/users/{user_id}", response_model=MessageResponse)
async def update_user(
    user_id: UUID,
    body: UpdateUserBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> MessageResponse:
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_id(body.tenant_id)
    if not tenant:
        raise BadRequestError(detail="Tenant not found")

    user_svc = UserService(session)
    user = await user_svc.get_by_id(user_id=user_id, tenant_id=body.tenant_id)
    if not user:
        raise NotFoundError(detail="User not found")

    await user_svc.set_active(
        user_id=user_id,
        tenant_id=body.tenant_id,
        is_active=body.is_active,
    )
    return MessageResponse(message="User updated")
