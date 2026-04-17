import os
from arq import create_pool
from arq.connections import RedisSettings
from urllib.parse import urlparse

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

parsed = urlparse(REDIS_URL)
redis_settings = RedisSettings(
    host=parsed.hostname or 'localhost',
    port=parsed.port or 6379,
    database=int(parsed.path.lstrip('/')) if parsed.path and parsed.path != '/' else 0
)

async def get_redis_pool():
    return await create_pool(redis_settings)
