from uuid import UUID


class AuditEvent:
    """DTO for an audit log entry. No passwords or tokens."""

    __slots__ = (
        "actor_id",
        "tenant_id",
        "action",
        "resource_type",
        "resource_id",
        "outcome",
        "ip",
        "user_agent",
        "details",
    )

    def __init__(
        self,
        *,
        action: str,
        outcome: str,
        actor_id: UUID | None = None,
        tenant_id: UUID | None = None,
        resource_type: str | None = None,
        resource_id: str | None = None,
        ip: str | None = None,
        user_agent: str | None = None,
        details: str | None = None,
    ) -> None:
        self.actor_id = actor_id
        self.tenant_id = tenant_id
        self.action = action
        self.resource_type = resource_type
        self.resource_id = str(resource_id) if resource_id is not None else None  # UUID or str
        self.outcome = outcome
        self.ip = ip
        self.user_agent = user_agent
        self.details = details
