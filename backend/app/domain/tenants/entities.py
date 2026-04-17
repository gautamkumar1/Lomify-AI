from uuid import UUID


class Tenant:
    def __init__(
        self,
        id: UUID,
        name: str,
        slug: str,
        is_active: bool = True,
        seat_limit: int = 10,
        branch_id: UUID | None = None,
        otp_enabled: bool = False,
    ) -> None:
        self.id = id
        self.name = name
        self.slug = slug
        self.is_active = is_active
        self.seat_limit = seat_limit
        self.branch_id = branch_id
        self.otp_enabled = otp_enabled

    @classmethod
    def from_model(cls, model: object) -> "Tenant":
        # Avoid circular import; model is TenantModel
        return cls(
            id=getattr(model, "id"),
            name=getattr(model, "name"),
            slug=getattr(model, "slug"),
            is_active=getattr(model, "is_active", True),
            seat_limit=getattr(model, "seat_limit", 10),
            branch_id=getattr(model, "branch_id", None),
            otp_enabled=getattr(model, "otp_enabled", False),
        )
