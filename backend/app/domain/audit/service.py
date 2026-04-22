import asyncio
import logging

from app.domain.audit.entities import AuditEvent
from app.infrastructure.database.session import async_session_maker
from app.infrastructure.repositories.audit_repo import AuditRepository

logger = logging.getLogger(__name__)


async def _write_audit_event(event: AuditEvent) -> None:
    """Open a dedicated session, write one audit row, commit."""
    async with async_session_maker() as session:
        repo = AuditRepository(session)
        await repo.append(
            actor_id=event.actor_id,
            tenant_id=event.tenant_id,
            action=event.action,
            resource_type=event.resource_type,
            resource_id=event.resource_id,
            outcome=event.outcome,
            ip=event.ip,
            user_agent=event.user_agent,
            details=event.details,
        )
        await session.commit()


def _audit_event_to_log_context(event: AuditEvent) -> dict[str, str | None]:
    return {
        "action": event.action,
        "outcome": event.outcome,
        "actor_id": str(event.actor_id) if event.actor_id else None,
        "tenant_id": str(event.tenant_id) if event.tenant_id else None,
        "resource_type": event.resource_type,
        "resource_id": event.resource_id,
        "ip": event.ip,
    }


def _on_audit_task_done(task: asyncio.Task[None], event: AuditEvent) -> None:
    """Fallback logger path when async task fails (e.g. shutdown race)."""
    try:
        exc = task.exception()
    except asyncio.CancelledError as exc:  # pragma: no cover - shutdown path
        logger.warning(
            "Audit log task cancelled; fallback logger captured event",
            extra=_audit_event_to_log_context(event),
            exc_info=exc,
        )
        return

    if exc is not None:
        logger.warning(
            "Audit log async write failed; fallback logger captured event",
            extra=_audit_event_to_log_context(event),
            exc_info=exc,
        )


def log(event: AuditEvent) -> None:
    """Schedule an audit log write in the background. Does not block the request."""
    try:
        task = asyncio.create_task(_write_audit_event(event))
    except RuntimeError as exc:
        # No running loop available (e.g. shutdown edge-case): fallback to logger.
        logger.warning(
            "Audit log task scheduling failed; fallback logger captured event",
            extra=_audit_event_to_log_context(event),
            exc_info=exc,
        )
        return
    task.add_done_callback(lambda done_task: _on_audit_task_done(done_task, event))
