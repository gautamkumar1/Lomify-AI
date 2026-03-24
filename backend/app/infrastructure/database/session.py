import asyncio
import logging
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings
from app.infrastructure.database.base import Base
from app.infrastructure.database.models import (  # noqa: F401 — register with Base.metadata
    AuditLogModel,
    BranchModel,
    ConversationModel,
    DocumentChunkModel,
    DocumentModel,
    InviteTokenModel,
    MessageModel,
    PasswordResetTokenModel,
    TenantModel,
    UserModel,
)

logger = logging.getLogger(__name__)

_settings = get_settings()
url = _settings.resolved_database_url
if url.startswith("postgresql://") and "+asyncpg" not in url:
    url = url.replace("postgresql://", "postgresql+asyncpg://", 1)

# Connection pool: pre-ping, recycle to avoid stale connections, explicit size
POOL_SIZE = 5
MAX_OVERFLOW = 10
POOL_RECYCLE_SEC = 300
POOL_TIMEOUT_SEC = 30

engine = create_async_engine(
    url,
    echo=_settings.app_debug,
    pool_size=POOL_SIZE,
    max_overflow=MAX_OVERFLOW,
    pool_pre_ping=True,
    pool_recycle=POOL_RECYCLE_SEC,
    pool_timeout=POOL_TIMEOUT_SEC,
)

async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Startup retry
_CONNECT_RETRIES = 5
_CONNECT_RETRY_BASE_SEC = 1
_CONNECT_RETRY_CAP_SEC = 10


def _log_connection_status(status: str, **kwargs: Any) -> None:
    """Structured connection status for logging (JSON-friendly via extra)."""
    logger.info(
        "Database connection status",
        extra={"event": "db_connection", "status": status, **kwargs},
    )


async def verify_connection() -> None:
    """Verify DB connectivity with retries. Raises on failure (fail fast)."""
    last_err: Exception | None = None
    for attempt in range(1, _CONNECT_RETRIES + 1):
        try:
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
            _log_connection_status(
                "ok",
                attempt=attempt,
                pool_size=POOL_SIZE,
                max_overflow=MAX_OVERFLOW,
            )
            return
        except Exception as e:
            last_err = e
            _log_connection_status(
                "failed",
                attempt=attempt,
                max_retries=_CONNECT_RETRIES,
                error=str(e),
            )
            if attempt < _CONNECT_RETRIES:
                delay = min(_CONNECT_RETRY_CAP_SEC, _CONNECT_RETRY_BASE_SEC * (2 ** (attempt - 1)))
                await asyncio.sleep(delay)
    _log_connection_status("unavailable", error=str(last_err))
    raise last_err


async def init_db() -> None:
    """Create tables (for dev). Skip if skip_db_create_all=True (use Alembic only, e.g. Azure)."""
    if get_settings().skip_db_create_all:
        logger.info("Skipping create_all (SKIP_DB_CREATE_ALL=true); schema must exist via migrations.")
        return
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
