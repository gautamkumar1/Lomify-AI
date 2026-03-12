from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.audit_log_model import AuditLogModel


class AuditRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def append(
        self,
        *,
        actor_id: UUID | None = None,
        tenant_id: UUID | None = None,
        action: str,
        resource_type: str | None = None,
        resource_id: str | None = None,
        outcome: str,
        ip: str | None = None,
        user_agent: str | None = None,
        details: str | None = None,
    ) -> None:
        row = AuditLogModel(
            actor_id=actor_id,
            tenant_id=tenant_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            outcome=outcome,
            ip=ip,
            user_agent=user_agent,
            details=details,
        )
        self._session.add(row)
        await self._session.flush()

    async def list_logs(
        self,
        *,
        tenant_id: UUID | None = None,
        actor_id: UUID | None = None,
        action: str | None = None,
        from_ts: datetime | None = None,
        to_ts: datetime | None = None,
        limit: int = 100,
        offset: int = 0,
    ) -> list[AuditLogModel]:
        """List audit logs with optional filters. For admin/audit-reader only. Ordered by timestamp desc."""
        q = select(AuditLogModel).order_by(AuditLogModel.timestamp.desc())
        if tenant_id is not None:
            q = q.where(AuditLogModel.tenant_id == tenant_id)
        if actor_id is not None:
            q = q.where(AuditLogModel.actor_id == actor_id)
        if action is not None:
            q = q.where(AuditLogModel.action == action)
        if from_ts is not None:
            q = q.where(AuditLogModel.timestamp >= from_ts)
        if to_ts is not None:
            q = q.where(AuditLogModel.timestamp <= to_ts)
        q = q.limit(limit).offset(offset)
        result = await self._session.execute(q)
        return list(result.scalars().all())
