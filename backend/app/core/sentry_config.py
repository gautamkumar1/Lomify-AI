"""Sentry initialization for error monitoring and performance (compliance-ready)."""

import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration

from app.core.config import get_settings


def init_sentry() -> None:
    """
    Initialize Sentry when SENTRY_DSN is set. Captures unhandled exceptions and 5xx.
    No-op when DSN is empty (e.g. local dev).
    """
    settings = get_settings()
    if not settings.sentry_dsn or not settings.sentry_dsn.strip():
        return
    sentry_sdk.init(
        dsn=settings.sentry_dsn.strip(),
        environment=settings.sentry_environment,
        traces_sample_rate=settings.sentry_traces_sample_rate,
        integrations=[FastApiIntegration()],
        send_default_pii=False,
    )


def set_sentry_user_context(*, user_id: str, email: str, tenant_id: str) -> None:
    """Attach user and tenant context to the active Sentry scope for this request."""
    sentry_sdk.set_user({"id": user_id, "email": email})
    sentry_sdk.set_tag("tenant_id", tenant_id)
