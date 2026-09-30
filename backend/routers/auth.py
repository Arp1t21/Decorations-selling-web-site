from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..models import User
from ..schemas import UserLogin, Token, UserResponse
from ..auth import verify_password, create_access_token, get_current_admin
from ..logger import logger

router = APIRouter(prefix="/api/auth", tags=["Аутентификация"])

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    """
    Вход администратора в систему.
    Возвращает JWT-токен при совпадении логина и пароля.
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

    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Пользователь не имеет прав администратора",
        )

    access_token = create_access_token(data={"sub": user.username})
    logger.info(f"Администратор '{user.username}' успешно вошел в систему")
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(admin: User = Depends(get_current_admin)):
    """Проверка валидности текущего токена и получение профиля администратора"""
    return admin
