import uuid
from pathlib import Path
import aiofiles
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status

from ..auth import get_current_admin, get_current_user
from ..models import User
from ..config import UPLOAD_DIR
from ..schemas import FileUploadResponse
from ..logger import logger

router = APIRouter(prefix="/api/upload", tags=["Загрузка медиа"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif"}
MAX_FILE_SIZE = 10 * 1024 * 1024 # 10 MB

AVATARS_DIR = UPLOAD_DIR.parent / "avatars"
AVATARS_DIR.mkdir(parents=True, exist_ok=True)

@router.post("", response_model=FileUploadResponse)
async def upload_product_photo(
    file: UploadFile = File(...),
    admin: User = Depends(get_current_admin)
):
    """
    Загрузка фотографии товара на сервер.
    - Проверяет допустимые форматы (.jpg, .png, .webp);
    - Генерирует уникальное имя файла с UUID;
    - Сохраняет файл в директорию backend/uploads/products/;
    - Возвращает относительный URL для хранения в базе данных PostgreSQL.
    """
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Недопустимый формат файла {ext}. Разрешены: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Уникальное имя файла
    filename = f"{uuid.uuid4().hex}{ext}"
    target_path = UPLOAD_DIR / filename

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Размер файла превышает 10 МБ",
        )

    async with aiofiles.open(target_path, "wb") as f:
        await f.write(content)

    url_path = f"/uploads/products/{filename}"
    logger.info(f"Администратор '{admin.username}' успешно загрузил фотографию: {filename} ({len(content)} байт)")

    return FileUploadResponse(url=url_path, filename=filename)

@router.post("/avatar", response_model=FileUploadResponse)
async def upload_user_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Загрузка аватара пользователя.
    """
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Недопустимый формат файла {ext}. Разрешены: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    filename = f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    target_path = AVATARS_DIR / filename

    content = await file.read()
    if len(content) > 5 * 1024 * 1024: # 5 MB max for avatar
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Размер аватара превышает 5 МБ",
        )

    async with aiofiles.open(target_path, "wb") as f:
        await f.write(content)

    url_path = f"/uploads/avatars/{filename}"
    logger.info(f"Пользователь '{current_user.username}' загрузил аватар: {filename}")

    return FileUploadResponse(url=url_path, filename=filename)
