"""JWT session claims validation against stored user session slots."""

from app.domain.users.entities import User
from app.shared.exceptions import UnauthorizedError

SESSION_ENDED_DETAIL = (
    "Session ended. You signed in elsewhere on this account."
)


def validate_access_session(payload: dict, user: User) -> None:
    """Ensure access token session_id matches the DB slot for device_type."""
    session_id = payload.get("session_id")
    device_type = payload.get("device_type")
    if not session_id or not isinstance(session_id, str):
        raise UnauthorizedError(detail="Invalid or expired token")
    if device_type not in ("desktop", "mobile"):
        raise UnauthorizedError(detail="Invalid or expired token")
    if device_type == "desktop":
        current = user.current_desktop_session_id
    else:
        current = user.current_mobile_session_id
    if current != session_id:
        raise UnauthorizedError(detail=SESSION_ENDED_DETAIL)
