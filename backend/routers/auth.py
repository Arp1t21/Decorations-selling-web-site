from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..auth import (
    build_user_token,
    ensure_login_allowed,
    get_current_user,
    get_password_hash,
    rate_limit,
    record_login_failure,
    reset_login_failures,
    verify_password,
)
from ..config import AVATARS_DIR, UPLOAD_ROOT
from ..database import get_db
from ..logger import logger
from ..models import User
from ..schemas import Token, UserLogin, UserProfileUpdate, UserRegister, UserResponse

router = APIRouter(prefix="/api/auth", tags=["Аутентификация"])

login_rate_limiter = rate_limit("auth_login", max_requests=10, window_seconds=300)
register_rate_limiter = rate_limit("auth_register", max_requests=5, window_seconds=600)


def _delete_old_avatar(avatar_url: Optional[str]) -> None:
    """Remove a previously uploaded local avatar file if replaced or cleared."""
    if not avatar_url or not avatar_url.startswith("/uploads/avatars/"):
        return
    filename = Path(avatar_url).name
    candidate = (AVATARS_DIR / filename).resolve()
    try:
        if candidate.is_relative_to(UPLOAD_ROOT.resolve()) and candidate.is_file():
            candidate.unlink()
    except OSError as exc:
        logger.warning(f"Не удалось удалить старый аватар '{filename}': {exc}")


@router.post(
    "/register",
    response_model=Token,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(register_rate_limiter)],
)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    """
    Регистрация нового покупателя (пользователя).
    Создаёт аккаунт с is_admin = False и сразу возвращает токен авторизации.
    """
    result = await db.execute(select(User).where(User.username == data.username))
    if result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с таким логином уже существует",
        )

    normalized_email = data.email.strip().lower() if data.email else None
    if normalized_email:
        result = await db.execute(
            select(User).where(func.lower(User.email) == normalized_email)
        )
        if result.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Пользователь с таким e-mail уже зарегистрирован",
            )

    try:
        hashed = get_password_hash(data.password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    new_user = User(
        username=data.username,
        email=normalized_email,
        hashed_password=hashed,
        is_admin=False,
    )
    db.add(new_user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с таким логином или e-mail уже зарегистрирован",
        )
    await db.refresh(new_user)

    logger.info(
        f"Зарегистрирован новый пользователь: '{new_user.username}' (ID: {new_user.id})"
    )
    access_token = build_user_token(new_user)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": new_user,
    }


@router.post(
    "/login",
    response_model=Token,
    dependencies=[Depends(login_rate_limiter)],
)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    """
    Авторизация пользователя или администратора.
    Возвращает JWT-токен и данные профиля (включая флаг is_admin).
    """
    ensure_login_allowed(credentials.username)
    result = await db.execute(select(User).where(User.username == credentials.username))
    user = result.scalars().first()

    if not user or not verify_password(credentials.password, user.hashed_password):
        record_login_failure(credentials.username)
        logger.warning(
            f"Неудачная попытка входа с логином: '{credentials.username}'"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    reset_login_failures(credentials.username)
    access_token = build_user_token(user)
    role_name = "Администратор" if user.is_admin else "Покупатель"
    logger.info(f"{role_name} '{user.username}' успешно вошел в систему")

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(user: User = Depends(get_current_user)):
    """Проверка валидности токена и получение профиля текущего пользователя"""
    return user


@router.put("/profile", response_model=Token)
async def update_user_profile(
    data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Обновление личных данных профиля (юзернейм, email, аватар, телефон, город, адрес, пароль).
    При смене пароля увеличивает token_version для отзыва ранее выданных токенов.
    """
    if data.username and data.username != current_user.username:
        res = await db.execute(select(User).where(User.username == data.username))
        if res.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Имя пользователя уже занято другим аккаунтом",
            )
        current_user.username = data.username

    if "email" in data.model_fields_set:
        normalized_email = data.email.strip().lower() if data.email else None
        if normalized_email != current_user.email:
            if normalized_email:
                res = await db.execute(
                    select(User).where(
                        func.lower(User.email) == normalized_email,
                        User.id != current_user.id,
                    )
                )
                if res.scalars().first():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Данный адрес e-mail уже используется",
                    )
            current_user.email = normalized_email

    previous_avatar_url = current_user.avatar_url
    avatar_changed = False
    if "avatar_url" in data.model_fields_set and data.avatar_url != current_user.avatar_url:
        current_user.avatar_url = data.avatar_url
        avatar_changed = True

    if "phone" in data.model_fields_set:
        current_user.phone = data.phone.strip() if data.phone and data.phone.strip() else None
    if "city" in data.model_fields_set:
        current_user.city = data.city.strip() if data.city and data.city.strip() else None
    if "address" in data.model_fields_set:
        current_user.address = data.address.strip() if data.address and data.address.strip() else None

    if data.new_password:
        if len(data.new_password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Новый пароль должен содержать минимум 6 символов",
            )
        if not data.current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Для смены пароля необходимо указать текущий пароль",
            )
        if not verify_password(data.current_password, current_user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Неверный текущий пароль",
            )
        try:
            current_user.hashed_password = get_password_hash(data.new_password)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        current_user.token_version = int(getattr(current_user, "token_version", 0) or 0) + 1

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не удалось сохранить профиль из-за конфликта данных",
        )
    await db.refresh(current_user)

    if avatar_changed and previous_avatar_url:
        _delete_old_avatar(previous_avatar_url)

    logger.info(f"Пользователь '{current_user.username}' обновил данные своего профиля")
    new_token = build_user_token(current_user)

    return {
        "access_token": new_token,
        "token_type": "bearer",
        "user": current_user,
    }
