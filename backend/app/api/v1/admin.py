"""Admin-only API (e.g. audit log access). Requires superuser."""

import json
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import JSONResponse
from starlette.responses import Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentSuperuser
from app.domain.audit import AuditEvent, audit_log
from app.core.config import get_settings
from app.core.cost import calculate_cost
from app.core.dependencies import get_db
from app.core.email import send_email
from app.domain.branches.service import BranchService
from app.domain.tenants.service import TenantService
from app.domain.users.service import UserService
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.branch_model import BranchModel
from app.infrastructure.database.models.document_model import DocumentModel, DocumentStatus
from app.infrastructure.database.models.message_model import MessageModel
from app.infrastructure.database.models.tenant_model import TenantModel
from app.infrastructure.database.models.user_model import UserModel
from app.api.v1.documents import DocumentItem, DocumentsListResponse
from app.infrastructure.repositories.audit_repo import AuditRepository
from app.infrastructure.repositories.invite_token_repo import InviteTokenRepository
from app.shared.exceptions import BadRequestError, NotFoundError
from app.infrastructure.blob_storage import upload_document as upload_document_to_blob
from app.infrastructure.repositories.user_repo import UserRepository
from app.orchestration.document_external_cleanup import cleanup_document_external_storage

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
    system_prompt: str | None = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class BranchesListResponse(BaseModel):
    branches: list[BranchResponse]


class UserCountByMonth(BaseModel):
    month: str  # YYYY-MM
    count: int


class UsersPerBranchItem(BaseModel):
    branch_id: str
    branch_name: str
    user_count: int


class DashboardStatsResponse(BaseModel):
    total_users: int
    total_tenants: int
    tenants_active: int
    tenants_inactive: int
    branches_active: int
    branches_inactive: int
    users_by_month: list[UserCountByMonth]
    users_per_branch: list[UsersPerBranchItem]


class TenantUsageItem(BaseModel):
    tenant_id: str
    tenant_name: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    message_count: int


class DailyUsageItem(BaseModel):
    date: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float


class UsageStatsResponse(BaseModel):
    period_days: int
    total_messages: int
    total_prompt_tokens: int
    total_completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    by_tenant: list[TenantUsageItem]
    daily: list[DailyUsageItem]


class BranchDetailResponse(BaseModel):
    branch: BranchResponse
    tenant_count: int
    user_count: int


class CreateBranchBody(BaseModel):
    name: str
    description: str | None = None
    system_prompt: str | None = None


class UpdateBranchBody(BaseModel):
    name: str | None = None
    description: str | None = None
    is_active: bool | None = None
    system_prompt: str | None = None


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


class HardDeleteExternalFailureItem(BaseModel):
    document_id: UUID
    stage: str
    detail: str


class TenantHardDeleteAPIResponse(BaseModel):
    tenant_id: UUID
    tenant_existed: bool
    tenant_deleted: bool
    documents_processed: int
    external_failures: list[HardDeleteExternalFailureItem]


class UserHardDeleteAPIResponse(BaseModel):
    user_id: UUID
    tenant_id: UUID
    user_existed: bool
    user_deleted: bool
    private_documents_processed: int
    external_failures: list[HardDeleteExternalFailureItem]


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
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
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
    from app.core.email_templates import invite_email
    subject, html = invite_email(link)
    await send_email(to=body.email.lower().strip(), subject=subject, html_body=html)
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="invite_created",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=tenant.id,
            resource_type="invite",
            resource_id=body.email.lower().strip(),
            details=json.dumps({"email": body.email.lower().strip(), "expires_at": expires_at.isoformat()}),
            ip=ip,
            user_agent=ua,
        )
    )
    return MessageResponse(message="Invitation sent")


