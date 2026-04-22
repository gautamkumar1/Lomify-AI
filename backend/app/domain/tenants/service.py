from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.tenants.entities import Tenant
from app.infrastructure.repositories.tenant_repo import TenantRepository
from app.orchestration.document_external_cleanup import (
    ExternalCleanupFailureRecord,
    cleanup_document_external_storage,
)


@dataclass
class TenantHardDeleteResult:
    """Outcome of ``TenantService.delete_tenant`` (DB row removed last; external cleanup is best-effort)."""

    tenant_id: UUID
    tenant_existed: bool
    tenant_deleted: bool
    documents_processed: int
    external_failures: list[ExternalCleanupFailureRecord] = field(default_factory=list)


class TenantService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = TenantRepository(session)

    async def get_all(self) -> list[Tenant]:
        models = await self._repo.get_all()
        return [Tenant.from_model(m) for m in models]

    async def get_by_id(self, tenant_id: UUID) -> Tenant | None:
        model = await self._repo.get_by_id(tenant_id)
        return Tenant.from_model(model) if model else None

    async def get_by_slug(self, slug: str) -> Tenant | None:
        model = await self._repo.get_by_slug(slug)
        return Tenant.from_model(model) if model else None

    async def create(
        self,
        name: str,
        slug: str,
        branch_id: UUID | None,
        seat_limit: int,
    ) -> Tenant:
        model = await self._repo.create(
            name=name,
            slug=slug,
            branch_id=branch_id,
            seat_limit=seat_limit,
        )
        return Tenant.from_model(model)

    async def update(self, tenant_id: UUID, **kwargs: object) -> Tenant | None:
        model = await self._repo.update(tenant_id=tenant_id, **kwargs)
        return Tenant.from_model(model) if model else None

    async def delete_tenant(self, tenant_id: UUID) -> TenantHardDeleteResult:
        """Hard-delete a tenant: list tenant documents, best-effort blob/search cleanup, then DB row."""
        tenant_model = await self._repo.get_by_id(tenant_id)
        if not tenant_model:
            return TenantHardDeleteResult(
                tenant_id=tenant_id,
                tenant_existed=False,
                tenant_deleted=False,
                documents_processed=0,
                external_failures=[],
            )

        documents = await self._repo.list_documents_for_tenant(tenant_id)
        external_failures: list[ExternalCleanupFailureRecord] = []
        for doc in documents:
            external_failures.extend(
                cleanup_document_external_storage(
                    document_id=doc.id,
                    blob_path=doc.blob_path,
                )
            )

        deleted = await self._repo.delete_tenant(tenant_id)
        return TenantHardDeleteResult(
            tenant_id=tenant_id,
            tenant_existed=True,
            tenant_deleted=deleted,
            documents_processed=len(documents),
            external_failures=external_failures,
        )
