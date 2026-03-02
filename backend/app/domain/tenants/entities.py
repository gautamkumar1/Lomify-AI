from uuid import UUID


class Tenant:
    def __init__(
        self,
        id: UUID,
        name: str,
        slug: str,
        is_active: bool = True,
    ) -> None:
        self.id = id
        self.name = name
        self.slug = slug
        self.is_active = is_active

    @classmethod
    def from_model(cls, model: object) -> "Tenant":
        # Avoid circular import; model is TenantModel
        return cls(
            id=getattr(model, "id"),
            name=getattr(model, "name"),
            slug=getattr(model, "slug"),
            is_active=getattr(model, "is_active", True),
        )
