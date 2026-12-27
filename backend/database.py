from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from .config import DATABASE_URL, FALLBACK_SQLITE_URL, is_in_docker
from .logger import logger

Base = declarative_base()


def mask_database_url(url: str) -> str:
    """Маскирует пароль в строке подключения БД перед выводом в логи."""
    if "@" not in url:
        return url
    prefix, suffix = url.rsplit("@", 1)
    if "://" in prefix:
        proto, userpass = prefix.split("://", 1)
        user = userpass.split(":", 1)[0] if ":" in userpass else userpass
        return f"{proto}://{user}:***@{suffix}"
    return f"***@{suffix}"


target_url = DATABASE_URL
logger.info(f"Инициализация подключения к БД: {mask_database_url(target_url)}")

try:
    engine = create_async_engine(target_url, echo=False)
except Exception as e:
    if is_in_docker:
        logger.error(
            f"Не удалось инициализировать движок PostgreSQL в Docker ({mask_database_url(target_url)}): {e}"
        )
        raise
    logger.warning(
        f"Не удалось инициализировать движок для {mask_database_url(target_url)}: {e}. "
        "Используем локальный SQLite fallback."
    )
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


async def _ensure_column(conn, table: str, col: str, col_type: str) -> None:
    """Безопасно добавляет недостающую колонку без поломки внешней транзакции."""
    dialect = conn.dialect.name
    if dialect == "postgresql":
        await conn.execute(text(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {col} {col_type}"))
        return

    # SQLite не поддерживает ADD COLUMN IF NOT EXISTS; используем savepoint
    try:
        async with conn.begin_nested():
            await conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}"))
    except Exception:
        pass


async def _apply_schema_and_migrations(target_engine) -> None:
    async with target_engine.begin() as conn:
        if conn.dialect.name == "postgresql":
            # Предотвращаем гонки DDL при старте нескольких uvicorn-воркеров
            await conn.execute(text("SELECT pg_advisory_xact_lock(92837461)"))

        await conn.run_sync(Base.metadata.create_all)

        for col, col_type in [
            ("avatar_url", "VARCHAR(500)"),
            ("phone", "VARCHAR(50)"),
            ("city", "VARCHAR(100)"),
            ("address", "TEXT"),
            ("token_version", "INTEGER DEFAULT 0 NOT NULL"),
        ]:
            await _ensure_column(conn, "users", col, col_type)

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
            ("options_json", "TEXT"),
        ]:
            await _ensure_column(conn, "products", col, col_type)

        await _ensure_column(conn, "orders", "user_id", "INTEGER")


async def init_db():
    """Создание таблиц и применение безопасных миграций при запуске приложения"""
    global engine, AsyncSessionLocal, target_url
    try:
        await _apply_schema_and_migrations(engine)
        logger.info(f"База данных успешно подключена ({mask_database_url(target_url)})")
    except Exception as e:
        if is_in_docker:
            logger.error(
                f"Критическая ошибка подключения к PostgreSQL в Docker ({mask_database_url(DATABASE_URL)}): {e}"
            )
            raise
        logger.warning(
            f"Ошибка подключения к {mask_database_url(DATABASE_URL)} ({e}). "
            "Переключаемся на локальную базу SQLite..."
        )
        target_url = FALLBACK_SQLITE_URL
        engine = create_async_engine(target_url, echo=False)
        AsyncSessionLocal = async_sessionmaker(
            bind=engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autocommit=False,
            autoflush=False,
        )
        await _apply_schema_and_migrations(engine)
        logger.info(f"Локальная база данных SQLite успешно инициализирована ({mask_database_url(target_url)})")
