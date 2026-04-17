from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password, verify_password
from app.domain.users.entities import User
from app.infrastructure.repositories.user_repo import UserRepository


class UserService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = UserRepository(session)

    async def get_by_id(self, user_id: UUID, tenant_id: UUID) -> User | None:
        model = await self._repo.get_by_id(user_id, tenant_id)
        return User.from_model(model) if model else None

    async def get_by_email(self, email: str, tenant_id: UUID) -> User | None:
        model = await self._repo.get_by_email(email, tenant_id)
        return User.from_model(model) if model else None

    async def get_by_email_global(self, email: str) -> list[User]:
        models = await self._repo.get_by_email_global(email)
        return [User.from_model(m) for m in models]

    async def get_all_for_tenant(self, tenant_id: UUID) -> list[User]:
        models = await self._repo.get_all_for_tenant(tenant_id)
        return [User.from_model(m) for m in models]

    async def authenticate(self, email: str, password: str, tenant_id: UUID) -> User | None:
        model = await self._repo.get_by_email(email, tenant_id)
        if not model or not model.is_active:
            return None
        if not verify_password(password, model.hashed_password):
            return None
        return User.from_model(model)

    async def create_user(
        self,
        tenant_id: UUID,
        email: str,
        password: str,
        full_name: str | None = None,
    ) -> User:
        hashed = hash_password(password)
        model = await self._repo.create(
            tenant_id=tenant_id,
            email=email,
            hashed_password=hashed,
            full_name=full_name,
        )
        return User.from_model(model)

    async def count_active_for_tenant(self, tenant_id: UUID) -> int:
        return await self._repo.count_active_for_tenant(tenant_id)

    async def update_password(self, user_id: UUID, tenant_id: UUID, password: str) -> None:
        hashed = hash_password(password)
        await self._repo.update_hashed_password(user_id, tenant_id, hashed)
        await self._repo.clear_all_sessions(user_id, tenant_id)

    async def set_device_session(
        self, user_id: UUID, tenant_id: UUID, device_type: str, session_id: str
    ) -> None:
        await self._repo.set_device_session(user_id, tenant_id, device_type, session_id)

    async def clear_device_session(self, user_id: UUID, tenant_id: UUID, device_type: str) -> None:
        await self._repo.clear_device_session(user_id, tenant_id, device_type)

    async def set_active(self, user_id: UUID, tenant_id: UUID, is_active: bool) -> None:
        await self._repo.set_active(user_id=user_id, tenant_id=tenant_id, is_active=is_active)

    async def update_otp_preference(self, user_id: UUID, tenant_id: UUID, enabled: bool) -> None:
        await self._repo.set_otp_enabled(user_id, tenant_id, enabled)
