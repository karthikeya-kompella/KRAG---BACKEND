"""Redis cache for chat answers.

Keys include a per-tenant version number:

    krag:answer:<tenant_id>:v<version>:<sha256 of the normalised question>

When a tenant's documents change (upload finishes, document deleted), the
version is incremented. Old keys are never read again and expire through their
TTL, so there is no need to find and delete them one by one.

Every Redis call is wrapped: if Redis is down, the chat still works, just
without caching.
"""
import hashlib
import json
import logging
import os
from functools import lru_cache

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", 3600))


@lru_cache(maxsize=1)
def get_redis():
    import redis

    url = os.getenv("REDIS_URL")
    if not url:
        return None
    return redis.Redis.from_url(url, socket_timeout=1, decode_responses=True)


def normalise_query(query: str) -> str:
    return " ".join(query.lower().split())


def _version_key(tenant_id: int) -> str:
    return f"krag:tenant:{tenant_id}:version"


def get_version(tenant_id: int) -> int:
    try:
        client = get_redis()
        if client is None:
            return 0
        return int(client.get(_version_key(tenant_id)) or 0)
    except Exception as exc:
        logger.warning("Redis unavailable (get_version): %s", exc)
        return 0


def bump_version(tenant_id: int) -> None:
    try:
        client = get_redis()
        if client is not None:
            client.incr(_version_key(tenant_id))
    except Exception as exc:
        logger.warning("Redis unavailable (bump_version): %s", exc)


def answer_key(tenant_id: int, version: int, query: str) -> str:
    digest = hashlib.sha256(normalise_query(query).encode("utf-8")).hexdigest()
    return f"krag:answer:{tenant_id}:v{version}:{digest}"


def get_answer(tenant_id: int, query: str) -> dict | None:
    try:
        client = get_redis()
        if client is None:
            return None
        raw = client.get(answer_key(tenant_id, get_version(tenant_id), query))
        return json.loads(raw) if raw else None
    except Exception as exc:
        logger.warning("Redis unavailable (get_answer): %s", exc)
        return None


def set_answer(tenant_id: int, query: str, payload: dict) -> None:
    try:
        client = get_redis()
        if client is not None:
            client.setex(
                answer_key(tenant_id, get_version(tenant_id), query),
                CACHE_TTL_SECONDS,
                json.dumps(payload),
            )
    except Exception as exc:
        logger.warning("Redis unavailable (set_answer): %s", exc)
