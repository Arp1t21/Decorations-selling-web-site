import os
import urllib.parse
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Загрузка переменных окружения из .env файла (если существует)
load_dotenv(BASE_DIR / ".env")

# Проверка: запущен ли бэкенд внутри Docker контейнера
is_in_docker = (
    os.path.exists("/.dockerenv")
    or os.getenv("IS_DOCKER", "").lower() == "true"
)
ENV = os.getenv("ENV", "production" if is_in_docker else "development").lower()

# 1. База данных PostgreSQL (умное определение хоста и безопасное экранирование пароля)
pg_user = os.getenv("POSTGRES_USER")
pg_password = os.getenv("POSTGRES_PASSWORD")
pg_db = os.getenv("POSTGRES_DB")
pg_host = os.getenv("POSTGRES_HOST")
pg_port = os.getenv("POSTGRES_PORT", "5432")

if pg_user and pg_password and pg_db:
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

def _env_or_default(name: str, default: str) -> str:
    val = os.getenv(name)
    if val is None:
        return default
    cleaned = val.strip()
    return cleaned if cleaned else default


# 2. Настройки безопасности JWT и авторизации администратора
DEFAULT_SECRET_KEY = "aru-stone-secret-jwt-key-2026-production-super-secure"
SECRET_KEY = _env_or_default("SECRET_KEY", DEFAULT_SECRET_KEY)
ALGORITHM = _env_or_default("ALGORITHM", "HS256")
try:
    ACCESS_TOKEN_EXPIRE_MINUTES = int(_env_or_default("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24)))
except ValueError:
    ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 часа

# 3. Дефолтный администратор (инициализируется при первом запуске)
ADMIN_USERNAME = _env_or_default("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = _env_or_default("ADMIN_PASSWORD", "admin123")
ADMIN_EMAIL = _env_or_default("ADMIN_EMAIL", "admin@arustone.kz")

# 4. Уведомления (Telegram)
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "").strip()

# 5. Пути к хранилищу фотографий и логов
UPLOAD_ROOT = BASE_DIR / "uploads"
UPLOAD_DIR = UPLOAD_ROOT / "products"
AVATARS_DIR = UPLOAD_ROOT / "avatars"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
AVATARS_DIR.mkdir(parents=True, exist_ok=True)

LOGS_DIR = BASE_DIR / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE_PATH = LOGS_DIR / "app.log"
