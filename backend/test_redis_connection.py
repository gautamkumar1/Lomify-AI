import sys
from typing import NoReturn

import redis

from app.core.config import get_settings


def main() -> NoReturn:
    # Allow overriding via CLI: python test_redis_connection.py "redis://..."
    if len(sys.argv) > 1:
        redis_url = sys.argv[1]
        print("Using Redis URL from command-line argument.")
    else:
        # Directly specify the Redis URL here for quick testing on this VM.
        # Adjust host/port/db as needed for your local Redis instance.
        redis_url = "redis://51.12.209.182:6379/0"
        print("Using hardcoded Redis URL in script.")

    print(f"Redis URL: {redis_url!r}")

    try:
        # redis.from_url automatically enables TLS when scheme is rediss://
        client = redis.from_url(redis_url, decode_responses=True)
    except Exception as exc:  # pragma: no cover - defensive
        print("Failed to construct Redis client from URL:", file=sys.stderr)
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)

    try:
        pong = client.ping()
    except Exception as exc:
        print("Failed to ping Redis:", file=sys.stderr)
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)

    if pong:
        print("Redis connection OK (PING => PONG).")
        sys.exit(0)

    print("Redis ping did not return truthy response.", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()

