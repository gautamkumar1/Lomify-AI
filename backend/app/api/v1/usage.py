"""Customer-facing usage summary (messages and tenant token budget — no costs or per-field token splits)."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from redis.asyncio import Redis
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.config import get_settings
from app.core.dependencies import get_db, get_redis_client
from app.core.token_budget import get_usage
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.conversation_model import ConversationModel
from app.infrastructure.database.models.message_model import MessageModel

router = APIRouter(prefix="/usage", tags=["usage"])


class DailyMessageItem(BaseModel):
    date: str  # YYYY-MM-DD
    count: int


class MyUsageResponse(BaseModel):
    messages_this_month: int
    token_budget_used: int
    token_budget_limit: int
    budget_reset_date: str
    daily_messages: list[DailyMessageItem]


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _month_start_utc(now: datetime) -> datetime:
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def _first_day_next_month_iso(now: datetime) -> str:
    """First day of next calendar month (UTC), YYYY-MM-DD."""
    y, m = now.year, now.month
    if m == 12:
        d = date(y + 1, 1, 1)
    else:
        d = date(y, m + 1, 1)
    return d.isoformat()


@router.get("/my-usage", response_model=MyUsageResponse)
async def get_my_usage(
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis_client),
) -> MyUsageResponse:
    tenant_id: UUID = current_user.tenant_id
    await set_request_tenant_id(session, tenant_id)

    now = _utc_now()
    month_start = _month_start_utc(now)
    cutoff_30d = now - timedelta(days=30)

    messages_this_month = int(
        (
            await session.execute(
                select(func.count(MessageModel.id))
                .join(ConversationModel, MessageModel.conversation_id == ConversationModel.id)
                .where(
                    and_(
                        MessageModel.tenant_id == tenant_id,
                        ConversationModel.user_id == current_user.id,
                        MessageModel.role == "assistant",
                        MessageModel.created_at >= month_start,
                    )
                )
            )
        ).scalar()
        or 0
    )

    prompt_t, completion_t = await get_usage(redis, str(tenant_id))
    token_budget_used = int(prompt_t) + int(completion_t)

    settings = get_settings()
    token_budget_limit = int(settings.token_budget_monthly_limit)

    budget_reset_date = _first_day_next_month_iso(now)

    day_expr = func.date(MessageModel.created_at)
    daily_rows = (
        await session.execute(
            select(day_expr, func.count(MessageModel.id))
            .join(ConversationModel, MessageModel.conversation_id == ConversationModel.id)
            .where(
                and_(
                    MessageModel.tenant_id == tenant_id,
                    ConversationModel.user_id == current_user.id,
                    MessageModel.role == "assistant",
                    MessageModel.created_at >= cutoff_30d,
                )
            )
            .group_by(day_expr)
            .order_by(day_expr.asc())
        )
    ).all()

    daily_messages: list[DailyMessageItem] = []
    for row in daily_rows:
        d, cnt = row
        if d is None:
            continue
        date_str = d.isoformat() if hasattr(d, "isoformat") else str(d)
        daily_messages.append(DailyMessageItem(date=date_str, count=int(cnt or 0)))

    return MyUsageResponse(
        messages_this_month=messages_this_month,
        token_budget_used=token_budget_used,
        token_budget_limit=token_budget_limit,
        budget_reset_date=budget_reset_date,
        daily_messages=daily_messages,
    )
