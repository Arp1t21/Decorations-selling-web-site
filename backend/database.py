from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from .config import DATABASE_URL, FALLBACK_SQLITE_URL, is_in_docker
from .logger import logger

Base = declarative_base()

# Пробуем инициализировать движок PostgreSQL
target_url = DATABASE_URL
safe_log_url = target_url
if "@" in safe_log_url:
    prefix, suffix = safe_log_url.rsplit("@", 1)
    if "://" in prefix:
        proto, userpass = prefix.split("://", 1)
        user = userpass.split(":")[0] if ":" in userpass else userpass
        safe_log_url = f"{proto}://{user}:***@{suffix}"
logger.info(f"Инициализация подключения к БД: {safe_log_url}")

try:
    engine = create_async_engine(target_url, echo=False)
except Exception as e:
    if is_in_docker:
        logger.error(f"Не удалось инициализировать движок PostgreSQL в Docker ({safe_log_url}): {e}")
        raise e
    logger.warning(f"Не удалось инициализировать движок для {safe_log_url}: {e}. Используем локальный SQLite fallback.")
    target_url = FALLBACK_SQLITE_URL
    engine = create_async_engine(target_url, echo=False)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

async def get_db():
    """Зависимость FastAPI для получения асинхронной сессии БД"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

async def init_db():
    """Создание таблиц в базе данных при запуске приложения"""
    global engine, AsyncSessionLocal
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            # Безопасное добавление новых колонок для существующих таблиц
            for col, col_type in [
                ("avatar_url", "VARCHAR(500)"),
                ("phone", "VARCHAR(50)"),
                ("city", "VARCHAR(100)"),
                ("address", "TEXT"),
            ]:
                try:
                    await conn.execute(text(f"ALTER TABLE users ADD COLUMN IF NOT EXISTS {col} {col_type}"))
                except Exception:
                    try:
                        await conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} {col_type}"))
                    except Exception:
                        pass

            for col, col_type in [
                ("images_json", "TEXT"),
                ("expected_date", "VARCHAR(50)"),
                ("material", "VARCHAR(200)"),
                ("weight", "VARCHAR(100)"),
                ("length", "VARCHAR(100)"),
                ("size", "VARCHAR(100)"),
                ("extra_details", "TEXT"),
                ("old_price", "INTEGER"),
                ("discount_percent", "INTEGER"),
            ]:
                try:
                    await conn.execute(text(f"ALTER TABLE products ADD COLUMN IF NOT EXISTS {col} {col_type}"))
                except Exception:
                    try:
                        await conn.execute(text(f"ALTER TABLE products ADD COLUMN {col} {col_type}"))
                    except Exception:
                        pass
        logger.info(f"База данных успешно подключена ({target_url})")
    except Exception as e:
        if is_in_docker:
            logger.error(f"Критическая ошибка подключения к PostgreSQL в Docker: {DATABASE_URL} ({e}).")
            raise e
        logger.warning(f"Ошибка подключения к {DATABASE_URL} ({e}). Переключаемся на локальную базу {FALLBACK_SQLITE_URL}...")
        engine = create_async_engine(FALLBACK_SQLITE_URL, echo=False)
        AsyncSessionLocal = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Локальная база данных SQLite успешно создана и инициализирована")
