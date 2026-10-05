import os
import urllib.parse
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Загрузка переменных окружения из .env файла
load_dotenv(BASE_DIR / ".env")

# 1. База данных PostgreSQL (умное определение хоста и безопасное экранирование пароля)
pg_user = os.getenv("POSTGRES_USER")
pg_password = os.getenv("POSTGRES_PASSWORD")
pg_db = os.getenv("POSTGRES_DB")
pg_host = os.getenv("POSTGRES_HOST")
pg_port = os.getenv("POSTGRES_PORT", "5432")

# Проверка: запущен ли бэкенд внутри Docker контейнера
is_in_docker = os.path.exists("/.dockerenv") or pg_host == "postgres" or os.getenv("IS_DOCKER", "").lower() == "true"

if pg_user and pg_password and pg_db:
    # Безопасно экранируем спецсимволы в пароле (@, /, :, !, etc.), чтобы не ломался парсер URL
    encoded_pass = urllib.parse.quote_plus(pg_password)
    target_host = pg_host or ("postgres" if is_in_docker else "localhost")
    DATABASE_URL = f"postgresql+asyncpg://{pg_user}:{encoded_pass}@{target_host}:{pg_port}/{pg_db}"
elif os.getenv("DATABASE_URL"):
    raw_url = os.getenv("DATABASE_URL")
    if is_in_docker and "@localhost:" in raw_url:
        raw_url = raw_url.replace("@localhost:", "@postgres:")
    elif is_in_docker and "@127.0.0.1:" in raw_url:
        raw_url = raw_url.replace("@127.0.0.1:", "@postgres:")
    DATABASE_URL = raw_url
else:
    target_host = "postgres" if is_in_docker else "localhost"
    DATABASE_URL = f"postgresql+asyncpg://postgres:postgres@{target_host}:5432/arustone"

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
