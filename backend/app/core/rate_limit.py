"""Rate limiting and brute-force protection via Redis (compliance: access control)."""

import logging

from redis.asyncio import Redis

logger = logging.getLogger(__name__)


async def check_and_increment(
    redis: Redis,
    key: str,
    limit: int,
    window_seconds: int,
) -> tuple[int, bool]:
    """
    Increment a counter in Redis and check if over limit. Uses fixed window from first request.
    Key gets TTL on first use. Returns (current_count, allowed).
    If Redis errors, we fail open (return allowed=True) and log.
    """
    if limit <= 0:
        return 0, True
    try:
        count = await redis.incr(key)
        if count == 1:
            await redis.expire(key, window_seconds)
        return count, count <= limit
    except Exception as e:
        logger.warning("Rate limit check failed (failing open): key=%s error=%s", key, e)
        return 0, True
