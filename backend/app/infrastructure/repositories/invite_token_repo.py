from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.invite_token_model import InviteTokenModel


class InviteTokenRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(
        self,
        *,
        tenant_id: UUID,
        email: str,
        token: str,
        expires_at: datetime,
    ) -> InviteTokenModel:
        row = InviteTokenModel(
            id=uuid4(),
            tenant_id=tenant_id,
            email=email.lower().strip(),
            token=token,
            expires_at=expires_at,
        )
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return row

    async def get_by_token(self, token: str) -> InviteTokenModel | None:
        result = await self._session.execute(
            select(InviteTokenModel).where(InviteTokenModel.token == token)
        )
        return result.scalars().one_or_none()

    async def mark_used(self, invite_id: UUID) -> None:
        now = datetime.now(timezone.utc)
        await self._session.execute(
            update(InviteTokenModel)
            .where(InviteTokenModel.id == invite_id)
            .values(used_at=now)
        )
