import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
from jose import JWTError, jwt

from app.core.config import get_settings


def _password_digest(plain: str) -> bytes:
    """SHA-256 digest of password; avoids bcrypt 72-byte limit and keeps logic simple."""
    return hashlib.sha256(plain.encode("utf-8")).digest()


def hash_password(plain: str) -> str:
    digest = _password_digest(plain)
    return bcrypt.hashpw(digest, bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    digest = _password_digest(plain)
    return bcrypt.checkpw(digest, hashed.encode("utf-8"))


def create_access_token(
    subject: str,
    tenant_id: str,
    *,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """Create a short-lived access token (JWT)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.jwt_access_expire_minutes)
    payload = {
        "sub": subject,
        "tenant_id": tenant_id,
        "exp": expire,
        "iat": now,
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "type": "access",
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(
        payload,
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )


def create_refresh_token(
    subject: str,
    tenant_id: str,
    *,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """Create a long-lived refresh token (JWT)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.jwt_refresh_expire_days)
    payload = {
        "sub": subject,
        "tenant_id": tenant_id,
        "exp": expire,
        "iat": now,
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "type": "refresh",
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(
        payload,
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )


def decode_token(token: str) -> dict[str, Any] | None:
    """Decode and validate JWT; returns payload or None."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
            audience=settings.jwt_audience,
            issuer=settings.jwt_issuer,
        )
        return payload
    except JWTError:
        return None


def build_cookie_params() -> dict[str, Any]:
    """Cookie params for setting the session cookie (shared auth landing → app)."""
    settings = get_settings()
    return {
        "key": settings.cookie_name,
        "httponly": settings.cookie_httponly,
        "secure": settings.cookie_secure,
        "samesite": settings.cookie_same_site,
        "max_age": settings.cookie_max_age_seconds,
        "path": "/",
        **({"domain": settings.cookie_domain} if settings.cookie_domain else {}),
    }
