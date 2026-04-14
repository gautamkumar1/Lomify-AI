from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.branch_model import BranchModel


class BranchRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_all(self) -> list[BranchModel]:
        result = await self._session.execute(
            select(BranchModel).where(BranchModel.is_active.is_(True)).order_by(BranchModel.name.asc())
        )
        return list(result.scalars().all())

    async def get_all_including_inactive(self) -> list[BranchModel]:
        result = await self._session.execute(
            select(BranchModel).order_by(BranchModel.name.asc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, branch_id: UUID) -> BranchModel | None:
        result = await self._session.execute(
            select(BranchModel).where(BranchModel.id == branch_id)
        )
        return result.scalars().one_or_none()

    async def create(
        self,
        name: str,
        description: str | None,
        system_prompt: str | None = None,
    ) -> BranchModel:
        branch = BranchModel(
            name=name,
            description=description,
            system_prompt=system_prompt,
        )
        self._session.add(branch)
        await self._session.flush()
        await self._session.refresh(branch)
        return branch

    async def get_by_name(self, name: str) -> BranchModel | None:
        result = await self._session.execute(
            select(BranchModel).where(BranchModel.name == name)
        )
        return result.scalars().one_or_none()

    async def update(
        self,
        branch_id: UUID,
        name: str | None = None,
        description: str | None = None,
        is_active: bool | None = None,
        system_prompt: str | None = None,
    ) -> BranchModel | None:
        values: dict[str, object] = {}
        if name is not None:
            values["name"] = name
        if description is not None:
            values["description"] = description
        if system_prompt is not None:
            values["system_prompt"] = system_prompt
        if is_active is not None:
            values["is_active"] = is_active
        values["updated_at"] = datetime.now(timezone.utc)

        result = await self._session.execute(
            update(BranchModel)
            .where(BranchModel.id == branch_id)
            .values(**values)
            .returning(BranchModel.id)
        )
        updated_id = result.scalar_one_or_none()
        if not updated_id:
            return None

        updated_model = await self.get_by_id(updated_id)
        if not updated_model:
            return None
        await self._session.refresh(updated_model)
        return updated_model
