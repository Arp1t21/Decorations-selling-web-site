"""Адреса украшений на сайте: /jewelry/komplekt-iz-granata-kollektsiya-shanyrak.

Адрес строится из названия латиницей (казахские буквы тоже). Та же функция есть на сайте
(frontend/src/utils/productUrl.js) — их нужно менять вместе.
"""
import re

_TRANSLIT = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "y",
    "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f",
    "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
    "ә": "a", "ғ": "g", "қ": "k", "ң": "n", "ө": "o", "ұ": "u", "ү": "u", "һ": "h", "і": "i",
}


def slugify(name: str) -> str:
    text = "".join(_TRANSLIT.get(ch, ch) for ch in (name or "").lower().replace("ье", "ye"))
    return "-".join(re.sub(r"[^a-z0-9]+", "-", text).strip("-").split("-")[:8])


def product_path(name: str) -> str:
    return f"/jewelry/{slugify(name)}"


async def resolve_product(db, key: str):
    """Изделие по адресу: по названию, по номеру (старые ссылки /product/12) или по «название-12»."""
    from sqlalchemy.future import select
    from .models import Product

    key = (key or "").strip().lower()
    if key.isdigit():
        return (await db.execute(select(Product).where(Product.id == int(key)))).scalars().first()
    rows = (await db.execute(select(Product.id, Product.name).order_by(Product.id))).all()
    match = next((pid for pid, name in rows if slugify(name) == key), None)
    if match is None:
        m = re.search(r"-(\d+)$", key)  # ссылки первого варианта: название-номер
        if m and any(pid == int(m.group(1)) for pid, _ in rows):
            match = int(m.group(1))
    if match is None:
        return None
    return (await db.execute(select(Product).where(Product.id == match))).scalars().first()
