"""Страница-превью для мессенджеров и соцсетей.

WhatsApp, Telegram, Instagram и другие при отправке ссылки не запускают сайт,
а читают метатеги страницы. Nginx отправляет их роботов сюда, и они видят фото,
название и цену именно этого украшения. Обычные посетители получают сам сайт.
"""
import html
import os
import re

from fastapi import APIRouter, Depends
from fastapi.responses import HTMLResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..models import Product

router = APIRouter(prefix="/api/og", tags=["og"])

SITE = (os.getenv("PUBLIC_SITE_URL") or "https://aru-stone.kz").rstrip("/")


def _abs_image(src: str | None) -> str:
    if not src:
        return f"{SITE}/logo-512.png"
    if src.startswith("http"):
        return src
    # для превью — облегчённая копия (~900×1200): мессенджеры не берут слишком тяжёлые картинки
    if re.fullmatch(r"/products/[A-Za-z0-9_-]+\.jpg", src):
        src = src[:-4] + "-card.jpg"
    return f"{SITE}{src}"


def _price(n: int) -> str:
    return f"{n:,}".replace(",", " ") + " ₸"


def _page(title: str, description: str, url: str, image: str, price: int | None = None) -> str:
    e = lambda s: html.escape(s or "", quote=True)  # noqa: E731
    price_tags = (
        f'<meta property="product:price:amount" content="{price}">'
        '<meta property="product:price:currency" content="KZT">'
        if price
        else ""
    )
    return (
        '<!doctype html><html lang="ru"><head><meta charset="utf-8">'
        f"<title>{e(title)}</title>"
        f'<meta name="description" content="{e(description)}">'
        f'<link rel="canonical" href="{e(url)}">'
        '<meta property="og:site_name" content="Aru Stone">'
        '<meta property="og:locale" content="ru_RU">'
        f'<meta property="og:type" content="{"product" if price else "website"}">'
        f'<meta property="og:title" content="{e(title)}">'
        f'<meta property="og:description" content="{e(description)}">'
        f'<meta property="og:url" content="{e(url)}">'
        f'<meta property="og:image" content="{e(image)}">'
        f'<meta property="og:image:secure_url" content="{e(image)}">'
        '<meta property="og:image:type" content="image/jpeg">'
        f'<meta property="og:image:alt" content="{e(title)}">'
        '<meta name="twitter:card" content="summary_large_image">'
        f"{price_tags}"
        "</head><body>"
        f'<h1>{e(title)}</h1><p>{e(description)}</p><p><a href="{e(url)}">Открыть на сайте Aru Stone</a></p>'
        "</body></html>"
    )


def _short(text: str | None, limit: int = 180) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(",.;:—- ")
    return cut + "…"


@router.get("/product/{product_id}", response_class=HTMLResponse, include_in_schema=False)
async def product_preview(product_id: int, db: AsyncSession = Depends(get_db)):
    url = f"{SITE}/product/{product_id}"
    product = (await db.execute(select(Product).where(Product.id == product_id))).scalars().first()
    if product is None:
        return HTMLResponse(
            _page("Aru Stone — украшения ручной работы в Астане",
                  "Украшения ручной работы из натуральных камней. Шоурум в Астане, доставка по Казахстану.",
                  f"{SITE}/catalog", f"{SITE}/logo-512.png"),
            status_code=404,
        )
    options = product.options
    set_opt = next((o for o in options if o["label"] == "Комплект"), None)
    if set_opt:
        price, price_text = set_opt["price"], _price(set_opt["price"])
    elif len(options) > 1:
        price = min(o["price"] for o in options)
        price_text = "от " + _price(price)
    else:
        price, price_text = product.price, _price(product.price)
    parts = [price_text, product.material, _short(product.description)]
    description = " · ".join(p for p in parts[:2] if p) + (". " + parts[2] if parts[2] else "")
    title = f"{product.name} — Aru Stone"
    return HTMLResponse(
        _page(title, description, url, _abs_image(product.image), price),
        headers={"Cache-Control": "public, max-age=600"},
    )
