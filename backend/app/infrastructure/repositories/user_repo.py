from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.user_model import UserModel


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, user_id: UUID, tenant_id: UUID) -> UserModel | None:
        result = await self._session.execute(
            select(UserModel).where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
        )
        return result.scalars().one_or_none()

    async def get_by_email(self, email: str, tenant_id: UUID) -> UserModel | None:
        result = await self._session.execute(
            select(UserModel).where(
                UserModel.email == email,
                UserModel.tenant_id == tenant_id,
            )
        )
        return result.scalars().one_or_none()

    async def create(
        self,
        tenant_id: UUID,
        email: str,
        hashed_password: str,
        full_name: str | None = None,
    ) -> UserModel:
        user = UserModel(
            tenant_id=tenant_id,
            email=email,
            hashed_password=hashed_password,
            full_name=full_name,
        )
        self._session.add(user)
        await self._session.flush()
        await self._session.refresh(user)
        return user
