import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from .config import BASE_DIR, DEFAULT_SECRET_KEY, ENV, SECRET_KEY, UPLOAD_DIR
from . import database
from .seed import seed_data
from .logger import logger
from .routers import auth, products, upload, orders, payments

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Действия при запуске сервера
    logger.info("Запуск сервера ARU STONE Backend API...")
    if ENV == "production" and SECRET_KEY == DEFAULT_SECRET_KEY:
        logger.warning(
            "ВНИМАНИЕ: Используется SECRET_KEY по умолчанию в production! "
            "Обязательно задайте уникальный SECRET_KEY в .env."
        )
    await database.init_db()

    # Заполнение базы начальными данными (админ и товары)
    async with database.AsyncSessionLocal() as session:
        await seed_data(session)

    yield

    # Действия при остановке сервера
    logger.info("Остановка сервера ARU STONE Backend API...")

app = FastAPI(
    title="ARU STONE API",
    description="Бэкенд-сервис интернет-магазина украшений ручной работы ARU STONE (Python + PostgreSQL)",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Разрешаем CORS для запросов с фронтенда (поддержка IP сервера, домена и localhost)
cors_env = os.getenv("CORS_ORIGINS", "")
allowed_origins = [orig.strip() for orig in cors_env.split(",") if orig.strip()] if cors_env else [
    "http://83.141.102.31",
    "https://83.141.102.31",
    "http://aru-stone.kz",
    "https://aru-stone.kz",
    "http://www.aru-stone.kz",
    "https://www.aru-stone.kz",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
]

class SafeStaticFiles(StaticFiles):
    async def get_response(self, path: str, scope):
        response = await super().get_response(path, scope)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|83\.141\.102\.31|([a-z0-9-]+\.)?aru-stone\.kz)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Раздача загруженных фотографий товаров (uploads/products) и аватаров (uploads/avatars)
uploads_root = BASE_DIR / "uploads"
uploads_root.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", SafeStaticFiles(directory=str(uploads_root)), name="uploads")

# Подключение маршрутов
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(upload.router)
app.include_router(orders.router)
app.include_router(payments.router)

@app.get("/api/health", tags=["Система"])
async def health_check():
    """Проверка работоспособности бэкенда"""
    return {
        "status": "ok",
        "service": "ARU STONE Backend API",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
