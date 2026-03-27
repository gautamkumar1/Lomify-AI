"""Celery application with Redis broker, structured logging, and tenant context propagation."""
from __future__ import annotations

import logging
from typing import Any

import structlog
from celery import Celery
from celery.signals import after_setup_logger, task_prerun, task_postrun

from app.core.config import get_settings

settings = get_settings()

app = Celery(
    "lomex_workers",
    broker=settings.celery_broker_url,
    backend=settings.celery_broker_url,
    include=[
        "workers.tasks.embedding_task",
        "workers.tasks.transcription_task",
        "workers.tasks.summarization_task",
        "workers.tasks.audit_retention_task",
    ],
)

app.conf.update(
    broker_connection_retry_on_startup=True,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_track_started=True,
    task_time_limit=600,
    task_soft_time_limit=540,
)
app.conf.broker_transport_options = {
    "visibility_timeout": 3600,
    "socket_timeout": 30,
    "socket_connect_timeout": 30,
    "retry_on_timeout": True,
    "ssl_cert_reqs": None,
}

# Audit retention: run daily. To use Beat, run: celery -A workers.celery_app worker -l info -B
# (same process) or a separate: celery -A workers.celery_app beat -l info
app.conf.beat_schedule = {
    "audit-retention-daily": {
        "task": "workers.tasks.audit_retention_task.run_audit_retention_task",
        "schedule": 86400.0,  # every 24 hours (seconds)
        "options": {"queue": "celery"},
    },
}

# Structured logging: ensure structlog is configured for worker context
def _configure_worker_logging(*args: Any, **kwargs: Any) -> None:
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


@after_setup_logger.connect
def _setup_worker_logger(*args: Any, **kwargs: Any) -> None:
    _configure_worker_logging()


@task_prerun.connect
def _task_prerun(task_id: str, task: Any, args: tuple, kwargs: dict, **extra_kwargs: Any) -> None:
    """Propagate tenant_id from task kwargs into structlog context for structured logging."""
    tenant_id = kwargs.get("tenant_id")
    if tenant_id is not None:
        structlog.contextvars.bind_contextvars(
            task_id=task_id,
            task_name=task.name,
            tenant_id=str(tenant_id),
        )
    else:
        structlog.contextvars.bind_contextvars(
            task_id=task_id,
            task_name=task.name,
        )


@task_postrun.connect
def _task_postrun(task_id: str, task: Any, args: tuple, kwargs: dict, retval: Any, state: str, **extra_kwargs: Any) -> None:
    """Clear context vars after task runs."""
    structlog.contextvars.clear_contextvars()
