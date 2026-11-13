import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Callable, Optional

import bcrypt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .config import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, SECRET_KEY
from .database import get_db
from .models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login",
    auto_error=False,
)

# Sliding-window rate limit buckets keyed by (scope, client_ip)
_rate_limit_buckets: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_MAX_RATE_LIMIT_KEYS = 5000


def _ensure_bcrypt_length(password: str) -> None:
    """Enforce bcrypt's 72-byte limit explicitly instead of silently truncating."""
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Пароль не должен превышать 72 байта")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    password_bytes = plain_password.encode("utf-8")
    if len(password_bytes) > 72:
        return False
    try:
        return bcrypt.checkpw(password_bytes, hashed_password.encode("utf-8"))
    except ValueError:
        return False


def get_password_hash(password: str) -> str:
    """Hash a password with bcrypt after checking its byte length."""
    _ensure_bcrypt_length(password)
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(
    data: dict,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create a signed JWT access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def build_user_token(user: User) -> str:
    """Issue a JWT bound to the user's immutable ID and token version."""
    return create_access_token(
        data={
            "sub": str(user.id),
            "tv": int(getattr(user, "token_version", 0) or 0),
        }
    )


async def _resolve_user_from_token(
    token: str,
    db: AsyncSession,
) -> Optional[User]:
    """Decode JWT and load active user if token and version match."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

    subject = payload.get("sub")
    if not subject or not isinstance(subject, str):
        return None

    has_token_version = "tv" in payload
    user: Optional[User] = None

    if has_token_version and subject.isdigit():
        result = await db.execute(select(User).where(User.id == int(subject)))
        user = result.scalar_one_or_none()
    else:
        result = await db.execute(select(User).where(User.username == subject))
        user = result.scalar_one_or_none()

    if user is None:
        return None

    expected_version = int(getattr(user, "token_version", 0) or 0)
    token_version = payload.get("tv", 0)
    if not isinstance(token_version, int) or token_version != expected_version:
        return None

    return user


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Return authenticated user or raise HTTP 401."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Не удалось проверить учетные данные",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user = await _resolve_user_from_token(token, db)
    if user is None:
        raise credentials_exception
    return user


async def get_optional_current_user(
    token: Optional[str] = Depends(optional_oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Return authenticated user when a valid Bearer token is present, else None."""
    if not token:
        return None
    return await _resolve_user_from_token(token, db)


async def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Require administrator privileges."""
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Недостаточно прав. Требуются права администратора.",
        )
    return current_user


def clear_rate_limits() -> None:
    """Clear in-memory rate-limit counters (intended for test isolation)."""
    _rate_limit_buckets.clear()


def _extract_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit(
    scope: str,
    max_requests: int,
    window_seconds: int,
) -> Callable[[Request], None]:
    """Create a FastAPI dependency enforcing a per-IP sliding-window rate limit."""

    async def _dependency(request: Request) -> None:
        now = time.monotonic()
        client_ip = _extract_client_ip(request)
        key = (scope, client_ip)
        bucket = _rate_limit_buckets[key]
        cutoff = now - window_seconds

        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Слишком много попыток. Пожалуйста, подождите немного и попробуйте снова.",
            )

        bucket.append(now)

        if len(_rate_limit_buckets) > _MAX_RATE_LIMIT_KEYS:
            stale_keys = [
                k for k, q in _rate_limit_buckets.items()
                if not q or q[-1] <= cutoff
            ]
            for stale_key in stale_keys:
                _rate_limit_buckets.pop(stale_key, None)

    return _dependency
