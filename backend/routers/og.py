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


def _product_price(product: Product) -> tuple[int, str]:
    # изделия «только в комплекте» отдельно не продаются — их цену не учитываем
    options = [o for o in product.options if not o.get("set_only")]
    set_opt = next((o for o in options if o["label"] == "Комплект"), None)
    if set_opt:
        return set_opt["price"], _price(set_opt["price"])
    if len(options) > 1:
        price = min(o["price"] for o in options)
        return price, "от " + _price(price)
    return product.price, _price(product.price)


_TRANSLIT = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "y",
    "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f",
    "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
    "ә": "a", "ғ": "g", "қ": "k", "ң": "n", "ө": "o", "ұ": "u", "ү": "u", "һ": "h", "і": "i",
}


def product_path(product_id: int, name: str) -> str:
    """Тот же красивый адрес, что строит сайт: /jewelry/kolye-iz-granata-12."""
    import re

    text = "".join(_TRANSLIT.get(ch, ch) for ch in (name or "").lower().replace("ье", "ye"))
    slug = "-".join(re.sub(r"[^a-z0-9]+", "-", text).strip("-").split("-")[:8])
    return f"/jewelry/{slug + '-' if slug else ''}{product_id}"


@router.get("/product/{product_id}", response_class=HTMLResponse, include_in_schema=False)
async def product_preview(product_id: int, db: AsyncSession = Depends(get_db)):
    product = (await db.execute(select(Product).where(Product.id == product_id))).scalars().first()
    if product is None:
        return HTMLResponse(
            _page("Aru Stone — украшения ручной работы в Астане",
                  "Украшения ручной работы из камней и жемчуга. Шоурум в Астане, доставка по Казахстану.",
                  f"{SITE}/catalog", f"{SITE}/logo-512.png"),
            status_code=404,
        )
    url = f"{SITE}{product_path(product_id, product.name)}"
    price, price_text = _product_price(product)
    parts = [price_text, product.material, _short(product.description)]
    description = " · ".join(p for p in parts[:2] if p) + (". " + parts[2] if parts[2] else "")
    title = f"{product.name} — Aru Stone"
    return HTMLResponse(
        _page(title, description, url, _abs_image(product.image), price),
        headers={"Cache-Control": "public, max-age=600"},
    )


# ── Готовый HTML страницы товара для поисковиков ────────────────────────────
# Nginx вставляет эти фрагменты в index.html (SSI) для адресов /product/N: заголовок,
# описание, цена и разметка Product видны сразу, без выполнения скриптов.

_STORE_LD = (
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"JewelryStore",'
    '"name":"Aru Stone","url":"https://aru-stone.kz/","logo":"https://aru-stone.kz/logo-512.png",'
    '"telephone":"+7 775 999 91 52","address":{"@type":"PostalAddress","streetAddress":"проспект Сарыарка, 4",'
    '"addressLocality":"Астана","addressCountry":"KZ"}}</script>'
)


def _default_head() -> str:
    e = lambda s: html.escape(s, quote=True)  # noqa: E731
    title = "Украшения ручной работы в Астане — Aru Stone"
    desc = "Украшения ручной работы из камней и жемчуга в Астане. Шоурум Aru Stone, доставка по Казахстану."
    return (
        f"<title>{e(title)}</title><meta name=\"description\" content=\"{e(desc)}\">"
        f'<meta property="og:title" content="{e(title)}"><meta property="og:image" content="{SITE}/logo-512.png">'
        + _STORE_LD
    )


async def _find(db: AsyncSession, product_id: int) -> Product | None:
    return (await db.execute(select(Product).where(Product.id == product_id))).scalars().first()


@router.get("/head/product/{product_id}", response_class=HTMLResponse, include_in_schema=False)
async def product_head(product_id: int, db: AsyncSession = Depends(get_db)):
    product = await _find(db, product_id)
    if product is None:
        return HTMLResponse(_default_head())
    import json

    e = lambda s: html.escape(s or "", quote=True)  # noqa: E731
    url = f"{SITE}{product_path(product_id, product.name)}"
    price, price_text = _product_price(product)
    title = f"{product.name} — купить в Астане | Aru Stone"
    desc = f"{product.name}. {price_text}. " + _short(product.description, 140)
    images = [_abs_image(src) for src in (product.images or [product.image])][:6]
    ld = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "description": _short(product.description, 500),
        "image": images,
        "brand": {"@type": "Brand", "name": "Aru Stone"},
        "category": product.category,
        "material": product.material or None,
        "url": url,
        "offers": {
            "@type": "Offer",
            "price": price,
            "priceCurrency": "KZT",
            "availability": "https://schema.org/InStock" if product.in_stock else "https://schema.org/OutOfStock",
            "url": url,
            "seller": {"@type": "Organization", "name": "Aru Stone"},
        },
    }
    ld = {k: v for k, v in ld.items() if v}
    head = (
        f"<title>{e(title)}</title>"
        f'<meta name="description" content="{e(desc)}">'
        f'<link rel="canonical" href="{e(url)}">'
        '<meta property="og:type" content="product">'
        f'<meta property="og:title" content="{e(product.name)} — Aru Stone">'
        f'<meta property="og:description" content="{e(desc)}">'
        f'<meta property="og:url" content="{e(url)}">'
        f'<meta property="og:image" content="{e(images[0] if images else SITE + "/logo-512.png")}">'
        f'<meta property="product:price:amount" content="{price}"><meta property="product:price:currency" content="KZT">'
        '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>"
        + _STORE_LD
    )
    return HTMLResponse(head, headers={"Cache-Control": "public, max-age=300"})


@router.get("/body/product/{product_id}", response_class=HTMLResponse, include_in_schema=False)
async def product_body(product_id: int, db: AsyncSession = Depends(get_db)):
    product = await _find(db, product_id)
    e = lambda s: html.escape(s or "", quote=True)  # noqa: E731
    if product is None:
        return HTMLResponse('<main><h1>Aru Stone — украшения ручной работы в Астане</h1><p><a href="/catalog">Каталог украшений</a></p></main>')
    _, price_text = _product_price(product)
    paras = "".join(f"<p>{e(line.lstrip('•· ').strip())}</p>" for line in (product.description or "").splitlines() if line.strip())
    img = _abs_image(product.image)
    body = (
        '<main style="max-width:44rem;margin:4rem auto;padding:0 1.5rem;font-family:Georgia,serif;color:#211c18">'
        f'<p><a href="/">Aru Stone</a> · <a href="/catalog?category={e(product.category)}">{e(product.category.capitalize())}</a></p>'
        f"<h1>{e(product.name)}</h1><p><strong>{e(price_text)}</strong></p>"
        + (f"<p>{e(product.material)}</p>" if product.material else "")
        + f'<img src="{e(img)}" alt="{e(product.name)}" width="600" style="max-width:100%;height:auto">'
        + paras
        + '<p>Заказ — на сайте или в WhatsApp: <a href="tel:+77759999152">+7 (775) 999-91-52</a>. Оплата через Kaspi.kz.</p></main>'
    )
    return HTMLResponse(body, headers={"Cache-Control": "public, max-age=300"})
