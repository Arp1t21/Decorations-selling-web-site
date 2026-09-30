import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Загрузка переменных окружения из .env файла
load_dotenv(BASE_DIR / ".env")

# 1. База данных PostgreSQL (по умолчанию для сервера)
# Пример для продакшн сервера: postgresql+asyncpg://arustone:secretpassword@localhost:5432/arustone_db
DATABASE_URL = (
    os.getenv("DATABASE_URL")
    or os.getenv("aru_stone_none")
    or "postgresql+asyncpg://postgres:postgres@localhost:5432/arustone"
)

# Режим резервной локальной БД (SQLite) если локальный PostgreSQL не запущен
FALLBACK_SQLITE_URL = f"sqlite+aiosqlite:///{BASE_DIR / 'arustone.db'}"

# 2. Настройки безопасности JWT и авторизации администратора
SECRET_KEY = os.getenv("SECRET_KEY", "aru-stone-secret-jwt-key-2026-production-super-secure")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60 * 24)) # 24 часа

# 3. Дефолтный администратор (инициализируется при первом запуске)
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@arustone.kz")

# 4. Пути к хранилищу фотографий и логов (ответ на вопрос 4)
# Фотографии сохраняются в backend/uploads/products
UPLOAD_DIR = BASE_DIR / "uploads" / "products"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Логи сохраняются в backend/logs/
LOGS_DIR = BASE_DIR / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE_PATH = LOGS_DIR / "app.log"
