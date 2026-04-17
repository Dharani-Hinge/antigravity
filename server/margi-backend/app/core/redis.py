import redis.asyncio as redis
import os
import time
import json
import logging
from functools import lru_cache

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# Track whether Redis is known to be down to suppress repeated log spam
_redis_available = True
_redis_last_error_time = 0
_REDIS_RETRY_INTERVAL = 60  # Re-try logging/checking after 60 seconds

# Initialize client with strict timeouts to ensure fail-fast behavior
redis_client = redis.from_url(
    REDIS_URL,
    decode_responses=True,
    socket_timeout=1.0,          # Fail quickly if Redis is unresponsive
    socket_connect_timeout=1.0,  # Fail quickly if Redis server is down
    retry_on_timeout=False       # Don't retry, just fail open
)

# Simple in-memory fallback cache (used when Redis is unavailable)
_memory_cache: dict = {}


def _should_log_redis_error() -> bool:
    """Suppress repeated Redis error logs — only log once per minute."""
    global _redis_available, _redis_last_error_time
    now = time.time()
    if not _redis_available and (now - _redis_last_error_time) < _REDIS_RETRY_INTERVAL:
        return False
    _redis_available = False
    _redis_last_error_time = now
    return True


def _mark_redis_available():
    global _redis_available
    _redis_available = True


async def is_rate_limited(key: str, limit: int, window: int) -> bool:
    """
    Check if a user has exceeded a request limit within a time window.
    Returns False (not limited) if Redis is unavailable.
    """
    try:
        current_time = int(time.time())
        pipe = redis_client.pipeline()
        rate_key = f"rate_limit:{key}"
        await pipe.zremrangebyscore(rate_key, 0, current_time - window)
        await pipe.zadd(rate_key, {str(current_time): current_time})
        await pipe.zcard(rate_key)
        await pipe.expire(rate_key, window)
        results = await pipe.execute()
        _mark_redis_available()
        return results[2] > limit
    except Exception as e:
        if _should_log_redis_error():
            logger.warning(f"Redis unavailable (rate limiting disabled): {str(e)}")
        return False  # Fail open — allow the request


async def set_cache(key: str, data: dict, expire_seconds: int = 300) -> None:
    """Store a dict in Redis. Falls back to in-memory cache if Redis is down."""
    try:
        await redis_client.set(key, json.dumps(data), ex=expire_seconds)
        _mark_redis_available()
        # Sync to memory cache as well for ultra-fast reads
        _memory_cache[key] = {"data": data, "expires_at": time.time() + expire_seconds}
    except Exception as e:
        if _should_log_redis_error():
            logger.warning(f"Redis unavailable (using memory cache): {str(e)}")
        # Store in memory fallback
        _memory_cache[key] = {"data": data, "expires_at": time.time() + expire_seconds}


async def get_cache(key: str) -> dict | None:
    """Retrieve from Redis. Falls back to in-memory cache if Redis is down."""
    try:
        data = await redis_client.get(key)
        _mark_redis_available()
        if data:
            return json.loads(data)
        return None
    except Exception as e:
        if _should_log_redis_error():
            logger.warning(f"Redis unavailable (checking memory cache): {str(e)}")
        # Fallback to in-memory cache
        entry = _memory_cache.get(key)
        if entry and entry["expires_at"] > time.time():
            return entry["data"]
        return None


async def delete_cache(key: str) -> None:
    """Delete a key from Redis and in-memory fallback."""
    try:
        await redis_client.delete(key)
        _mark_redis_available()
    except Exception as e:
        if _should_log_redis_error():
            logger.warning(f"Redis unavailable (delete skipped): {str(e)}")
    # Also remove from memory cache
    _memory_cache.pop(key, None)
