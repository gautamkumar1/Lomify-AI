
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Annotated

from app.api.deps import CurrentUser, get_current_user_required
from app.core.config import get_settings
from app.core.dependencies import get_db
from app.core.security import (
    build_cookie_params,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.domain.tenants.service import TenantService
from app.domain.users.service import UserService
from app.infrastructure.database.context import set_request_tenant_id
from app.shared.exceptions import (
    BadRequestError,
    invalid_credentials,
    inactive_user,
    tenant_not_found,
)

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

    class Config:
        from_attributes = True


class RefreshBody(BaseModel):
    refresh_token: str | None = Field(None, description="If not provided, read from cookie")


class RegisterBody(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str | None = None
    tenant_slug: str = Field(..., min_length=1, description="Tenant to register under")


# --- Routes ---


@router.post("/login", response_model=TokenPair)
async def login(
    body: LoginBody,
    response: Response,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> TokenPair:
    """Login with email + password. Requires tenant_slug for multi-tenant. Sets HTTP-only cookie."""
    if not body.tenant_slug:
        raise BadRequestError(detail="tenant_slug is required for login")
    tenant_svc = TenantService(session)
    tenant = await tenant_svc.get_by_slug(body.tenant_slug)
    if not tenant:
        raise tenant_not_found()
    if not tenant.is_active:
        raise BadRequestError(detail="Tenant is inactive")
    await set_request_tenant_id(session, tenant.id)
    user_svc = UserService(session)
    user = await user_svc.authenticate(body.email, body.password, tenant.id)
    if not user:
        raise invalid_credentials()
    if not user.is_active:
        raise inactive_user()
    access = create_access_token(str(user.id), str(user.tenant_id))
    refresh = create_refresh_token(str(user.id), str(user.tenant_id))
    # Set cookie for shared auth (landing → app)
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
    settings = get_settings()
    return TokenPair(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.jwt_access_expire_minutes * 60,
    )


@router.post("/logout")
async def logout(response: Response) -> dict:
    """Clear session cookie (shared auth)."""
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
    settings = get_settings()
    token = body.refresh_token
    if not token:
        token = request.cookies.get(settings.cookie_name)
    if not token:
        raise BadRequestError(detail="refresh_token required")
    payload = decode_token(token)
    if not payload or payload.get("type") != "refresh":
        raise invalid_credentials()
    sub = payload.get("sub")
    tenant_id_raw = payload.get("tenant_id")
    if not sub or not tenant_id_raw:
        raise invalid_credentials()
    try:
        user_id = UUID(sub)
        tenant_id = UUID(tenant_id_raw) if isinstance(tenant_id_raw, str) else tenant_id_raw
    except (ValueError, TypeError):
        raise invalid_credentials()
    await set_request_tenant_id(session, tenant_id)
    user_svc = UserService(session)
    user = await user_svc.get_by_id(user_id, tenant_id)
    if not user or not user.is_active:
        raise invalid_credentials()
    access = create_access_token(str(user.id), str(user.tenant_id))
    new_refresh = create_refresh_token(str(user.id), str(user.tenant_id))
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
    return TokenPair(
        access_token=access,
        refresh_token=new_refresh,
        expires_in=settings.jwt_access_expire_minutes * 60,
    )


@router.get("/me", response_model=UserMe)
async def me(current_user: CurrentUser) -> UserMe:
    """Return current authenticated user (tenant_id included)."""
    return UserMe(
        id=str(current_user.id),
        tenant_id=str(current_user.tenant_id),
        email=current_user.email,
        full_name=current_user.full_name,
        is_active=current_user.is_active,
        is_superuser=current_user.is_superuser,
    )


@router.post("/register", response_model=UserMe)
async def register(
    body: RegisterBody,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> UserMe:
    """Register a new user in a tenant (by tenant_slug)."""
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
    return UserMe(
        id=str(user.id),
        tenant_id=str(user.tenant_id),
        email=user.email,
        full_name=user.full_name,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
    )