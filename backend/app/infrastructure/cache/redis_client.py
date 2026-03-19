"""Singleton async Redis Cluster client with SSL support for Azure Managed Redis."""
import logging
import asyncio
from redis.asyncio.cluster import RedisCluster
from redis.asyncio.cluster import ClusterNode
from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis: RedisCluster | None = None

_RETRIES = 5
_RETRY_DELAY_BASE = 1
_RETRY_DELAY_CAP = 10


async def init_redis() -> None:
    """Create the singleton RedisCluster client."""
    global _redis
    if _redis is not None:
        return
    settings = get_settings()
    last_err: Exception | None = None
    for attempt in range(1, _RETRIES + 1):
        try:
            _redis = RedisCluster.from_url(
                settings.redis_url,
                decode_responses=True,
                ssl_cert_reqs=None,        # Azure uses self-signed certs
                socket_connect_timeout=5,
                socket_timeout=5,
            )
            await _redis.ping()
            logger.info("Redis Cluster connected: %s", settings.redis_url)
            return
        except Exception as e:
            last_err = e
            logger.warning("Redis connection attempt %s/%s failed: %s", attempt, _RETRIES, e)
            if attempt < _RETRIES:
                delay = min(_RETRY_DELAY_CAP, _RETRY_DELAY_BASE * (2 ** (attempt - 1)))
                await asyncio.sleep(delay)
    if last_err:
        raise last_err


def get_redis() -> RedisCluster:
    """Return the singleton RedisCluster client."""
    if _redis is None:
        raise RuntimeError("Redis not initialized; call init_redis() at startup")
    return _redis


async def close_redis() -> None:
    """Close the Redis Cluster connection gracefully."""
    global _redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None
    logger.info("Redis connection closed")


async def redis_health_check() -> bool:
    """Ping Redis; return True if healthy, False otherwise."""
    if _redis is None:
        return False
    try:
        await _redis.ping()
        return True
    except Exception as e:
        logger.debug("Redis health check failed: %s", e)
        return False