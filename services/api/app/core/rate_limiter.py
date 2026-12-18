from fastapi import FastAPI, Request
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import settings


def get_client_ip(request: Request) -> str:
    """Extract client IP, considering proxies."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return get_remote_address(request)


limiter = Limiter(
    key_func=get_client_ip,
    default_limits=["1000/minute", "100/second"],
    storage_uri=settings.REDIS_URL if hasattr(settings, "REDIS_URL") else "memory://",
)


def setup_rate_limiting(app: FastAPI) -> None:
    """Configure rate limiting for the FastAPI app."""
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# Rate limit decorators for specific endpoints
login_rate_limit = limiter.limit("5/minute")
register_rate_limit = limiter.limit("3/minute")
api_rate_limit = limiter.limit("100/minute")
admin_rate_limit = limiter.limit("200/minute")
