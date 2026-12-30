from io import BytesIO
from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError

from ..auth import get_current_admin, get_current_user, rate_limit
from ..config import AVATARS_DIR, UPLOAD_DIR
from ..logger import logger
from ..models import User
from ..schemas import FileUploadResponse

router = APIRouter(prefix="/api/upload", tags=["Загрузка медиа"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}
FORMAT_BY_PIL = {
    "JPEG": ("JPEG", ".jpg"),
    "PNG": ("PNG", ".png"),
    "WEBP": ("WEBP", ".webp"),
    "GIF": ("GIF", ".gif"),
}

MAX_PRODUCT_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024    # 5 MB
CHUNK_SIZE = 64 * 1024                    # 64 KB
PRODUCT_MAX_DIMENSION = 2000
AVATAR_MAX_DIMENSION = 800

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
AVATARS_DIR.mkdir(parents=True, exist_ok=True)


async def _read_limited_upload(
    file: UploadFile,
    max_bytes: int,
    limit_label: str,
) -> bytes:
    """Read uploaded stream in chunks and reject payloads exceeding max_bytes."""
    chunks = []
    total = 0
    while True:
        chunk = await file.read(CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Размер файла превышает {limit_label}",
            )
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Загружен пустой файл",
        )
    return data


def _sanitize_and_save_image(
    raw_bytes: bytes,
    target_dir: Path,
    filename_stem: str,
    max_dimension: int,
) -> tuple[str, int]:
    """Verify real image signature via Pillow, strip EXIF/metadata, resize and re-encode."""
    try:
        with Image.open(BytesIO(raw_bytes)) as probe:
            img_format = (probe.format or "").upper()
            probe.verify()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Файл поврежден или не является корректным изображением",
        )

    if img_format not in ALLOWED_PIL_FORMATS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Недопустимый формат изображения. Разрешены: JPG, PNG, WEBP, GIF",
        )

    save_format, canonical_ext = FORMAT_BY_PIL[img_format]
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{filename_stem}{canonical_ext}"
    target_path = target_dir / filename

    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            transposed = ImageOps.exif_transpose(img)
            transposed.thumbnail(
                (max_dimension, max_dimension),
                Image.Resampling.LANCZOS,
            )

            output = BytesIO()
            save_kwargs = {}
            if save_format == "JPEG":
                if transposed.mode not in ("RGB", "L"):
                    transposed = transposed.convert("RGB")
                save_kwargs = {"quality": 88, "optimize": True}
            elif save_format == "WEBP":
                if transposed.mode not in ("RGB", "RGBA"):
                    transposed = transposed.convert("RGBA")
                save_kwargs = {"quality": 88}
            elif save_format == "PNG":
                save_kwargs = {"optimize": True}

            transposed.save(output, format=save_format, **save_kwargs)
            clean_bytes = output.getvalue()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не удалось обработать изображение",
        )

    target_path.write_bytes(clean_bytes)
    return filename, len(clean_bytes)


def _validate_extension(file: UploadFile) -> str:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Недопустимый формат файла {ext or '(без расширения)'}. "
                f"Разрешены: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
            ),
        )
    return ext


@router.post("", response_model=FileUploadResponse)
async def upload_product_photo(
    file: UploadFile = File(...),
    admin: User = Depends(get_current_admin),
):
    """
    Загрузка фотографии товара на сервер.
    Проверяет реальную сигнатуру изображения, удаляет EXIF и перекодирует файл.
    """
    _validate_extension(file)
    raw_bytes = await _read_limited_upload(file, MAX_PRODUCT_FILE_SIZE, "10 МБ")

    filename, saved_size = _sanitize_and_save_image(
        raw_bytes=raw_bytes,
        target_dir=UPLOAD_DIR,
        filename_stem=uuid.uuid4().hex,
        max_dimension=PRODUCT_MAX_DIMENSION,
    )

    url_path = f"/uploads/products/{filename}"
    logger.info(
        f"Администратор '{admin.username}' успешно загрузил фотографию: "
        f"{filename} ({saved_size} байт)"
    )
    return FileUploadResponse(url=url_path, filename=filename)


@router.post(
    "/avatar",
    response_model=FileUploadResponse,
    dependencies=[Depends(rate_limit("avatar_upload", max_requests=10, window_seconds=600))],
)
async def upload_user_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Загрузка аватара пользователя с проверкой сигнатуры и удалением метаданных.
    """
    _validate_extension(file)
    raw_bytes = await _read_limited_upload(file, MAX_AVATAR_FILE_SIZE, "5 МБ")

    filename, saved_size = _sanitize_and_save_image(
        raw_bytes=raw_bytes,
        target_dir=AVATARS_DIR,
        filename_stem=f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}",
        max_dimension=AVATAR_MAX_DIMENSION,
    )

    url_path = f"/uploads/avatars/{filename}"
    logger.info(
        f"Пользователь '{current_user.username}' загрузил аватар: "
        f"{filename} ({saved_size} байт)"
    )
    return FileUploadResponse(url=url_path, filename=filename)
