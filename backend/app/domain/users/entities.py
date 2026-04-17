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
        *,
        otp_enabled: bool = False,
        current_desktop_session_id: str | None = None,
        current_mobile_session_id: str | None = None,
    ) -> None:
        self.id = id
        self.tenant_id = tenant_id
        self.email = email
        self.full_name = full_name
        self.is_active = is_active
        self.is_superuser = is_superuser
        self.created_at = created_at
        self.otp_enabled = otp_enabled
        self.current_desktop_session_id = current_desktop_session_id
        self.current_mobile_session_id = current_mobile_session_id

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
            otp_enabled=getattr(model, "otp_enabled", False),
            current_desktop_session_id=getattr(model, "current_desktop_session_id", None),
            current_mobile_session_id=getattr(model, "current_mobile_session_id", None),
        )