@router.get("/dashboard-stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> DashboardStatsResponse:
    """Aggregated metrics for the admin dashboard (charts + KPIs)."""
    total_users = int((await session.execute(select(func.count(UserModel.id)))).scalar() or 0)
    total_tenants = int((await session.execute(select(func.count(TenantModel.id)))).scalar() or 0)
    tenants_active = int(
        (await session.execute(select(func.count(TenantModel.id)).where(TenantModel.is_active.is_(True)))).scalar()
        or 0
    )
    tenants_inactive = max(0, total_tenants - tenants_active)
    branches_active = int(
        (await session.execute(select(func.count(BranchModel.id)).where(BranchModel.is_active.is_(True)))).scalar()
        or 0
    )
    branches_inactive = int(
        (await session.execute(select(func.count(BranchModel.id)).where(BranchModel.is_active.is_(False)))).scalar()
        or 0
    )

    # Last ~6 months of user sign-ups (grouped by calendar month).
    # Use one shared `month_start` expression for SELECT / GROUP BY / ORDER BY — PostgreSQL
    # rejects GROUP BY when `to_char(date_trunc(...))` in SELECT does not exactly match the
    # grouped expression (SQLAlchemy otherwise emitted separate date_trunc() trees).
    six_months_ago = _utcnow() - timedelta(days=185)
    month_start = func.date_trunc("month", UserModel.created_at)
    month_rows = (
        await session.execute(
            select(
                func.to_char(month_start, "YYYY-MM").label("ym"),
                func.count(UserModel.id),
            )
            .where(UserModel.created_at >= six_months_ago)
            .group_by(month_start)
            .order_by(month_start.asc())
        )
    ).all()

    users_by_month = [UserCountByMonth(month=str(r[0]), count=int(r[1])) for r in month_rows]

    # Users per branch (tenants linked to branch)
    per_branch_rows = (
        await session.execute(
            select(TenantModel.branch_id, func.count(UserModel.id))
            .select_from(UserModel)
            .join(TenantModel, TenantModel.id == UserModel.tenant_id)
            .where(TenantModel.branch_id.isnot(None))
            .group_by(TenantModel.branch_id)
        )
    ).all()
    counts_by_branch = {row[0]: int(row[1]) for row in per_branch_rows}

    branch_models = await BranchService(session).get_all_including_inactive()
    users_per_branch = [
        UsersPerBranchItem(
            branch_id=str(b.id),
            branch_name=b.name,
            user_count=counts_by_branch.get(b.id, 0),
        )
        for b in sorted(branch_models, key=lambda x: x.name.lower())
    ]

    return DashboardStatsResponse(
        total_users=total_users,
        total_tenants=total_tenants,
        tenants_active=tenants_active,
        tenants_inactive=tenants_inactive,
        branches_active=branches_active,
        branches_inactive=branches_inactive,
        users_by_month=users_by_month,
        users_per_branch=users_per_branch,
    )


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


@router.get("/usage-stats", response_model=UsageStatsResponse)
async def get_usage_stats(
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
    days: int = Query(default=30, ge=1, le=365, description="Rolling window in days"),
) -> UsageStatsResponse:
    """Aggregate assistant message token usage and estimated cost (superuser only)."""
    cutoff = _utcnow() - timedelta(days=days)
    usage_filters = and_(
        MessageModel.role == "assistant",
        MessageModel.created_at >= cutoff,
        MessageModel.prompt_tokens.isnot(None),
    )

    overall_row = (
        await session.execute(
            select(
                func.coalesce(func.sum(MessageModel.prompt_tokens), 0),
                func.coalesce(func.sum(MessageModel.completion_tokens), 0),
                func.coalesce(func.sum(MessageModel.total_tokens), 0),
                func.count(MessageModel.id),
            ).where(usage_filters)
        )
    ).one()

    total_prompt = int(overall_row[0] or 0)
    total_completion = int(overall_row[1] or 0)
    total_tok = int(overall_row[2] or 0)
    total_messages = int(overall_row[3] or 0)
    overall_cost = calculate_cost(total_prompt, total_completion)

    tenant_rows = (
        await session.execute(
            select(
                MessageModel.tenant_id,
                TenantModel.name,
                func.coalesce(func.sum(MessageModel.prompt_tokens), 0),
                func.coalesce(func.sum(MessageModel.completion_tokens), 0),
                func.coalesce(func.sum(MessageModel.total_tokens), 0),
                func.count(MessageModel.id),
            )
            .join(TenantModel, TenantModel.id == MessageModel.tenant_id)
            .where(usage_filters)
            .group_by(MessageModel.tenant_id, TenantModel.name)
        )
    ).all()

    by_tenant: list[TenantUsageItem] = []
    for tr in tenant_rows:
        tid, tname, p, c, tt, mc = tr
        p_i, c_i, tt_i, mc_i = int(p or 0), int(c or 0), int(tt or 0), int(mc or 0)
        cost = calculate_cost(p_i, c_i)
        by_tenant.append(
            TenantUsageItem(
                tenant_id=str(tid),
                tenant_name=tname or "",
                prompt_tokens=p_i,
                completion_tokens=c_i,
                total_tokens=tt_i,
                estimated_cost_usd=cost,
                message_count=mc_i,
            )
        )
    by_tenant.sort(key=lambda x: x.estimated_cost_usd, reverse=True)

    day_expr = func.date(MessageModel.created_at)
    daily_rows = (
        await session.execute(
            select(
                day_expr,
                func.coalesce(func.sum(MessageModel.prompt_tokens), 0),
                func.coalesce(func.sum(MessageModel.completion_tokens), 0),
                func.coalesce(func.sum(MessageModel.total_tokens), 0),
            )
            .where(usage_filters)
            .group_by(day_expr)
            .order_by(day_expr.asc())
        )
    ).all()

    daily: list[DailyUsageItem] = []
    for dr in daily_rows:
        d, p, c, tt = dr
        p_i, c_i, tt_i = int(p or 0), int(c or 0), int(tt or 0)
        if d is None:
            continue
        date_str = d.isoformat() if hasattr(d, "isoformat") else str(d)
        daily.append(
            DailyUsageItem(
                date=date_str,
                prompt_tokens=p_i,
                completion_tokens=c_i,
                total_tokens=tt_i,
                estimated_cost_usd=calculate_cost(p_i, c_i),
            )
        )

    return UsageStatsResponse(
        period_days=days,
        total_messages=total_messages,
        total_prompt_tokens=total_prompt,
        total_completion_tokens=total_completion,
        total_tokens=total_tok,
        estimated_cost_usd=overall_cost,
        by_tenant=by_tenant,
        daily=daily,
    )


@router.get("/branches", response_model=BranchesListResponse)
async def list_branches(
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> BranchesListResponse:
    svc = BranchService(session)
    branches = await svc.get_all_including_inactive()
    return BranchesListResponse(branches=[BranchResponse.model_validate(b) for b in branches])


@router.get("/branches/{branch_id}", response_model=BranchDetailResponse)
async def get_branch_detail(
    branch_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> BranchDetailResponse:
    """Branch metadata plus tenant and user counts for the detail page."""
    svc = BranchService(session)
    branch = await svc.get_by_id(branch_id)
    if not branch:
        raise NotFoundError(detail="Branch not found")

    tenant_count = int(
        (
            await session.execute(
                select(func.count(TenantModel.id)).where(TenantModel.branch_id == branch_id)
            )
        ).scalar()
        or 0
    )
    user_count = int(
        (
            await session.execute(
                select(func.count(UserModel.id))
                .select_from(UserModel)
                .join(TenantModel, TenantModel.id == UserModel.tenant_id)
                .where(TenantModel.branch_id == branch_id)
            )
        ).scalar()
        or 0
    )

    return BranchDetailResponse(
        branch=BranchResponse.model_validate(branch),
        tenant_count=tenant_count,
        user_count=user_count,
    )


@router.post("/branches", response_model=BranchResponse)
async def create_branch(
    body: CreateBranchBody,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
) -> BranchResponse:
    svc = BranchService(session)
    normalized_name = body.name.strip()
    if not normalized_name:
        raise BadRequestError(detail="Branch name is required")

    existing = await svc.get_by_name(normalized_name)
    if existing:
        raise BadRequestError(detail="Branch name already exists")

    created = await svc.create(
        name=normalized_name,
        description=body.description,
        system_prompt=body.system_prompt,
    )
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="branch_create",
            outcome="success",
            actor_id=current_user.id,
            resource_type="branch",
            resource_id=str(created.id),
            details=json.dumps(
                {
                    "name": created.name,
                    "description": created.description,
                    "is_active": created.is_active,
                },
                default=str,
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return BranchResponse.model_validate(created)


@router.patch("/branches/{branch_id}", response_model=BranchResponse)
async def update_branch(
    branch_id: UUID,
    body: UpdateBranchBody,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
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
        system_prompt=body.system_prompt,
    )
    if not updated:
        raise NotFoundError(detail="Branch not found")
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="branch_update",
            outcome="success",
            actor_id=current_user.id,
            resource_type="branch",
            resource_id=str(branch_id),
            details=json.dumps(
                {
                    "name": updated.name,
                    "description": updated.description,
                    "is_active": updated.is_active,
                },
                default=str,
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return BranchResponse.model_validate(updated)


@router.delete("/branches/{branch_id}", response_model=MessageResponse)
async def delete_branch(
    branch_id: UUID,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
) -> MessageResponse:
    """Delete a branch and branch-scoped documents. Blocks when tenants still reference the branch."""
    svc = BranchService(session)
    branch = await svc.get_by_id(branch_id)
    if not branch:
        raise NotFoundError(detail="Branch not found")

    tenants = (
        await session.execute(select(TenantModel).where(TenantModel.branch_id == branch_id))
    ).scalars().all()
    if tenants:
        raise BadRequestError(detail="Cannot delete branch with active tenant assignments")

    docs = (
        await session.execute(
            select(DocumentModel).where(
                DocumentModel.scope == "branch",
                DocumentModel.branch_id == branch_id,
            )
        )
    ).scalars().all()
    external_failures = []
    for doc in docs:
        external_failures.extend(
            cleanup_document_external_storage(
                document_id=doc.id,
                blob_path=doc.blob_path,
            )
        )
        await session.delete(doc)

    await session.delete(branch)
    await session.commit()

    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="branch_delete",
            outcome="partial" if external_failures else "success",
            actor_id=current_user.id,
            resource_type="branch",
            resource_id=str(branch_id),
            details=(
                json.dumps({"external_failure_count": len(external_failures)}, default=str)
                if external_failures
                else None
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return MessageResponse(message="Branch deleted")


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
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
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
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="tenant_create",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=created.id,
            resource_type="tenant",
            resource_id=str(created.id),
            details=json.dumps(
                {
                    "name": created.name,
                    "slug": created.slug,
                    "branch_id": str(created.branch_id) if created.branch_id else None,
                    "seat_limit": created.seat_limit,
                },
                default=str,
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return tenant_response


@router.patch("/tenants/{tenant_id}", response_model=TenantResponse)
async def update_tenant(
    tenant_id: UUID,
    body: UpdateTenantBody,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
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
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="tenant_update",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=tenant_id,
            resource_type="tenant",
            resource_id=str(tenant_id),
            details=json.dumps(
                {
                    "updated_fields": update_payload,
                },
                default=str,
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return tenant_response


@router.delete(
    "/tenants/{tenant_id}",
    response_model=TenantHardDeleteAPIResponse,
    summary="Hard-delete a tenant (GDPR)",
)
async def admin_hard_delete_tenant(
    tenant_id: UUID,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
) -> TenantHardDeleteAPIResponse:
    """Best-effort blob + Azure Search cleanup for all tenant documents, then DB cascade."""
    svc = TenantService(session)
    result = await svc.delete_tenant(tenant_id)
    if not result.tenant_existed:
        raise NotFoundError(detail="Tenant not found")
    await session.commit()
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="tenant_hard_delete",
            outcome="partial" if result.external_failures else "success",
            actor_id=current_user.id,
            tenant_id=tenant_id,
            resource_type="tenant",
            resource_id=str(tenant_id),
            details=(
                json.dumps({"external_failure_count": len(result.external_failures)}, default=str)
                if result.external_failures
                else None
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return TenantHardDeleteAPIResponse(
        tenant_id=result.tenant_id,
        tenant_existed=result.tenant_existed,
        tenant_deleted=result.tenant_deleted,
        documents_processed=result.documents_processed,
        external_failures=[
            HardDeleteExternalFailureItem(document_id=f.document_id, stage=f.stage, detail=f.detail)
            for f in result.external_failures
        ],
    )


@router.patch("/tenants/{tenant_id}/otp", response_model=MessageResponse)
async def toggle_tenant_otp(
    tenant_id: UUID,
    body: dict,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> MessageResponse:
    """Enable or disable OTP 2FA for a tenant. Pass {\"enabled\": true|false}. Superuser only."""
    enabled = body.get("enabled")
    if not isinstance(enabled, bool):
        raise BadRequestError(detail="Body must be {\"enabled\": true} or {\"enabled\": false}")
    tenant = await session.get(TenantModel, tenant_id)
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found",
        )
    tenant.otp_enabled = enabled
    await session.commit()
    return MessageResponse(message=f"OTP {'enabled' if enabled else 'disabled'} for tenant")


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
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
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
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="user_update",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=body.tenant_id,
            resource_type="user",
            resource_id=str(user_id),
            details=json.dumps(
                {
                    "changes": {
                        "is_active": {
                            "from": user.is_active,
                            "to": body.is_active,
                        }
                    }
                },
                default=str,
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return MessageResponse(message="User updated")


@router.delete(
    "/users/{user_id}",
    response_model=UserHardDeleteAPIResponse,
    summary="Hard-delete a user (GDPR)",
)
async def admin_hard_delete_user(
    user_id: UUID,
    tenant_id: Annotated[UUID, Query(description="Tenant the user belongs to")],
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
) -> UserHardDeleteAPIResponse:
    """Private-scope documents cleaned up externally, then user row (DB cascades)."""
    tenant_svc = TenantService(session)
    if not await tenant_svc.get_by_id(tenant_id):
        raise NotFoundError(detail="Tenant not found")
    repo = UserRepository(session)
    result = await repo.delete_user(user_id, tenant_id)
    if not result.user_existed:
        raise NotFoundError(detail="User not found")
    await session.commit()
    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    audit_log(
        AuditEvent(
            action="user_hard_delete",
            outcome="partial" if result.external_failures else "success",
            actor_id=current_user.id,
            tenant_id=tenant_id,
            resource_type="user",
            resource_id=str(user_id),
            details=(
                json.dumps({"external_failure_count": len(result.external_failures)}, default=str)
                if result.external_failures
                else None
            ),
            ip=ip,
            user_agent=ua,
        )
    )
    return UserHardDeleteAPIResponse(
        user_id=result.user_id,
        tenant_id=result.tenant_id,
        user_existed=result.user_existed,
        user_deleted=result.user_deleted,
        private_documents_processed=result.private_documents_processed,
        external_failures=[
            HardDeleteExternalFailureItem(document_id=f.document_id, stage=f.stage, detail=f.detail)
            for f in result.external_failures
        ],
    )


class BranchDocumentUploadItem(BaseModel):
    document_id: UUID
    tenant_id: UUID | None
    status: str


class BranchDocumentUploadResponse(BaseModel):
    documents: list[BranchDocumentUploadItem]


async def _run_branch_document_ingestion(
    *,
    file_content: bytes,
    filename: str,
    content_type: str,
    tenant_id: UUID,
    user_id: UUID,
    document_id: UUID,
) -> None:
    """Background task: chunk, embed and push document to Azure Search."""
    from app.infrastructure.database.session import async_session_maker
    from app.orchestration.document_service import DocumentService
    from app.llm.azure_openai_service import AzureOpenAIService

    async with async_session_maker() as session:
        service = DocumentService(session=session, llm_service=AzureOpenAIService())
        await service.ingest_document(
            file_content=file_content,
            filename=filename,
            content_type=content_type,
            tenant_id=tenant_id,
            user_id=user_id,
            document_id=document_id,
        )


@router.get(
    "/branches/{branch_id}/documents",
    response_model=DocumentsListResponse,
)
async def list_branch_documents(
    branch_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> DocumentsListResponse:
    """List branch-scoped documents (single row model)."""
    tenant = (
        await session.execute(select(TenantModel).where(TenantModel.branch_id == branch_id).limit(1))
    ).scalars().first()

    if not tenant:
        return DocumentsListResponse(documents=[])

    await set_request_tenant_id(session, tenant.id)
    rows = (
        await session.execute(
            select(DocumentModel)
            .where(
                DocumentModel.scope == "branch",
                DocumentModel.branch_id == branch_id,
            )
            .order_by(DocumentModel.created_at.desc())
        )
    ).scalars().all()

    return DocumentsListResponse(
        documents=[
            DocumentItem(
                id=doc.id,
                filename=doc.filename,
                user_id=doc.user_id,
                content_type=doc.content_type,
                scope=doc.scope,
                status=doc.status,
                created_at=doc.created_at.isoformat(),
                chunk_count=doc.chunk_count or 0,
                file_size=doc.file_size or 0,
            )
            for doc in rows
        ]
    )


@router.post(
    "/branches/{branch_id}/documents/upload",
    response_model=BranchDocumentUploadResponse,
)
async def upload_branch_document_to_branch(
    branch_id: UUID,
    background_tasks: BackgroundTasks,
    current_user: CurrentSuperuser,
    session: AsyncSession = Depends(get_db),
    file: UploadFile = File(..., description="Document file to ingest"),
) -> BranchDocumentUploadResponse:
    """Upload a branch-scoped document (single `documents` row) for all branch tenants."""
    try:
        content = await file.read()
        file_size = len(content)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "file_read_error", "message": "Failed to read uploaded file"},
        )

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "empty_file", "message": "Uploaded file is empty"},
        )

    branch_tenants = (
        await session.execute(select(TenantModel).where(TenantModel.branch_id == branch_id))
    ).scalars().all()
    if not branch_tenants:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "branch_has_no_tenants", "message": "No tenants belong to this branch"},
        )

    # Pick one tenant in the branch to satisfy RLS for inserting the branch-scoped document row.
    representative_tenant = branch_tenants[0]
    filename = file.filename or "upload"
    content_type = file.content_type or "application/octet-stream"

    # Insert exactly one row for the branch document.
    await set_request_tenant_id(session, representative_tenant.id)
    doc = DocumentModel(
        tenant_id=None,
        user_id=current_user.id,
        filename=filename,
        content_type=content_type,
        status=DocumentStatus.INDEXING.value,
        scope="branch",
        branch_id=branch_id,
        blob_path=None,
        chunk_count=0,
        file_size=file_size,
    )
    session.add(doc)
    await session.flush()

    try:
        blob_path = upload_document_to_blob(
            tenant_id=representative_tenant.id,
            document_id=doc.id,
            filename=filename,
            content=content,
            content_type=content_type,
        )
    except Exception:
        doc.status = DocumentStatus.FAILED.value
        await session.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "blob_upload_failed", "message": "Failed to upload file to storage"},
        )

    doc.blob_path = blob_path
    await session.commit()

    # Ingest/index chunks for each tenant so Azure Search (tenant_id filter)
    # returns the branch document context for all tenants in the branch.
    for tenant in branch_tenants:
        background_tasks.add_task(
            _run_branch_document_ingestion,
            file_content=content,
            filename=filename,
            content_type=content_type,
            tenant_id=tenant.id,
            user_id=current_user.id,
            document_id=doc.id,
        )

    return BranchDocumentUploadResponse(
        documents=[
            BranchDocumentUploadItem(
                document_id=doc.id,
                tenant_id=None,
                status=DocumentStatus.INDEXING.value,
            )
        ]
    )


@router.delete(
    "/branches/{branch_id}/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_branch_document(
    request: Request,
    branch_id: UUID,
    document_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentSuperuser,
) -> Response:
    """Delete a branch-scoped document. Admin only."""
    tenant = (
        await session.execute(select(TenantModel).where(TenantModel.branch_id == branch_id).limit(1))
    ).scalars().first()
    if tenant:
        await set_request_tenant_id(session, tenant.id)

    doc = (
        await session.execute(
            select(DocumentModel).where(
                DocumentModel.id == document_id,
                DocumentModel.scope == "branch",
                DocumentModel.branch_id == branch_id,
            )
        )
    ).scalars().first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "document_not_found", "message": "Branch document not found"},
        )

    external_failures = cleanup_document_external_storage(
        document_id=doc.id,
        blob_path=doc.blob_path,
    )

    await session.delete(doc)
    await session.commit()

    ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent")
    tenant_id_for_audit = tenant.id if tenant else None
    if external_failures:
        audit_log(
            AuditEvent(
                action="branch_document_delete",
                outcome="partial",
                actor_id=current_user.id,
                tenant_id=tenant_id_for_audit,
                resource_type="document",
                resource_id=str(document_id),
                details=json.dumps(
                    {
                        "code": "document_delete_partial",
                        "external_failures": [
                            {"document_id": str(f.document_id), "stage": f.stage, "detail": f.detail}
                            for f in external_failures
                        ],
                    },
                    default=str,
                ),
                ip=ip,
                user_agent=ua,
            )
        )
        return JSONResponse(
            status_code=status.HTTP_207_MULTI_STATUS,
            content={
                "code": "document_delete_partial",
                "message": "Document removed from the database but blob or search cleanup failed.",
                "document_id": str(doc.id),
                "external_failures": [
                    {"document_id": str(f.document_id), "stage": f.stage, "detail": f.detail}
                    for f in external_failures
                ],
            },
        )

    audit_log(
        AuditEvent(
            action="branch_document_delete",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=tenant_id_for_audit,
            resource_type="document",
            resource_id=str(document_id),
            ip=ip,
            user_agent=ua,
        )
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
