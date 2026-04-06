"""Detect client device class for session slots (desktop vs mobile)."""

from typing import Literal

DeviceType = Literal["desktop", "mobile"]

DEVICE_DESKTOP: DeviceType = "desktop"
DEVICE_MOBILE: DeviceType = "mobile"


def device_type_from_user_agent(user_agent: str | None) -> DeviceType:
    """Coarse classification from User-Agent; keeps one desktop + one mobile slot."""
    ua = (user_agent or "").lower()
    if any(
        x in ua
        for x in (
            "mobile",
            "android",
            "iphone",
            "ipad",
            "ipod",
            "windows phone",
            "blackberry",
        )
    ):
        return DEVICE_MOBILE
    return DEVICE_DESKTOP
