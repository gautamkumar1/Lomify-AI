"""Structured logging for the API: JSON output with request_id and contextvars for tracing."""

import logging

import structlog


def configure_structlog_for_api() -> None:
    """
    Configure structlog so that API logs are JSON and include context (e.g. request_id).
    Call once at app startup. Use structlog.get_logger(__name__) or bind context
    via structlog.contextvars.bind_contextvars(request_id=..., tenant_id=..., user_id=...).
    """
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(logging.INFO),
        context_class=dict,
        logger_factory=structlog.PrintLoggerFactory(),
    )
