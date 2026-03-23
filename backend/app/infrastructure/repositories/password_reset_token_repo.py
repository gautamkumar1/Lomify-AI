from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.password_reset_token_model import PasswordResetTokenModel


class PasswordResetTokenRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(
        self,
        *,
        user_id: UUID,
        token: str,
        expires_at: datetime,
    ) -> PasswordResetTokenModel:
        row = PasswordResetTokenModel(
            id=uuid4(),
            user_id=user_id,
            token=token,
            expires_at=expires_at,
        )
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return row

    async def get_by_token(self, token: str) -> PasswordResetTokenModel | None:
        result = await self._session.execute(
            select(PasswordResetTokenModel).where(PasswordResetTokenModel.token == token)
        )
        return result.scalars().one_or_none()

    async def mark_used(self, row_id: UUID) -> None:
        now = datetime.now(timezone.utc)
        await self._session.execute(
            update(PasswordResetTokenModel)
            .where(PasswordResetTokenModel.id == row_id)
            .values(used_at=now)
        )

    async def invalidate_unused_for_user(self, user_id: UUID) -> None:
        """Mark all unused tokens for this user as used so they cannot be reused."""
        now = datetime.now(timezone.utc)
        await self._session.execute(
            update(PasswordResetTokenModel)
            .where(
                PasswordResetTokenModel.user_id == user_id,
                PasswordResetTokenModel.used_at.is_(None),
            )
            .values(used_at=now)
        )
