import logging
from contextlib import asynccontextmanager

from app.infrastructure.database.session import init_db

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: object):
    """Startup: ensure DB tables exist. If DB is down, log and continue so /health still works."""
    try:
        await init_db()
    except Exception as e:
        logger.warning(
            "Database unavailable at startup: %s. Start Docker (docker compose up -d) and ensure "
            "DATABASE_URL uses database name 'lomex_ai' (with underscore) and the correct port.",
            e,
            exc_info=True,
        )
    yield
    # Shutdown: close pools etc. if needed
