from datetime import datetime
from enum import Enum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base


class DocumentStatus(str, Enum):
    """Document processing state (async pipeline or Azure indexer)."""

    PENDING = "PENDING"
    INDEXING = "INDEXING"  # Uploaded to Blob; waiting for Azure Search indexer
    PROCESSING = "PROCESSING"
    READY = "READY"
    FAILED = "FAILED"


class DocumentModel(Base):
    """Stored document metadata.

    Documents can be scoped to a tenant, a specific user (private), or a branch.
    The status tracks async ingestion (chunking/embedding + Azure Search indexing).
    """

    __tablename__ = "documents"

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    tenant_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    content_type: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=DocumentStatus.PENDING.value,
        server_default=DocumentStatus.PENDING.value,
    )
    blob_path: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    chunk_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False, server_default="0")
    file_size: Mapped[int] = mapped_column(Integer, default=0, nullable=False, server_default="0")
    scope: Mapped[str] = mapped_column(String(20), nullable=False, default="private", server_default="private")
    transcript: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default=None,
    )
    ai_insights: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default=None,
    )
    branch_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("branches.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    department_id: Mapped[UUID | None] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    tenant = relationship("TenantModel", lazy="selectin")
    branch = relationship("BranchModel", lazy="selectin")
    user = relationship("UserModel", lazy="selectin")
    chunks = relationship(
        "DocumentChunkModel",
        back_populates="document",
        lazy="selectin",
        cascade="all, delete-orphan",
    )
