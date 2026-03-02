from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.tenants.entities import Tenant
from app.infrastructure.repositories.tenant_repo import TenantRepository


class TenantService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = TenantRepository(session)

    async def get_by_id(self, tenant_id: UUID) -> Tenant | None:
        model = await self._repo.get_by_id(tenant_id)
        return Tenant.from_model(model) if model else None

    async def get_by_slug(self, slug: str) -> Tenant | None:
        model = await self._repo.get_by_slug(slug)
        return Tenant.from_model(model) if model else None
