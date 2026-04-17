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

    async def set_device_session(
        self,
        user_id: UUID,
        tenant_id: UUID,
        device_type: str,
        session_id: str,
    ) -> None:
        if device_type == "desktop":
            values: dict = {"current_desktop_session_id": session_id}
        elif device_type == "mobile":
            values = {"current_mobile_session_id": session_id}
        else:
            raise ValueError("device_type must be desktop or mobile")
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(**values)
        )

    async def clear_device_session(self, user_id: UUID, tenant_id: UUID, device_type: str) -> None:
        if device_type == "desktop":
            values = {"current_desktop_session_id": None}
        elif device_type == "mobile":
            values = {"current_mobile_session_id": None}
        else:
            raise ValueError("device_type must be desktop or mobile")
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(**values)
        )

    async def set_otp_enabled(self, user_id: UUID, tenant_id: UUID, enabled: bool) -> None:
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(otp_enabled=enabled)
        )

    async def clear_all_sessions(self, user_id: UUID, tenant_id: UUID) -> None:
        await self._session.execute(
            update(UserModel)
            .where(
                UserModel.id == user_id,
                UserModel.tenant_id == tenant_id,
            )
            .values(
                current_desktop_session_id=None,
                current_mobile_session_id=None,
            )
        )
