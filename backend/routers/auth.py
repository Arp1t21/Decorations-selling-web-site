from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..models import User
from ..schemas import UserRegister, UserLogin, Token, UserResponse, UserProfileUpdate
from ..auth import verify_password, get_password_hash, create_access_token, get_current_user
from ..logger import logger

router = APIRouter(prefix="/api/auth", tags=["Аутентификация"])

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    """
    Регистрация нового покупателя (пользователя).
    Создаёт аккаунт с is_admin = False и сразу возвращает токен авторизации.
    """
    # Проверка уникальности логина
    result = await db.execute(select(User).where(User.username == data.username))
    if result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с таким логином уже существует",
        )

    # Проверка уникальности email, если указан
    if data.email:
        result = await db.execute(select(User).where(User.email == data.email))
        if result.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Пользователь с таким e-mail уже зарегистрирован",
            )

    hashed = get_password_hash(data.password)
    new_user = User(
        username=data.username,
        email=data.email,
        hashed_password=hashed,
        is_admin=False,
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    logger.info(f"Зарегистрирован новый пользователь: '{new_user.username}' (ID: {new_user.id})")
    access_token = create_access_token(data={"sub": new_user.username})

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": new_user,
    }

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    """
    Авторизация пользователя или администратора.
    Возвращает JWT-токен и данные профиля (включая флаг is_admin).
    """
    result = await db.execute(select(User).where(User.username == credentials.username))
    user = result.scalars().first()

    if not user or not verify_password(credentials.password, user.hashed_password):
        logger.warning(f"Неудачная попытка входа с логином: '{credentials.username}'")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(data={"sub": user.username})
    role_name = "Администратор" if user.is_admin else "Покупатель"
    logger.info(f"{role_name} '{user.username}' успешно вошел в систему")
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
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
    """
    # Если меняется имя пользователя — проверяем уникальность
    if data.username and data.username != current_user.username:
        res = await db.execute(select(User).where(User.username == data.username))
        if res.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Имя пользователя уже занято другим аккаунтом",
            )
        current_user.username = data.username

    # Если меняется email — проверяем уникальность
    if data.email and data.email != current_user.email:
        res = await db.execute(select(User).where(User.email == data.email))
        if res.scalars().first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Данный адрес e-mail уже используется",
            )
        current_user.email = data.email

    if data.avatar_url is not None:
        current_user.avatar_url = data.avatar_url
    if data.phone is not None:
        current_user.phone = data.phone
    if data.city is not None:
        current_user.city = data.city
    if data.address is not None:
        current_user.address = data.address

    # Если меняется пароль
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
        current_user.hashed_password = get_password_hash(data.new_password)

    await db.commit()
    await db.refresh(current_user)

    logger.info(f"Пользователь '{current_user.username}' обновил данные своего профиля")
    new_token = create_access_token(data={"sub": current_user.username})

    return {
        "access_token": new_token,
        "token_type": "bearer",
        "user": current_user,
    }
