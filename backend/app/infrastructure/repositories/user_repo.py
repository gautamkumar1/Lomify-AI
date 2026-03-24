from uuid import UUID

from sqlalchemy import func, select, update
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

    async def get_by_email_global(self, email: str) -> list[UserModel]:
        result = await self._session.execute(
            select(UserModel).where(
                UserModel.email == email,
                UserModel.is_active.is_(True),
            )
        )
        return list(result.scalars().all())

    async def get_all_for_tenant(self, tenant_id: UUID) -> list[UserModel]:
        result = await self._session.execute(
            select(UserModel)
            .where(UserModel.tenant_id == tenant_id)
            .order_by(UserModel.created_at.asc())
        )
        return list(result.scalars().all())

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

    async def count_active_for_tenant(self, tenant_id: UUID) -> int:
        q = (
            select(func.count())
            .select_from(UserModel)
            .where(
                UserModel.tenant_id == tenant_id,
                UserModel.is_active.is_(True),
            )
        )
        result = await self._session.execute(q)
        return int(result.scalar_one() or 0)

    async def update_hashed_password(self, user_id: UUID, tenant_id: UUID, hashed_password: str) -> None:
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(hashed_password=hashed_password)
        )

    async def set_active(self, user_id: UUID, tenant_id: UUID, is_active: bool) -> None:
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(is_active=is_active)
        )
