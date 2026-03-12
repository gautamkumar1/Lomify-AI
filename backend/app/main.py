from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging_config import configure_structlog_for_api
from app.core.sentry_config import init_sentry
from app.core.otel_config import instrument_fastapi_app
from app.lifespan import lifespan
from app.middleware.request_id import RequestIDMiddleware
from app.middleware.rate_limit import RateLimitMiddleware

# Error monitoring: init Sentry when SENTRY_DSN is set (unhandled exceptions + 5xx)
init_sentry()

# Structured logging: JSON logs with request_id/context for tracing
configure_structlog_for_api()

app = FastAPI(
    title="Lomex AI Operator",
    description="Multi-tenant, EU-compliant, agent-ready AI platform",
    version="0.1.0",
    lifespan=lifespan,
)

_origins = [o.strip() for o in get_settings().cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Request ID: X-Request-ID header + structlog context so logs are traceable per request
app.add_middleware(RequestIDMiddleware)
# Global API rate limit per IP (e.g. 100 req/min); exempts /health, /docs, etc.
app.add_middleware(RateLimitMiddleware)

app.include_router(api_router, prefix="/api")

# OpenTelemetry: per-request trace when OTEL_ENABLED=true
instrument_fastapi_app(app)


@app.get("/")
async def root() -> dict:
    return {
        "message": "Lomex AI Operator API",
        "docs": "/docs",
        "health": "/health",
        "api": "/api/v1",
    }


@app.get("/health")
@app.post("/health")
async def health() -> dict:
    from app.infrastructure.cache.redis_client import redis_health_check
    redis_ok = await redis_health_check()
    return {"status": "ok", "redis": "ok" if redis_ok else "unavailable"}
