"""RedisService: abstraction over Redis with tenant namespacing, JSON, TTL, and atomic ops.
Controllers use this only; no direct Redis client usage."""
import json
from typing import Any

from redis.asyncio import RedisCluster

from app.infrastructure.cache.redis_client import get_redis


def _build_key(tenant_id: str, *parts: str) -> str:
    """Build key: tenant:{tenant_id}:part1:part2:..."""
    if not tenant_id:
        raise ValueError("tenant_id is required for namespaced keys")
    clean = [str(tenant_id)] + [str(p) for p in parts if p is not None and p != ""]
    return "tenant:" + ":".join(clean)


class RedisService:
    """Abstraction over Redis. Namespace keys by tenant; JSON serialize/deserialize; optional TTL; atomic ops."""

    def __init__(self, client: RedisCluster | None = None) -> None:
        self._client = client or get_redis()

    def _key(self, tenant_id: str, *parts: str) -> str:
        return _build_key(tenant_id, *parts)

    async def set_json(
        self,
        tenant_id: str,
        *key_parts: str,
        value: Any,
        ttl_seconds: int | None = None,
    ) -> None:
        """Set a key with JSON-serialized value. Key: tenant:{tenant_id}:key_parts."""
        key = self._key(tenant_id, *key_parts)
        payload = json.dumps(value)
        if ttl_seconds is not None:
            await self._client.set(key, payload, ex=ttl_seconds)
        else:
            await self._client.set(key, payload)

    async def get_json(self, tenant_id: str, *key_parts: str) -> Any | None:
        """Get value and JSON-deserialize. Returns None if key missing."""
        key = self._key(tenant_id, *key_parts)
        raw = await self._client.get(key)
        if raw is None:
            return None
        return json.loads(raw)

    async def delete(self, tenant_id: str, *key_parts: str) -> int:
        """Delete one or more keys (by pattern). Returns number of keys deleted."""
        key = self._key(tenant_id, *key_parts)
        return await self._client.delete(key)

    async def increment(
        self,
        tenant_id: str,
        *key_parts: str,
        amount: int = 1,
    ) -> int:
        """Atomically increment a key. Returns new value after increment. Creates at 0 if missing."""
        key = self._key(tenant_id, *key_parts)
        return await self._client.incrby(key, amount)

    async def set_if_not_exists(
        self,
        tenant_id: str,
        *key_parts: str,
        value: Any,
        ttl_seconds: int | None = None,
    ) -> bool:
        """Set key only if it does not exist (atomic). Returns True if set, False if already existed."""
        key = self._key(tenant_id, *key_parts)
        payload = json.dumps(value)
        if ttl_seconds is not None:
            ok = await self._client.set(key, payload, ex=ttl_seconds, nx=True)
        else:
            ok = await self._client.set(key, payload, nx=True)
        return bool(ok)

    async def health_check(self) -> bool:
        """Ping Redis. Use for /health or dependency checks."""
        try:
            await self._client.ping()
            return True
        except Exception:
            return False
