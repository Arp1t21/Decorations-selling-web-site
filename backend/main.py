import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from .config import BASE_DIR, DEFAULT_SECRET_KEY, ENV, SECRET_KEY, UPLOAD_DIR
from . import database
from .seed import seed_data
from . import notify_settings
from .auth import load_signing_key
from .logger import logger
from .routers import auth, products, upload, orders, payments, settings, og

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
        await notify_settings.load(session)
        await load_signing_key(session)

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
app.include_router(settings.router)
app.include_router(og.router)

@app.get("/api/health", tags=["Система"])
async def health_check():
    """Проверка работоспособности бэкенда"""
    return {
        "status": "ok",
        "service": "ARU STONE Backend API",
        "version": "1.0.0"
    }

@app.get("/api/sitemap.xml", include_in_schema=False)
async def sitemap():
    """Карта сайта для поисковиков: главные страницы и все украшения из базы."""
    from fastapi import Response
    from sqlalchemy.future import select
    from urllib.parse import quote
    from xml.sax.saxutils import escape
    from .models import Product

    base = (os.getenv("PUBLIC_SITE_URL") or "https://aru-stone.kz").rstrip("/")
    urls = [("/", "1.0"), ("/catalog", "0.9"), ("/catalog?category=КОЛЬЕ", "0.8"),
            ("/catalog?category=СЕРЬГИ", "0.8"), ("/catalog?category=КОЛЬЦА", "0.8"),
            ("/catalog?category=КОМПЛЕКТЫ", "0.8"), ("/catalog?category=СОТУАРЫ", "0.7"), ("/catalog?category=БРАСЛЕТЫ", "0.7"),
            ("/catalog?category=ПОДВЕСКИ", "0.7"), ("/catalog?category=КОЛЬЕ-СЕРДЦА", "0.7"), ("/catalog?category=АУТЛЕТ", "0.7"),
            ("/catalog?category=СЕРТИФИКАТЫ", "0.6"),
            ("/about", "0.6"), ("/delivery", "0.4")]
    async with database.AsyncSessionLocal() as db:
        from .routers.og import product_path

        result = await db.execute(select(Product.id, Product.category, Product.name))
        for pid, category, name in result.all():
            if category in ("КАФФЫ",):
                continue
            urls.append((product_path(pid, name), "0.7"))
    body = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for path, prio in urls:
        body.append(f"  <url><loc>{escape(base + quote(path, safe='/?=&'))}</loc><priority>{prio}</priority></url>")
    body.append("</urlset>")
    return Response("\n".join(body), media_type="application/xml")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
