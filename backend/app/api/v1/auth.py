import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Annotated

from app.infrastructure.database.models.user_model import UserModel

from app.api.deps import CurrentSuperuser, CurrentUser, get_access_token_from_request, get_current_user_required
from app.core.config import get_settings
from app.core.dependencies import get_db
from app.core.email import send_email
from app.core.device_session import device_type_from_user_agent
from app.core.security import (
    build_cookie_params,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.session_tokens import validate_access_session
from app.core.rate_limit import check_and_increment
from app.domain.audit import AuditEvent, audit_log
from app.domain.branches.service import BranchService
from app.domain.tenants.service import TenantService
from app.domain.users.entities import User as UserEntity
from app.domain.users.service import UserService
from app.infrastructure.cache.redis_client import get_redis
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.repositories.invite_token_repo import InviteTokenRepository
from app.infrastructure.repositories.password_reset_token_repo import PasswordResetTokenRepository
from app.shared.exceptions import (
    BadRequestError,
    UnauthorizedError,
    invalid_credentials,
    inactive_user,
    tenant_not_found,
)


def _client_info(request: Request) -> tuple[str | None, str | None]:
    """Return (ip, user_agent) for audit. Uses request.client.host; no X-Forwarded-For for now."""
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    return ip, user_agent

router = APIRouter(prefix="/auth", tags=["auth"])


# --- Schemas ---


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)
    tenant_slug: str | None = Field(None, description="Tenant slug (e.g. from subdomain or body)")


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds


class UserMe(BaseModel):
    id: str
    tenant_id: str
    email: str
    full_name: str | None
    is_active: bool
    is_superuser: bool
    otp_enabled: bool = False
    tenant_name: str | None = None
    branch_name: str | None = None
    created_at: datetime | None = None

    class Config:
        from_attributes = True


async def _build_user_me(session: AsyncSession, user: UserEntity) -> UserMe:
    """Resolve tenant / branch display names for settings and profile."""
    tenant_name: str | None = None
    branch_name: str | None = None
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_id(user.tenant_id)
    if tenant:
        tenant_name = tenant.name
        if tenant.branch_id:
            branch_svc = BranchService(session)
            branch = await branch_svc.get_by_id(tenant.branch_id)
            if branch:
                branch_name = branch.name
    return UserMe(
        id=str(user.id),
        tenant_id=str(user.tenant_id),
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        otp_enabled=user.otp_enabled,
        tenant_name=tenant_name,
        branch_name=branch_name,
        created_at=user.created_at,
    )


class RefreshBody(BaseModel):
    refresh_token: str | None = Field(None, description="If not provided, read from cookie")


class RegisterBody(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str | None = None
    tenant_slug: str = Field(..., min_length=1, description="Tenant to register under")


class AcceptInviteInfoResponse(BaseModel):
    email: str
    tenant_slug: str


class SetPasswordBody(BaseModel):
    token: str = Field(..., min_length=1)
    password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=1)


class ForgotPasswordBody(BaseModel):
    email: EmailStr
    tenant_slug: str | None = Field(None, min_length=1)


class ResetPasswordBody(BaseModel):
    token: str = Field(..., min_length=1)
    password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=1)


class MessageResponse(BaseModel):
    message: str


class OTPPreferenceBody(BaseModel):
    enabled: bool


class OTPRequiredResponse(BaseModel):
    otp_required: bool = True
    user_id: str
    tenant_id: str
    session_id: str


class VerifyOTPBody(BaseModel):
    user_id: str
    tenant_id: str
    session_id: str
    otp: str = Field(..., min_length=6, max_length=6)


# --- Routes ---


