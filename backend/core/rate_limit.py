"""Fixed-window rate limiting backed by the Redis instance used for caching."""
import hashlib
import logging

from fastapi import HTTPException, Request, status

from core.cache import get_redis

logger = logging.getLogger(__name__)


def client_ip(request: Request) -> str:
    """Address of the visitor as reported by Cloudflare, else by the socket.

    CF-Connecting-IP is only trustworthy while the origin accepts traffic
    solely from Cloudflare, which is how the API is deployed.
    """
    forwarded = request.headers.get("cf-connecting-ip")
    if forwarded:
        return forwarded.strip()
    return request.client.host if request.client else "unknown"


def _key(scope: str, identity: str) -> str:
    digest = hashlib.sha256(identity.strip().lower().encode()).hexdigest()[:32]
    return f"ratelimit:{scope}:{digest}"


def enforce_rate_limit(scope: str, identity: str, *, limit: int, window_seconds: int) -> None:
    """Count one attempt and raise HTTP 429 once ``limit`` is exceeded.

    Fails open when Redis is unreachable: sign-in must keep working without
    the cache, and reCAPTCHA still applies.
    """
    redis = get_redis()
    if redis is None:
        return
    key = _key(scope, identity)
    try:
        pipe = redis.pipeline()
        pipe.incr(key)
        pipe.expire(key, window_seconds, nx=True)
        pipe.ttl(key)
        count, _, ttl = pipe.execute()
    except Exception:
        logger.warning("rate_limit_unavailable scope=%s", scope)
        return

    if count > limit:
        retry_after = ttl if isinstance(ttl, int) and ttl > 0 else window_seconds
        logger.warning("rate_limit_exceeded scope=%s", scope)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Please wait a few minutes and try again.",
            headers={"Retry-After": str(retry_after)},
        )


def reset_rate_limit(scope: str, identity: str) -> None:
    redis = get_redis()
    if redis is None:
        return
    try:
        redis.delete(_key(scope, identity))
    except Exception:
        logger.warning("rate_limit_unavailable scope=%s", scope)
