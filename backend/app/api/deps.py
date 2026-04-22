from typing import Annotated
from uuid import UUID

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db
from app.core.config import get_settings
from app.core.sentry_config import set_sentry_user_context
from app.core.security import decode_token
from app.core.session_tokens import validate_access_session
from app.domain.tenants.entities import Tenant
from app.domain.tenants.service import TenantService
from app.domain.users.entities import User
from app.domain.users.service import UserService
from app.infrastructure.database.context import set_request_tenant_id
from app.shared.exceptions import UnauthorizedError



def get_access_token_from_request(request: Request) -> str | None:
    """Extract JWT from Authorization header or from cookie (shared auth landing → app)."""
    settings = get_settings()
    # 1. Bearer token (API clients)
    auth = request.headers.get("Authorization")
    if auth and auth.startswith("Bearer "):
        return auth[7:].strip()
    # 2. Cookie (browser / landing page → app)
    return request.cookies.get(settings.cookie_name)


async def get_current_user_required(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Require authenticated user; use on protected routes. Enforces tenant_id via user."""
    token = get_access_token_from_request(request)
    if not token:
        raise UnauthorizedError(detail="Not authenticated")
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        raise UnauthorizedError(detail="Invalid or expired token")
    sub = payload.get("sub")
    tenant_id_raw = payload.get("tenant_id")
    if not sub or not tenant_id_raw:
        raise UnauthorizedError(detail="Invalid token payload")
    try:
        user_id = UUID(sub)
        tenant_id = UUID(tenant_id_raw) if isinstance(tenant_id_raw, str) else tenant_id_raw
    except (ValueError, TypeError):
        raise UnauthorizedError(detail="Invalid token payload")
    await set_request_tenant_id(session, tenant_id)
    user_service = UserService(session)
    user = await user_service.get_by_id(user_id, tenant_id)
    if not user:
        raise UnauthorizedError(detail="User not found")
    if not user.is_active:
        raise UnauthorizedError(detail="User account is disabled")
    validate_access_session(payload, user)
    set_sentry_user_context(user_id=str(user.id), email=user.email, tenant_id=str(user.tenant_id))
    return user


async def get_current_user_optional(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> User | None:
    """Optional auth: returns user if valid token present, else None."""
    token = get_access_token_from_request(request)
    if not token:
        return None
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        return None
    sub = payload.get("sub")
    tenant_id_raw = payload.get("tenant_id")
    if not sub or not tenant_id_raw:
        return None
    try:
        user_id = UUID(sub)
        tenant_id = UUID(tenant_id_raw) if isinstance(tenant_id_raw, str) else tenant_id_raw
    except (ValueError, TypeError):
        return None
    await set_request_tenant_id(session, tenant_id)
    user_service = UserService(session)
    user = await user_service.get_by_id(user_id, tenant_id)
    if not user or not user.is_active:
        return None
    try:
        validate_access_session(payload, user)
    except UnauthorizedError:
        return None
    set_sentry_user_context(user_id=str(user.id), email=user.email, tenant_id=str(user.tenant_id))
    return user


async def get_tenant_for_user(
    current_user: Annotated[User, Depends(get_current_user_required)],
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Tenant:
    """Resolve tenant for the current user (tenant_id enforcement)."""
    tenant_service = TenantService(session)
    tenant = await tenant_service.get_by_id(current_user.tenant_id)
    if not tenant or not tenant.is_active:
        raise UnauthorizedError(detail="Tenant not found or inactive")
    return tenant


async def get_current_superuser(
    current_user: Annotated[User, Depends(get_current_user_required)],
) -> User:
    """Require authenticated user with is_superuser=True (e.g. for admin/audit APIs)."""
    if not current_user.is_superuser:
        raise UnauthorizedError(detail="Superuser access required")
    return current_user


# Type aliases for route injection
CurrentUser = Annotated[User, Depends(get_current_user_required)]
CurrentUserOptional = Annotated[User | None, Depends(get_current_user_optional)]
CurrentTenant = Annotated[Tenant, Depends(get_tenant_for_user)]
CurrentSuperuser = Annotated[User, Depends(get_current_superuser)]