@router.post("/login", response_model=TokenPair | OTPRequiredResponse)
async def login(
    request: Request,
    body: LoginBody,
    response: Response,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> TokenPair | OTPRequiredResponse:
    """Login with email + password. Requires tenant_slug for multi-tenant. Sets HTTP-only cookie."""
    ip, user_agent = _client_info(request)
    # Brute-force protection: limit login attempts per IP (fail open if Redis unavailable)
    try:
        redis = get_redis()
        settings = get_settings()
        key_ip = f"login:ip:{ip or 'unknown'}"
        count_ip, allowed_ip = await check_and_increment(
            redis,
            key_ip,
            settings.rate_limit_login_attempts,
            settings.rate_limit_login_window_seconds,
        )
        if not allowed_ip:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    details="rate_limit_exceeded",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts. Try again later.",
            )
    except HTTPException:
        raise
    except Exception:
        pass  # fail open: allow login attempt if Redis/rate limit check fails
    tenant = None
    tenant_for_rate_limit = body.tenant_slug or "global"
    if body.tenant_slug:
        tenant_svc = TenantService(session)
        tenant = await tenant_svc.get_by_slug(body.tenant_slug)
        if not tenant:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    details="tenant_not_found",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise tenant_not_found()
        if not tenant.is_active:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    tenant_id=tenant.id,
                    details="tenant_inactive",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise BadRequestError(detail="Tenant is inactive")
    # Per-account brute-force limit (same tenant+email)
    try:
        redis = get_redis()
        settings = get_settings()
        key_account = f"login:account:{tenant_for_rate_limit}:{body.email.lower()}"
        _, allowed_account = await check_and_increment(
            redis,
            key_account,
            settings.rate_limit_login_attempts,
            settings.rate_limit_login_window_seconds,
        )
        if not allowed_account:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    tenant_id=tenant.id if tenant else None,
                    details="rate_limit_exceeded",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts. Try again later.",
            )
    except HTTPException:
        raise
    except Exception:
        pass
    user_svc = UserService(session)
    if body.tenant_slug:
        await set_request_tenant_id(session, tenant.id)
        user = await user_svc.authenticate(body.email, body.password, tenant.id)
    else:
        users = await user_svc.get_by_email_global(body.email)
        if not users:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    details="invalid_credentials",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise invalid_credentials()
        if len(users) > 1:
            audit_log(
                AuditEvent(
                    action="login_failure",
                    outcome="failure",
                    details="multiple_accounts_for_email",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise BadRequestError(
                detail="Multiple accounts found for this email. Please contact your administrator."
            )
        user_match = users[0]
        await set_request_tenant_id(session, user_match.tenant_id)
        user = await user_svc.authenticate(body.email, body.password, user_match.tenant_id)
    if not user:
        audit_log(
            AuditEvent(
                action="login_failure",
                outcome="failure",
                tenant_id=tenant.id if tenant else None,
                details="invalid_credentials",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise invalid_credentials()
    if not user.is_active:
        audit_log(
            AuditEvent(
                action="login_failure",
                outcome="failure",
                actor_id=user.id,
                tenant_id=user.tenant_id,
                details="inactive_user",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise inactive_user()
    if user.otp_enabled:
        redis = get_redis()
        otp_code = f"{secrets.randbelow(1000000):06d}"
        otp_session_id = str(uuid4())
        otp_key = f"otp:{user.id}:{otp_session_id}"
        attempts_key = f"otp_attempts:{user.id}:{otp_session_id}"
        resend_key = f"otp_resend:{user.id}"
        if await redis.get(resend_key):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Please wait before requesting another OTP.",
            )
        await redis.setex(otp_key, 600, otp_code)
        await redis.setex(attempts_key, 600, 0)
        await redis.setex(resend_key, 30, "1")
        subject = "Your login verification code"
        html = (
            f"<p>Your verification code is: <strong>{otp_code}</strong></p>"
            f"<p>This code expires in 10 minutes.</p>"
        )
        await send_email(to=user.email, subject=subject, html_body=html)
        audit_log(
            AuditEvent(
                action="otp_sent",
                outcome="success",
                actor_id=user.id,
                tenant_id=user.tenant_id,
                ip=ip,
                user_agent=user_agent,
            )
        )
        return OTPRequiredResponse(
            user_id=str(user.id),
            tenant_id=str(user.tenant_id),
            session_id=otp_session_id,
        )
    device_type = device_type_from_user_agent(user_agent)
    session_id = secrets.token_urlsafe(32)
    await user_svc.set_device_session(user.id, user.tenant_id, device_type, session_id)
    session_claims = {"session_id": session_id, "device_type": device_type}
    access = create_access_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    refresh = create_refresh_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    cookie_params = build_cookie_params()
    response.set_cookie(
        key=cookie_params["key"],
        value=access,
        httponly=cookie_params["httponly"],
        secure=cookie_params["secure"],
        samesite=cookie_params["samesite"],
        max_age=cookie_params["max_age"],
        path=cookie_params["path"],
        **({"domain": cookie_params["domain"]} if cookie_params.get("domain") else {}),
    )
    audit_log(
        AuditEvent(
            action="login_success",
            outcome="success",
            actor_id=user.id,
            tenant_id=user.tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    settings = get_settings()
    return TokenPair(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.jwt_access_expire_minutes * 60,
    )


@router.post("/verify-otp", response_model=TokenPair)
async def verify_otp(
    body: VerifyOTPBody,
    request: Request,
    response: Response,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> TokenPair:
    """Verify a 6-digit OTP issued during login and exchange it for a token pair."""
    ip, user_agent = _client_info(request)
    redis = get_redis()
    otp_key = f"otp:{body.user_id}:{body.session_id}"
    attempts_key = f"otp_attempts:{body.user_id}:{body.session_id}"
    stored = await redis.get(otp_key)
    if not stored or stored != body.otp:
        attempts = await redis.incr(attempts_key)
        if attempts > 5:
            await redis.delete(otp_key)
            audit_log(
                AuditEvent(
                    action="otp_locked",
                    outcome="failure",
                    details="max_attempts_exceeded",
                    ip=ip,
                    user_agent=user_agent,
                )
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Too many attempts. OTP expired.",
            )
        await redis.expire(attempts_key, 600)
        audit_log(
            AuditEvent(
                action="otp_failed",
                outcome="failure",
                details="invalid_otp",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP.",
        )
    await redis.delete(otp_key)
    await redis.delete(attempts_key)
    try:
        user_id = UUID(body.user_id)
        tenant_id = UUID(body.tenant_id)
    except (ValueError, TypeError):
        raise invalid_credentials()
    await set_request_tenant_id(session, tenant_id)
    user_svc = UserService(session)
    user = await user_svc.get_by_id(user_id, tenant_id)
    if not user or not user.is_active:
        raise invalid_credentials()
    audit_log(
        AuditEvent(
            action="otp_verified",
            outcome="success",
            actor_id=user.id,
            tenant_id=user.tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    device_type = device_type_from_user_agent(user_agent)
    session_id = secrets.token_urlsafe(32)
    await user_svc.set_device_session(user.id, user.tenant_id, device_type, session_id)
    session_claims = {"session_id": session_id, "device_type": device_type}
    access = create_access_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    refresh = create_refresh_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    cookie_params = build_cookie_params()
    response.set_cookie(
        key=cookie_params["key"],
        value=access,
        httponly=cookie_params["httponly"],
        secure=cookie_params["secure"],
        samesite=cookie_params["samesite"],
        max_age=cookie_params["max_age"],
        path=cookie_params["path"],
        **({"domain": cookie_params["domain"]} if cookie_params.get("domain") else {}),
    )
    audit_log(
        AuditEvent(
            action="login_success",
            outcome="success",
            actor_id=user.id,
            tenant_id=user.tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    settings = get_settings()
    return TokenPair(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.jwt_access_expire_minutes * 60,
    )


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Clear session cookie and revoke this device slot server-side."""
    ip, user_agent = _client_info(request)
    token = get_access_token_from_request(request)
    actor_id = None
    tenant_id = None
    if token:
        payload = decode_token(token)
        if payload and payload.get("type") == "access":
            sub = payload.get("sub")
            tid = payload.get("tenant_id")
            device_type = payload.get("device_type")
            if sub and tid and device_type in ("desktop", "mobile"):
                try:
                    actor_id = UUID(sub)
                    tenant_id = UUID(tid) if isinstance(tid, str) else tid
                    await set_request_tenant_id(session, tenant_id)
                    user_svc = UserService(session)
                    await user_svc.clear_device_session(actor_id, tenant_id, device_type)
                except (ValueError, TypeError):
                    pass
    audit_log(
        AuditEvent(
            action="logout",
            outcome="success",
            actor_id=actor_id,
            tenant_id=tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    cookie_params = build_cookie_params()
    response.delete_cookie(
        key=cookie_params["key"],
        path=cookie_params["path"],
        **({"domain": cookie_params["domain"]} if cookie_params.get("domain") else {}),
    )
    return {"message": "Logged out"}


@router.post("/refresh", response_model=TokenPair)
async def refresh(
    body: RefreshBody,
    request: Request,
    response: Response,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> TokenPair:
    """Issue new access + refresh from refresh token (body or cookie)."""
    ip, user_agent = _client_info(request)
    settings = get_settings()
    token = body.refresh_token
    if not token:
        token = request.cookies.get(settings.cookie_name)
    if not token:
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                details="refresh_token_required",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise BadRequestError(detail="refresh_token required")
    payload = decode_token(token)
    if not payload or payload.get("type") != "refresh":
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                details="invalid_or_expired_token",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise invalid_credentials()
    sub = payload.get("sub")
    tenant_id_raw = payload.get("tenant_id")
    if not sub or not tenant_id_raw:
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                details="invalid_token_payload",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise invalid_credentials()
    try:
        user_id = UUID(sub)
        tenant_id = UUID(tenant_id_raw) if isinstance(tenant_id_raw, str) else tenant_id_raw
    except (ValueError, TypeError):
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                details="invalid_token_payload",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise invalid_credentials()
    await set_request_tenant_id(session, tenant_id)
    user_svc = UserService(session)
    user = await user_svc.get_by_id(user_id, tenant_id)
    if not user or not user.is_active:
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                actor_id=user_id,
                tenant_id=tenant_id,
                details="user_not_found_or_inactive",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise invalid_credentials()
    try:
        validate_access_session(payload, user)
    except UnauthorizedError as exc:
        audit_log(
            AuditEvent(
                action="token_refresh_failure",
                outcome="failure",
                actor_id=user_id,
                tenant_id=tenant_id,
                details="session_invalid_or_revoked",
                ip=ip,
                user_agent=user_agent,
            )
        )
        raise exc
    session_claims = {
        "session_id": payload["session_id"],
        "device_type": payload["device_type"],
    }
    access = create_access_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    new_refresh = create_refresh_token(
        str(user.id), str(user.tenant_id), extra_claims=session_claims
    )
    cookie_params = build_cookie_params()
    response.set_cookie(
        key=cookie_params["key"],
        value=access,
        httponly=cookie_params["httponly"],
        secure=cookie_params["secure"],
        samesite=cookie_params["samesite"],
        max_age=cookie_params["max_age"],
        path=cookie_params["path"],
        **({"domain": cookie_params["domain"]} if cookie_params.get("domain") else {}),
    )
    audit_log(
        AuditEvent(
            action="token_refresh",
            outcome="success",
            actor_id=user.id,
            tenant_id=user.tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    return TokenPair(
        access_token=access,
        refresh_token=new_refresh,
        expires_in=settings.jwt_access_expire_minutes * 60,
    )


@router.get("/me", response_model=UserMe)
async def me(
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> UserMe:
    """Return current authenticated user (tenant_id, tenant/branch names included)."""
    return await _build_user_me(session, current_user)


@router.patch("/me/otp-preference", response_model=MessageResponse)
async def update_otp_preference(
    body: OTPPreferenceBody,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    """Allow the logged-in user to enable or disable their own 2FA OTP requirement."""
    await set_request_tenant_id(session, current_user.tenant_id)
    user_svc = UserService(session)
    await user_svc.update_otp_preference(current_user.id, current_user.tenant_id, body.enabled)
    action = "enabled" if body.enabled else "disabled"
    audit_log(
        AuditEvent(
            action=f"otp_{action}",
            outcome="success",
            actor_id=current_user.id,
            tenant_id=current_user.tenant_id,
        )
    )
    return MessageResponse(message=f"Two-factor authentication {action}")


@router.post("/register", response_model=UserMe)
async def register(
    request: Request,
    body: RegisterBody,
    session: Annotated[AsyncSession, Depends(get_db)],
    _superuser: CurrentSuperuser,
) -> UserMe:
    """Register a new user in a tenant (by tenant_slug). Superuser only."""
    ip, user_agent = _client_info(request)
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_slug(body.tenant_slug)
    if not tenant:
        raise tenant_not_found()
    if not tenant.is_active:
        raise BadRequestError(detail="Tenant is inactive")
    await set_request_tenant_id(session, tenant.id)
    user_svc = UserService(session)
    existing = await user_svc.get_by_email(body.email, tenant.id)
    if existing:
        raise BadRequestError(detail="User with this email already exists in this tenant")
    user = await user_svc.create_user(
        tenant_id=tenant.id,
        email=body.email,
        password=body.password,
        full_name=body.full_name,
    )
    audit_log(
        AuditEvent(
            action="register_success",
            outcome="success",
            actor_id=user.id,
            tenant_id=user.tenant_id,
            ip=ip,
            user_agent=user_agent,
        )
    )
    return await _build_user_me(session, user)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


@router.get("/accept-invite", response_model=AcceptInviteInfoResponse)
async def accept_invite_info(
    session: Annotated[AsyncSession, Depends(get_db)],
    token: str = Query(..., min_length=1),
) -> AcceptInviteInfoResponse:
    """Validate invite token; return email and tenant slug for the form (does not consume token)."""
    repo = InviteTokenRepository(session)
    row = await repo.get_by_token(token)
    if row is None or row.used_at is not None:
        raise BadRequestError(detail="Invalid or expired invitation link")
    if row.expires_at < _utcnow():
        raise BadRequestError(detail="Invalid or expired invitation link")
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_id(row.tenant_id)
    if not tenant or not tenant.is_active:
        raise BadRequestError(detail="Invalid or expired invitation link")
    return AcceptInviteInfoResponse(email=row.email, tenant_slug=tenant.slug)


@router.post("/set-password", response_model=MessageResponse)
async def set_password_invite(
    body: SetPasswordBody,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    """Complete invite: create account with password."""
    if body.password != body.confirm_password:
        raise BadRequestError(detail="Passwords do not match")
    repo = InviteTokenRepository(session)
    row = await repo.get_by_token(body.token)
    if row is None or row.used_at is not None:
        raise BadRequestError(detail="Invalid or expired invitation link")
    if row.expires_at < _utcnow():
        raise BadRequestError(detail="Invalid or expired invitation link")
    await set_request_tenant_id(session, row.tenant_id)
    user_svc = UserService(session)
    existing = await user_svc.get_by_email(row.email, row.tenant_id)
    if existing:
        raise BadRequestError(detail="An account with this email already exists")
    await user_svc.create_user(
        tenant_id=row.tenant_id,
        email=row.email,
        password=body.password,
        full_name=None,
    )
    await repo.mark_used(row.id)
    return MessageResponse(message="Account created. You can now log in.")


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    body: ForgotPasswordBody,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    """Request password reset email (always 200 to avoid user enumeration)."""
    user_svc = UserService(session)
    user = None
    if body.tenant_slug:
        tenant_svc = TenantService(session)
        tenant = await tenant_svc.get_by_slug(body.tenant_slug)
        if not tenant or not tenant.is_active:
            return MessageResponse(
                message="If an account exists for this email, you will receive a reset link shortly.",
            )
        await set_request_tenant_id(session, tenant.id)
        user = await user_svc.get_by_email(body.email, tenant.id)
    else:
        users = await user_svc.get_by_email_global(body.email)
        if len(users) == 1:
            user = users[0]
            await set_request_tenant_id(session, user.tenant_id)
    if not user:
        return MessageResponse(
            message="If an account exists for this email, you will receive a reset link shortly.",
        )
    settings = get_settings()
    raw = secrets.token_urlsafe(32)
    expires_at = _utcnow() + timedelta(hours=1)
    reset_repo = PasswordResetTokenRepository(session)
    await reset_repo.create(user_id=user.id, token=raw, expires_at=expires_at)
    link = f"{settings.frontend_url.rstrip('/')}/reset-password?token={raw}"
    html = (
        f'<p>Reset your password using the link below.</p>'
        f'<p><a href="{link}">Reset your password</a></p>'
    )
    await send_email(to=user.email, subject="Reset your password", html_body=html)
    return MessageResponse(
        message="If an account exists for this email, you will receive a reset link shortly.",
    )


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    body: ResetPasswordBody,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    """Set a new password using a reset token."""
    if body.password != body.confirm_password:
        raise BadRequestError(detail="Passwords do not match")
    reset_repo = PasswordResetTokenRepository(session)
    row = await reset_repo.get_by_token(body.token)
    if row is None or row.used_at is not None:
        raise BadRequestError(detail="Invalid or expired reset link")
    if row.expires_at < _utcnow():
        raise BadRequestError(detail="Invalid or expired reset link")
    user_svc = UserService(session)
    r = await session.execute(select(UserModel).where(UserModel.id == row.user_id))
    umodel = r.scalars().one_or_none()
    if not umodel:
        raise BadRequestError(detail="Invalid or expired reset link")
    await set_request_tenant_id(session, umodel.tenant_id)
    user = await user_svc.get_by_id(row.user_id, umodel.tenant_id)
    if not user:
        raise BadRequestError(detail="Invalid or expired reset link")
    await user_svc.update_password(user.id, user.tenant_id, body.password)
    await reset_repo.mark_used(row.id)
    await reset_repo.invalidate_unused_for_user(user.id)
    return MessageResponse(message="Password updated. You can now log in.")