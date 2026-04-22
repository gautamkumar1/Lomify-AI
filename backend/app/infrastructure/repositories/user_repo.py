from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.document_model import DocumentModel
from app.infrastructure.database.models.user_model import UserModel
from app.orchestration.document_external_cleanup import (
    ExternalCleanupFailureRecord,
    cleanup_document_external_storage,
)


@dataclass
class UserHardDeleteResult:
    """Outcome of ``UserRepository.delete_user`` (DB user row removed last)."""

    user_id: UUID
    tenant_id: UUID
    user_existed: bool
    user_deleted: bool
    private_documents_processed: int
    external_failures: list[ExternalCleanupFailureRecord] = field(default_factory=list)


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

    async def delete_user(self, user_id: UUID, tenant_id: UUID) -> UserHardDeleteResult:
        """Hard-delete a user: private-scope documents (blob + search), then user row (DB cascades)."""
        await set_request_tenant_id(self._session, tenant_id)
        user = await self.get_by_id(user_id, tenant_id)
        if not user:
            return UserHardDeleteResult(
                user_id=user_id,
                tenant_id=tenant_id,
                user_existed=False,
                user_deleted=False,
                private_documents_processed=0,
                external_failures=[],
            )

        docs_result = await self._session.execute(
            select(DocumentModel).where(
                DocumentModel.user_id == user_id,
                DocumentModel.tenant_id == tenant_id,
                DocumentModel.scope == "private",
            )
        )
        private_docs = list(docs_result.scalars().all())

        external_failures: list[ExternalCleanupFailureRecord] = []
        for doc in private_docs:
            external_failures.extend(
                cleanup_document_external_storage(
                    document_id=doc.id,
                    blob_path=doc.blob_path,
                )
            )

        await self._session.delete(user)
        await self._session.flush()

        return UserHardDeleteResult(
            user_id=user_id,
            tenant_id=tenant_id,
            user_existed=True,
            user_deleted=True,
            private_documents_processed=len(private_docs),
            external_failures=external_failures,
        )
