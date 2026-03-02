from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.tenant_model import TenantModel


class TenantRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, tenant_id: UUID) -> TenantModel | None:
        result = await self._session.execute(
            select(TenantModel).where(TenantModel.id == tenant_id)
        )
        return result.scalars().one_or_none()

    async def get_by_slug(self, slug: str) -> TenantModel | None:
        result = await self._session.execute(
            select(TenantModel).where(TenantModel.slug == slug)
        )
        return result.scalars().one_or_none()

    async def create(self, name: str, slug: str) -> TenantModel:
        tenant = TenantModel(name=name, slug=slug)
        self._session.add(tenant)
        await self._session.flush()
        await self._session.refresh(tenant)
        return tenant
