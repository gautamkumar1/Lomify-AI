from uuid import UUID

from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_model import DocumentModel
from app.infrastructure.database.models.tenant_model import TenantModel


class TenantRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_all(self) -> list[TenantModel]:
        result = await self._session.execute(
            select(TenantModel).order_by(TenantModel.name.asc())
        )
        return list(result.scalars().all())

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

    async def create(
        self,
        name: str,
        slug: str,
        branch_id: UUID | None,
        seat_limit: int,
    ) -> TenantModel:
        tenant = TenantModel(
            name=name,
            slug=slug,
            branch_id=branch_id,
            seat_limit=seat_limit,
        )
        self._session.add(tenant)
        await self._session.flush()
        await self._session.refresh(tenant)
        return tenant

    async def update(
        self,
        tenant_id: UUID,
        name: str | None = None,
        slug: str | None = None,
        branch_id: UUID | None = None,
        seat_limit: int | None = None,
        is_active: bool | None = None,
    ) -> TenantModel | None:
        values: dict[str, object] = {}
        if name is not None:
            values["name"] = name
        if slug is not None:
            values["slug"] = slug
        if branch_id is not None:
            values["branch_id"] = branch_id
        if seat_limit is not None:
            values["seat_limit"] = seat_limit
        if is_active is not None:
            values["is_active"] = is_active

        if not values:
            return await self.get_by_id(tenant_id)

        values["updated_at"] = datetime.now(timezone.utc)
        result = await self._session.execute(
            update(TenantModel)
            .where(TenantModel.id == tenant_id)
            .values(**values)
            .returning(TenantModel.id)
        )
        updated_id = result.scalar_one_or_none()
        if not updated_id:
            return None

        updated_model = await self.get_by_id(updated_id)
        if not updated_model:
            return None
        await self._session.refresh(updated_model)
        return updated_model

    async def list_documents_for_tenant(self, tenant_id: UUID) -> list[DocumentModel]:
        """All documents with this ``tenant_id`` (RLS requires tenant context)."""
        await set_request_tenant_id(self._session, tenant_id)
        result = await self._session.execute(
            select(DocumentModel).where(DocumentModel.tenant_id == tenant_id)
        )
        return list(result.scalars().all())

    async def delete_tenant(self, tenant_id: UUID) -> bool:
        """Remove the tenant row; DB cascades remove related users, documents, etc."""
        tenant = await self.get_by_id(tenant_id)
        if not tenant:
            return False
        await self._session.delete(tenant)
        await self._session.flush()
        return True
