"""Per-tenant monthly token budget: Redis counters, check before request, record usage, return remaining in headers."""
from __future__ import annotations

import logging
from datetime import datetime
from redis.asyncio import Redis

logger = logging.getLogger(__name__)

# Redis key prefix: tenant:{tenant_id}:tokens:{YYYY-MM}:prompt | :completion
KEY_PREFIX = "tenant"
TOKENS_PART = "tokens"
PROMPT_SUFFIX = "prompt"
COMPLETION_SUFFIX = "completion"

# TTL for monthly keys: 62 days so current + previous month stay (optional cleanup)
KEY_TTL_DAYS = 62


class TokenBudgetExceeded(Exception):
    """Raised when tenant's monthly token usage is at or over the configured limit."""

    def __init__(self, tenant_id: str, used: int, limit: int) -> None:
        self.tenant_id = tenant_id
        self.used = used
        self.limit = limit
        super().__init__(f"Token budget exceeded: used={used}, limit={limit}")


def _current_month() -> str:
    """Return current month as YYYY-MM for Redis key."""
    return datetime.utcnow().strftime("%Y-%m")


def _key(tenant_id: str, suffix: str) -> str:
    month = _current_month()
    return f"{KEY_PREFIX}:{{{tenant_id}}}:{TOKENS_PART}:{month}:{suffix}"


async def get_usage(redis: Redis, tenant_id: str) -> tuple[int, int]:
    """
    Return (prompt_tokens, completion_tokens) for the current month.
    Uses Redis GET; missing keys are 0.
    """
    pid = _key(str(tenant_id), PROMPT_SUFFIX)
    cid = _key(str(tenant_id), COMPLETION_SUFFIX)
    # Use MGET to fetch both counters in a single round-trip.
    raw_p, raw_c = await redis.mget(pid, cid)
    prompt = int(raw_p) if raw_p is not None else 0
    completion = int(raw_c) if raw_c is not None else 0
    return prompt, completion


async def record_usage(
    redis: Redis,
    tenant_id: str,
    prompt_tokens: int,
    completion_tokens: int,
) -> tuple[int, int]:
    """
    Increment monthly counters by the given deltas using Redis INCRBY.
    Returns (new_prompt_total, new_completion_total) for the current month.
    Logs usage.
    """
    if prompt_tokens < 0 or completion_tokens < 0:
        raise ValueError("Token counts must be non-negative")
    tenant_str = str(tenant_id)
    kp = _key(tenant_str, PROMPT_SUFFIX)
    kc = _key(tenant_str, COMPLETION_SUFFIX)
    new_p = await redis.incrby(kp, prompt_tokens)
    new_c = await redis.incrby(kc, completion_tokens)
    await redis.expire(kp, KEY_TTL_DAYS * 24 * 3600)
    await redis.expire(kc, KEY_TTL_DAYS * 24 * 3600)
    total = new_p + new_c
    logger.info(
        "Token usage recorded",
        extra={
            "tenant_id": tenant_str,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "monthly_prompt_total": new_p,
            "monthly_completion_total": new_c,
            "monthly_total": total,
        },
    )
    return new_p, new_c


async def get_remaining(redis: Redis, tenant_id: str, monthly_limit: int) -> int:
    """Return remaining token budget for the current month (limit - used). Clamped to >= 0."""
    prompt, completion = await get_usage(redis, tenant_id)
    used = prompt + completion
    return max(0, monthly_limit - used)


async def check_budget(redis: Redis, tenant_id: str, monthly_limit: int) -> None:
    """
    Ensure tenant is under monthly budget. Raises TokenBudgetExceeded if used >= limit.
    Call before processing a request that will consume tokens.
    """
    prompt, completion = await get_usage(redis, tenant_id)
    used = prompt + completion
    if used >= monthly_limit:
        logger.warning(
            "Token budget exceeded",
            extra={"tenant_id": str(tenant_id), "used": used, "limit": monthly_limit},
        )
        raise TokenBudgetExceeded(str(tenant_id), used, monthly_limit)
