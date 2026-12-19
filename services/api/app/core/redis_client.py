"""Redis connection management with retry, timeout, and health checks."""

import logging
from typing import Optional

from redis import Redis
from redis.exceptions import RedisError

from app.core.config import settings

logger = logging.getLogger(__name__)

_redis_client: Optional[Redis] = None


def get_redis_client() -> Optional[Redis]:
    """Return a shared Redis client, or None if Redis is unavailable."""
    global _redis_client
    if _redis_client is not None:
        return _redis_client
    if not settings.REDIS_URL or settings.REDIS_URL == "memory://":
        return None
    try:
        client = Redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
            socket_keepalive=True,
            health_check_interval=30,
            retry_on_timeout=True,
        )
        client.ping()
        _redis_client = client
        logger.info("Redis client connected at %s", settings.REDIS_URL)
        return client
    except RedisError as exc:
        logger.warning("Redis unavailable (%s); falling back to in-memory storage", exc)
        _redis_client = None
        return None


def redis_health_check() -> bool:
    """Return True if Redis is reachable, False otherwise."""
    try:
        client = get_redis_client()
        if client is None:
            return False
        return bool(client.ping())
    except RedisError:
        return False


def reset_redis_client() -> None:
    """Reset the cached Redis client (mainly for testing)."""
    global _redis_client
    _redis_client = None
