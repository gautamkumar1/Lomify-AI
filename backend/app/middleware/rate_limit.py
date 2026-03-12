"""Global API rate limit middleware: requests per minute per IP (compliance: access control)."""

import logging

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.core.config import get_settings
from app.core.rate_limit import check_and_increment
from app.infrastructure.cache.redis_client import get_redis

logger = logging.getLogger(__name__)

# Paths that are not rate limited (health, docs, root)
RATE_LIMIT_EXEMPT_PATHS = frozenset({"/", "/health", "/docs", "/redoc", "/openapi.json"})


def _client_ip(request: Request) -> str:
    """Get client IP; prefer X-Forwarded-For when behind a proxy."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host or "unknown"
    return "unknown"


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Global API rate limit per IP (e.g. 100 req/min). Uses Redis with TTL.
    Exempts /, /health, /docs, /redoc, /openapi.json. Fails open if Redis unavailable.
    """

    async def dispatch(self, request: Request, call_next: object) -> Response:
        path = request.url.path.rstrip("/") or "/"
        if path in RATE_LIMIT_EXEMPT_PATHS:
            return await call_next(request)
        settings = get_settings()
        limit = settings.rate_limit_api_requests_per_minute
        if limit <= 0:
            return await call_next(request)
        try:
            redis = get_redis()
            ip = _client_ip(request)
            key = f"ratelimit:ip:{ip}"
            window_seconds = 60
            count, allowed = await check_and_increment(redis, key, limit, window_seconds)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. Try again later."},
                )
        except Exception as e:
            logger.warning("Rate limit middleware failed (failing open): %s", e)
        return await call_next(request)
