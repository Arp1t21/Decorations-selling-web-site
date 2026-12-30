import hashlib
import hmac
import ipaddress
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Callable, Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from .config import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, SECRET_KEY
from .database import get_db
from .models import AppSetting, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login",
    auto_error=False,
)

# Ключ подписи входа: SECRET_KEY из .env смешивается со случайной частью, которую сервер
# создаёт сам и хранит только в своей базе. Знание одного SECRET_KEY доступа не даёт.
_JWT_SALT_KEY = "jwt_signing_salt"
_signing_key = ""


def _get_signing_key() -> str:
    if not _signing_key:
        raise RuntimeError("Ключ подписи не загружен")
    return _signing_key


async def load_signing_key(db: AsyncSession) -> None:
    """Загружает случайную часть ключа из базы; при первом запуске создаёт её."""
    global _signing_key
    row = await db.get(AppSetting, _JWT_SALT_KEY)
    if row is None or not row.value:
        db.add(AppSetting(key=_JWT_SALT_KEY, value=secrets.token_hex(32)))
        try:
            await db.commit()
        except IntegrityError:  # ключ одновременно создал другой процесс
            await db.rollback()
        row = await db.get(AppSetting, _JWT_SALT_KEY, populate_existing=True)
    _signing_key = hmac.new(SECRET_KEY.encode(), row.value.encode(), hashlib.sha256).hexdigest()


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
    return jwt.encode(to_encode, _get_signing_key(), algorithm=ALGORITHM)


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
        payload = jwt.decode(token, _get_signing_key(), algorithms=[ALGORITHM])
    except jwt.InvalidTokenError:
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
    _login_failures.clear()


def _extract_client_ip(request: Request) -> str:
    # X-Real-IP выставляет сам Nginx — это настоящий адрес посетителя.
    real_ip = (request.headers.get("x-real-ip") or "").strip()
    if real_ip:
        return real_ip
    # Запасной вариант: последний адрес в цепочке добавлен нашим прокси
    forwarded_for = (request.headers.get("x-forwarded-for") or "").strip()
    if forwarded_for:
        last_ip = forwarded_for.split(",")[-1].strip()
        if last_ip:
            return last_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


# Если Docker не передал настоящий адрес, все посетители видны под адресом его шлюза.
# Такой общий адрес не должен упираться в лимит одного человека.
_DOCKER_NET = ipaddress.ip_network("172.16.0.0/12")
_SHARED_IP_FACTOR = 10


def _limit_for_ip(client_ip: str, max_requests: int) -> int:
    try:
        shared = ipaddress.ip_address(client_ip) in _DOCKER_NET
    except ValueError:
        shared = False
    return max_requests * _SHARED_IP_FACTOR if shared else max_requests


# Неудачные входы по логину: ограничивает подбор пароля к одному аккаунту с разных адресов
_LOGIN_FAIL_WINDOW = 15 * 60
_LOGIN_FAIL_MAX = 30
_login_failures: dict[str, deque[float]] = defaultdict(deque)


def _recent_login_failures(username: str) -> int:
    bucket = _login_failures.get(username.lower())
    if not bucket:
        return 0
    cutoff = time.monotonic() - _LOGIN_FAIL_WINDOW
    while bucket and bucket[0] <= cutoff:
        bucket.popleft()
    if not bucket:
        _login_failures.pop(username.lower(), None)
        return 0
    return len(bucket)


def ensure_login_allowed(username: str) -> None:
    if _recent_login_failures(username) >= _LOGIN_FAIL_MAX:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Слишком много неудачных попыток входа. Попробуйте через 15 минут.",
        )


def record_login_failure(username: str) -> None:
    if len(_login_failures) > _MAX_RATE_LIMIT_KEYS:
        for name in list(_login_failures):
            _recent_login_failures(name)
    _login_failures[username.lower()].append(time.monotonic())


def reset_login_failures(username: str) -> None:
    _login_failures.pop(username.lower(), None)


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

        if len(bucket) >= _limit_for_ip(client_ip, max_requests):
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
