"""Short-term chat memory using Redis.

Stores a rolling window of the last N messages per (tenant, conversation)
using a Redis list with LPUSH + LTRIM.

Key format (via RedisService-style namespacing):
- tenant:{tenantId}:conversation:{conversationId}:window
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

from redis.asyncio import Redis

from app.infrastructure.cache.redis_client import get_redis
from app.infrastructure.cache.redis_service import _build_key


@dataclass
class MemoryConfig:
    window_size: int = 20
    ttl_seconds: int = 60 * 60 * 24  # 24 hours


class MemoryService:
    """Redis-backed short-term chat memory.

    - Namespaced keys: tenant:{tenantId}:conversation:{conversationId}:window
    - Stores last N messages using LPUSH + LTRIM
    - TTL applied per window key
    """

    def __init__(
        self,
        client: Redis | None = None,
        config: MemoryConfig | None = None,
    ) -> None:
        self._client: Redis = client or get_redis()
        self._config = config or MemoryConfig()

    def _key(self, tenant_id: str, conversation_id: str) -> str:
        # Use the same namespacing approach as RedisService
        return _build_key(tenant_id, "conversation", conversation_id, "window")

    async def append_window(
        self,
        *,
        tenant_id: str,
        conversation_id: str,
        messages: list[dict[str, Any]],
    ) -> None:
        """Append messages to the window, keeping only the last N.

        `messages` should be in chronological order; the most recent message
        should be last in the list. Internally we LPUSH in reverse so that
        index 0 is the newest.
        """
        if not messages:
            return

        key = self._key(tenant_id, conversation_id)
        pipe = self._client.pipeline()

        # Push newest first via LPUSH by iterating in reverse.
        for msg in reversed(messages):
            pipe.lpush(key, json.dumps(msg))

        # Keep only the last N (most recent) entries.
        pipe.ltrim(key, 0, self._config.window_size - 1)

        if self._config.ttl_seconds > 0:
            pipe.expire(key, self._config.ttl_seconds)

        await pipe.execute()

    async def get_window(
        self,
        *,
        tenant_id: str,
        conversation_id: str,
    ) -> list[dict[str, Any]]:
        """Return the current window of messages in chronological order.

        The Redis list is stored as newest-first; this reverses into
        oldest-first for LLM context ordering.
        """
        key = self._key(tenant_id, conversation_id)
        values = await self._client.lrange(key, 0, self._config.window_size - 1)
        if not values:
            return []

        # Values come back as newest-first; reverse for chronological.
        return [json.loads(v) for v in reversed(values)]

    async def delete_window(
        self,
        *,
        tenant_id: str,
        conversation_id: str,
    ) -> int:
        """Delete the window key for a conversation. Returns number of keys deleted."""
        key = self._key(tenant_id, conversation_id)
        return await self._client.delete(key)
