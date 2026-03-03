"""Singleton async Redis client with connection retry and health check.
Uses redis.asyncio (Python); for Node.js use ioredis."""
import logging
from typing import Any

from redis.asyncio import Redis
from redis.asyncio.connection import ConnectionPool
from redis.backoff import ExponentialBackoff
from redis.retry import Retry

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis: Redis | None = None
_pool: ConnectionPool | None = None

# Retry strategy for connection and timeouts
_RETRIES = 5
_RETRY_DELAY_BASE = 1
_RETRY_DELAY_CAP = 10


def _make_pool() -> ConnectionPool:
    settings = get_settings()
    retry = Retry(
        ExponentialBackoff(cap=_RETRY_DELAY_CAP, base=_RETRY_DELAY_BASE),
        retries=_RETRIES,
    )
    return ConnectionPool.from_url(
        settings.redis_url,
        decode_responses=True,
        retry=retry,
        socket_connect_timeout=5,
        socket_timeout=5,
    )


async def init_redis() -> None:
    """Create the singleton Redis client with retry on first connect."""
    global _redis, _pool
    if _redis is not None:
        return
    settings = get_settings()
    last_err: Exception | None = None
    for attempt in range(1, _RETRIES + 1):
        try:
            _pool = _make_pool()
            _redis = Redis(connection_pool=_pool)
            await _redis.ping()
            logger.info("Redis connected at %s:%s", settings.redis_host, settings.redis_port)
            return
        except Exception as e:
            last_err = e
            logger.warning("Redis connection attempt %s/%s failed: %s", attempt, _RETRIES, e)
            if attempt < _RETRIES:
                import asyncio
                delay = min(_RETRY_DELAY_CAP, _RETRY_DELAY_BASE * (2 ** (attempt - 1)))
                await asyncio.sleep(delay)
    if last_err:
        raise last_err


def get_redis() -> Redis:
    """Return the singleton Redis client. Call init_redis() first (e.g. in lifespan)."""
    if _redis is None:
        raise RuntimeError("Redis not initialized; call init_redis() at startup")
    return _redis


async def close_redis() -> None:
    """Close the Redis connection and pool (graceful shutdown)."""
    global _redis, _pool
    if _redis is not None:
        await _redis.aclose()
        _redis = None
    if _pool is not None:
        await _pool.disconnect()
        _pool = None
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
