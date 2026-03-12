"""Celery task to delete audit logs older than retention period (compliance policy)."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone, timedelta

from sqlalchemy import delete

from app.core.config import get_settings
from app.infrastructure.database.models.audit_log_model import AuditLogModel
from app.infrastructure.database.session import async_session_maker

from workers.celery_app import app

logger = logging.getLogger(__name__)


async def _delete_old_audit_logs() -> int:
    """Delete audit_logs where timestamp < (now - retention_days). Returns count deleted."""
    settings = get_settings()
    retention_days = settings.audit_retention_days
    if retention_days <= 0:
        return 0
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    async with async_session_maker() as session:
        stmt = delete(AuditLogModel).where(AuditLogModel.timestamp < cutoff)
        result = await session.execute(stmt)
        await session.commit()
        return result.rowcount or 0


@app.task
def run_audit_retention_task() -> dict:
    """
    Delete audit log rows older than AUDIT_RETENTION_DAYS.
    Schedule via cron (e.g. daily). See AUDIT.md for policy.
    """
    try:
        deleted = asyncio.run(_delete_old_audit_logs())
        logger.info(
            "Audit retention task completed",
            extra={"deleted": deleted, "retention_days": get_settings().audit_retention_days},
        )
        return {"deleted": deleted}
    except Exception as e:
        logger.exception("Audit retention task failed")
        raise
