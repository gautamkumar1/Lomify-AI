import asyncio
import logging
from uuid import UUID

from app.domain.audit.entities import AuditEvent
from app.infrastructure.database.session import async_session_maker
from app.infrastructure.repositories.audit_repo import AuditRepository

logger = logging.getLogger(__name__)


async def _write_audit_event(event: AuditEvent) -> None:
    """Open a dedicated session, write one audit row, commit. Swallow and log errors."""
    try:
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
    except Exception as e:
        logger.warning(
            "Audit log write failed",
            extra={"action": event.action, "outcome": event.outcome, "error": str(e)},
            exc_info=True,
        )


def log(event: AuditEvent) -> None:
    """Schedule an audit log write in the background. Does not block the request."""
    asyncio.create_task(_write_audit_event(event))
