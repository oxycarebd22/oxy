import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Set

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.redis_client import get_redis_client
from app.modules.auth.models import User

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# In-memory token blacklist fallback (use Redis in production)
_token_blacklist: Set[str] = set()
_blacklist_ttl: dict[str, datetime] = {}

BLACKLIST_KEY_PREFIX = "oxy:blacklist:"


def _blacklist_redis_key(token: str) -> str:
    return f"{BLACKLIST_KEY_PREFIX}{token}"


def clear_token_blacklist() -> None:
    """Clear the token blacklist (for testing purposes only)."""
    global _token_blacklist, _blacklist_ttl
    _token_blacklist.clear()
    _blacklist_ttl.clear()
    client = get_redis_client()
    if client is not None:
        try:
            for key in client.scan_iter(match=f"{BLACKLIST_KEY_PREFIX}*"):
                client.delete(key)
        except Exception:
            logger.warning("Failed to clear Redis blacklist", exc_info=True)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def validate_password_strength(password: str) -> list[str]:
    """Validate password against policy. Returns list of errors (empty if valid)."""
    errors = []
    if len(password) < settings.PASSWORD_MIN_LENGTH:
        errors.append(f"Password must be at least {settings.PASSWORD_MIN_LENGTH} characters")
    if settings.PASSWORD_REQUIRE_UPPER and not any(c.isupper() for c in password):
        errors.append("Password must contain at least one uppercase letter")
    if settings.PASSWORD_REQUIRE_LOWER and not any(c.islower() for c in password):
        errors.append("Password must contain at least one lowercase letter")
    if settings.PASSWORD_REQUIRE_DIGIT and not any(c.isdigit() for c in password):
        errors.append("Password must contain at least one digit")
    if settings.PASSWORD_REQUIRE_SPECIAL and not any(not c.isalnum() for c in password):
        errors.append("Password must contain at least one special character")
    return errors


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({
        "exp": expire,
        "type": "access",
        "iat": datetime.now(timezone.utc),
        "jti": secrets.token_urlsafe(16)
    })
    encoded_jwt = jwt.encode(to_encode, settings.APP_SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({
        "exp": expire,
        "type": "refresh",
        "iat": datetime.now(timezone.utc),
        "jti": secrets.token_urlsafe(16)
    })
    encoded_jwt = jwt.encode(to_encode, settings.APP_SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, settings.APP_SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        return None


def decode_access_token(token: str) -> Optional[dict]:
    payload = decode_token(token)
    if payload and payload.get("type") == "access":
        return payload
    return None


def decode_refresh_token(token: str) -> Optional[dict]:
    payload = decode_token(token)
    if payload and payload.get("type") == "refresh":
        return payload
    return None


def blacklist_token(token: str, ttl_days: Optional[int] = None) -> None:
    """Add token to blacklist with TTL (Redis persistent, in-memory fallback)."""
    if not settings.TOKEN_BLACKLIST_ENABLED:
        return
    ttl = ttl_days or settings.TOKEN_BLACKLIST_TTL_DAYS
    ttl_seconds = int(timedelta(days=ttl).total_seconds())
    client = get_redis_client()
    if client is not None:
        try:
            client.setex(_blacklist_redis_key(token), ttl_seconds, "1")
            return
        except Exception as exc:
            logger.warning("Redis blacklist write failed (%s); using in-memory fallback", exc)
    # In-memory fallback
    _token_blacklist.add(token)
    _blacklist_ttl[token] = datetime.now(timezone.utc) + timedelta(days=ttl)


def is_token_blacklisted(token: str) -> bool:
    """Check if token is blacklisted (Redis persistent, in-memory fallback)."""
    if not settings.TOKEN_BLACKLIST_ENABLED:
        return False
    client = get_redis_client()
    if client is not None:
        try:
            return bool(client.exists(_blacklist_redis_key(token)))
        except Exception as exc:
            logger.warning("Redis blacklist read failed (%s); using in-memory fallback", exc)
    # In-memory fallback with expiry cleanup
    if token in _token_blacklist:
        now = datetime.now(timezone.utc)
        expired = [t for t, exp in _blacklist_ttl.items() if exp < now]
        for t in expired:
            _token_blacklist.discard(t)
            _blacklist_ttl.pop(t, None)
        return token in _token_blacklist
    return False


def get_current_user_from_token(token: str, db: Session, site_id: int) -> Optional[User]:
    """Get user from token with blacklist check."""
    payload = decode_access_token(token)
    if not payload:
        return None
    if is_token_blacklisted(token):
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    user = db.scalar(
        select(User).where(
            User.id == int(user_id),
            User.site_id == site_id,
            User.is_active.is_(True),
        )
    )
    return user


def create_token_pair(user_id: int, role: str, site_id: int) -> tuple[str, str]:
    """Create access and refresh token pair."""
    data = {"sub": str(user_id), "role": role, "site_id": site_id}
    access = create_access_token(data)
    refresh = create_refresh_token(data)
    return access, refresh


def rotate_refresh_token(refresh_token: str, db: Session, site_id: int) -> tuple[str, str]:
    """Rotate refresh token: blacklist old, create new pair."""
    payload = decode_refresh_token(refresh_token)
    if not payload:
        raise JWTError("Invalid refresh token")
    if is_token_blacklisted(refresh_token):
        raise JWTError("Token has been revoked")
    user_id = payload.get("sub")
    role = payload.get("role")
    if not user_id or not role:
        raise JWTError("Invalid token payload")
    # Blacklist the used refresh token
    blacklist_token(refresh_token)
    # Create new pair
    return create_token_pair(int(user_id), role, site_id)
