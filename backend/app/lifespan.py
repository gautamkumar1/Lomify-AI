import logging
from contextlib import asynccontextmanager

from app.infrastructure.cache.redis_client import close_redis, init_redis
from app.infrastructure.database.session import init_db, verify_connection

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: object):
    """Startup: verify DB (retry then fail fast), init tables, then Redis. Shutdown: close Redis."""
    await verify_connection()
    await init_db()
    try:
        await init_redis()
    except Exception as e:
        logger.warning(
            "Redis unavailable at startup: %s. Check REDIS_HOST/REDIS_PORT and docker compose.",
            e,
            exc_info=True,
        )
    yield
    await close_redis()
