from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.branch_model import BranchModel
from app.infrastructure.repositories.branch_repo import BranchRepository


class BranchService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = BranchRepository(session)

    async def get_all(self) -> list[BranchModel]:
        return await self._repo.get_all()

    async def get_all_including_inactive(self) -> list[BranchModel]:
        return await self._repo.get_all_including_inactive()

    async def get_by_id(self, branch_id: UUID) -> BranchModel | None:
        return await self._repo.get_by_id(branch_id)

    async def create(
        self,
        name: str,
        description: str | None,
        system_prompt: str | None = None,
    ) -> BranchModel:
        return await self._repo.create(
            name=name,
            description=description,
            system_prompt=system_prompt,
        )

    async def get_by_name(self, name: str) -> BranchModel | None:
        return await self._repo.get_by_name(name)

    async def update(
        self,
        branch_id: UUID,
        name: str | None = None,
        description: str | None = None,
        is_active: bool | None = None,
        system_prompt: str | None = None,
    ) -> BranchModel | None:
        return await self._repo.update(
            branch_id=branch_id,
            name=name,
            description=description,
            is_active=is_active,
            system_prompt=system_prompt,
        )
