from uuid import UUID
from datetime import datetime


class User:
    def __init__(
        self,
        id: UUID,
        tenant_id: UUID,
        email: str,
        full_name: str | None,
        is_active: bool,
        is_superuser: bool,
        created_at: datetime | None = None,
    ) -> None:
        self.id = id
        self.tenant_id = tenant_id
        self.email = email
        self.full_name = full_name
        self.is_active = is_active
        self.is_superuser = is_superuser
        self.created_at = created_at

    @classmethod
    def from_model(cls, model: object) -> "User":
        # Avoid circular import; model is UserModel
        return cls(
            id=getattr(model, "id"),
            tenant_id=getattr(model, "tenant_id"),
            email=getattr(model, "email"),
            full_name=getattr(model, "full_name"),
            is_active=getattr(model, "is_active", True),
            is_superuser=getattr(model, "is_superuser", False),
            created_at=getattr(model, "created_at", None),
        )
