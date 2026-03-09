from collections.abc import AsyncGenerator
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from redis.asyncio import Redis

from app.core.config import Settings, get_settings
from app.infrastructure.cache.redis_service import RedisService
from app.infrastructure.database.session import async_session_maker
from app.infrastructure.cache.redis_client import get_redis


def get_config() -> Settings:
    return get_settings()


def get_redis_service() -> RedisService:
    """Return RedisService for use in routes; no direct Redis in controllers."""
    return RedisService(client=get_redis())


def get_redis_client() -> Redis:
    """Return raw Redis client for token budget and other low-level usage."""
    return get_redis()


RedisServiceDep = Annotated[RedisService, Depends(get_redis_service)]


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async DB session; closes after request."""
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
