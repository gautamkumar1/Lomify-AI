from sqlalchemy import String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base, TimestampMixin


class LandingContentModel(Base, TimestampMixin):
    """Stores all editable landing page text keyed by (section, key) with EN and SV values."""

    __tablename__ = "landing_content"
    __table_args__ = (UniqueConstraint("section", "key", name="uq_landing_section_key"),)

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    section: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    key: Mapped[str] = mapped_column(String(128), nullable=False)
    en: Mapped[str] = mapped_column(Text, nullable=False, default="")
    sv: Mapped[str] = mapped_column(Text, nullable=False, default="")
    field_type: Mapped[str] = mapped_column(
        String(16), nullable=False, default="text", server_default="text"
    )
