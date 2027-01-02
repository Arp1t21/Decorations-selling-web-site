from pathlib import Path
from typing import List, Optional, Set, Tuple

import time

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import TypeAdapter
from sqlalchemy import or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..auth import get_current_admin
from ..config import UPLOAD_DIR, UPLOAD_ROOT
from ..database import get_db
from ..logger import logger
from ..models import Product, User
from ..schemas import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["Товары"])

# Каталог открывает каждый посетитель на каждой странице, а меняется он редко.
# Готовый ответ держим в памяти; любое изменение товара из админки сбрасывает его сразу,
# а на всякий случай он обновляется не реже чем раз в 30 секунд.
_LIST_TTL = 30.0
_list_cache: dict[tuple, tuple[float, bytes]] = {}
_list_adapter = TypeAdapter(List[ProductResponse])


def invalidate_products_cache() -> None:
    _list_cache.clear()

DEFAULT_FALLBACK_IMAGE = (
    "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop"
)


def _normalize_discount(
    price: int,
    old_price: Optional[int],
    discount_percent: Optional[int],
    explicit_fields: Set[str],
) -> Tuple[Optional[int], Optional[int]]:
    """Keep old_price and discount_percent mathematically consistent without ZeroDivisionError."""
    if discount_percent is not None and discount_percent <= 0:
        return None, None
    if "old_price" in explicit_fields and old_price is None and (
        discount_percent is None or "discount_percent" not in explicit_fields
    ):
        return None, None
    if "discount_percent" in explicit_fields and discount_percent is None and "old_price" not in explicit_fields:
        return None, None

    if old_price is not None and old_price <= price:
        # Clear stale discount if price grew past old_price (unless discount_percent was explicitly given)
        if "discount_percent" in explicit_fields and discount_percent and discount_percent < 100:
            computed_old = int(round(price / (1.0 - discount_percent / 100.0)))
            return computed_old, discount_percent
        return None, None

    if old_price is not None and old_price > price:
        computed_pct = max(1, min(99, int(round((1.0 - price / old_price) * 100))))
        if (
            discount_percent is None
            or ("old_price" in explicit_fields and "discount_percent" not in explicit_fields)
            or ("price" in explicit_fields and "discount_percent" not in explicit_fields)
        ):
            return old_price, computed_pct
        return old_price, min(99, max(1, discount_percent))

    if discount_percent is not None and 0 < discount_percent < 100:
        computed_old = int(round(price / (1.0 - discount_percent / 100.0)))
        if computed_old > price:
            return computed_old, discount_percent
        return None, None

    return None, None


SET_LABEL = "Комплект"


def _set_option_price(product: Product) -> Optional[int]:
    return next((o["price"] for o in product.options if o["label"] == SET_LABEL), None)


def _sync_set_price(product: Product, previous_price: Optional[int] = None) -> None:
    """
    Цена комплекта хранится и у товара, и у варианта «Комплект». Держим их равными, иначе после
    скидки в каталоге будет одна цена, а в корзине другая. Главнее то, что изменили; если
    изменили и то и другое — цена товара.
    """
    set_price = _set_option_price(product)
    if set_price is None or set_price == product.price:
        return
    if previous_price is not None and product.price == previous_price:
        product.price = set_price
        return
    product.options = [{**o, "price": product.price} if o["label"] == SET_LABEL else o for o in product.options]


def _collect_local_product_urls(product: Product) -> Set[str]:
    urls: Set[str] = set()
    if product.image and product.image.startswith("/uploads/products/"):
        urls.add(product.image)
    for img in product.images:
        if isinstance(img, str) and img.startswith("/uploads/products/"):
            urls.add(img)
    return urls


async def _cleanup_orphan_product_files(
    db: AsyncSession,
    candidate_urls: Set[str],
) -> None:
    if not candidate_urls:
        return

    res = await db.execute(select(Product.image, Product.images_json))
    still_referenced: Set[str] = set()
    for row_image, row_images_json in res.all():
        if row_image and row_image in candidate_urls:
            still_referenced.add(row_image)
        if row_images_json:
            for url in candidate_urls:
                if url in row_images_json:
                    still_referenced.add(url)

    for orphan_url in candidate_urls - still_referenced:
        filename = Path(orphan_url).name
        target = (UPLOAD_DIR / filename).resolve()
        try:
            if target.is_relative_to(UPLOAD_ROOT.resolve()) and target.is_file():
                target.unlink()
        except OSError as exc:
            logger.warning(f"Не удалось удалить файл товара '{filename}': {exc}")


@router.get("", response_model=List[ProductResponse])
async def list_products(
    category: Optional[str] = None,
    collection: Optional[str] = None,
    search: Optional[str] = None,
    in_stock: Optional[bool] = None,
    sort: Optional[str] = Query(
        default=None,
        description="Сортировка: newest, price_asc, price_desc, discount",
    ),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """
    Получение списка товаров каталога с фильтрацией по категории,
    коллекции, наличию, полнотекстовому поиску и сортировкой.
    """
    query = select(Product)

    if category and category != "Все":
        if category == "СКИДКИ":
            query = query.where(
                or_(
                    Product.category == "СКИДКИ",
                    (Product.old_price.isnot(None)) & (Product.old_price > Product.price),
                    (Product.discount_percent.isnot(None)) & (Product.discount_percent > 0),
                )
            )
        else:
            query = query.where(Product.category == category)

    if collection:
        query = query.where(Product.collection == collection)

    if in_stock is not None:
        query = query.where(Product.in_stock.is_(in_stock))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Product.name.ilike(pattern),
                Product.material.ilike(pattern),
                Product.description.ilike(pattern),
                Product.collection.ilike(pattern),
            )
        )

    if sort == "price_asc":
        query = query.order_by(Product.price.asc(), Product.id.desc())
    elif sort == "price_desc":
        query = query.order_by(Product.price.desc(), Product.id.desc())
    elif sort == "discount":
        query = query.order_by(Product.discount_percent.desc().nulls_last(), Product.id.desc())
    else:
        query = query.order_by(Product.id.desc())

    key = (category, collection, search, in_stock, sort, limit, offset)
    hit = _list_cache.get(key)
    now = time.monotonic()
    if hit and now - hit[0] < _LIST_TTL:
        body = hit[1]
    else:
        query = query.offset(offset).limit(limit)
        result = await db.execute(query)
        body = _list_adapter.dump_json(_list_adapter.validate_python(result.scalars().all(), from_attributes=True))
        if len(_list_cache) > 200:
            _list_cache.clear()
        _list_cache[key] = (now, body)
    return Response(content=body, media_type="application/json")


@router.get("/resolve/{key}", response_model=ProductResponse)
async def resolve_product_by_key(key: str, db: AsyncSession = Depends(get_db)):
    """Изделие по адресу на сайте: по названию (/jewelry/<название>) или по старому номеру."""
    from ..slugs import resolve_product

    product = await resolve_product(db, key)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Изделие не найдено")
    return product


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    """Получение детальной информации о конкретном товаре по ID"""
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalars().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Товар с ID {product_id} не найден",
        )
    return product


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_new_product(
    product_data: ProductCreate,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Создание нового товара в магазине (доступно только администратору).
    Поддерживает список до 10 фотографий и дату поступления.
    """
    data = product_data.model_dump()
    images_list = [img.strip() for img in (data.pop("images", None) or []) if img and img.strip()]

    primary_image = (data.get("image") or "").strip()
    if not primary_image and images_list:
        primary_image = images_list[0]
    elif not primary_image:
        primary_image = DEFAULT_FALLBACK_IMAGE
    data["image"] = primary_image

    if images_list:
        if primary_image not in images_list:
            images_list = [primary_image] + images_list[:9]
    else:
        images_list = [primary_image]

    old_price, discount_percent = _normalize_discount(
        price=data["price"],
        old_price=data.get("old_price"),
        discount_percent=data.get("discount_percent"),
        explicit_fields=set(product_data.model_fields_set),
    )
    data["old_price"] = old_price
    data["discount_percent"] = discount_percent

    new_product = Product(**data)
    new_product.images = images_list[:10]
    _sync_set_price(new_product)

    db.add(new_product)
    await db.commit()
    invalidate_products_cache()
    await db.refresh(new_product)

    logger.info(
        f"Администратор '{admin.username}' создал новый товар: "
        f"{new_product.name} (ID: {new_product.id}, Цена: {new_product.price} ₸)"
    )
    return new_product


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product_params(
    product_id: int,
    product_update: ProductUpdate,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Редактирование параметров товара (доступно только администратору).
    Гарантирует синхронизацию главного фото, галереи и скидки.
    """
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalars().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Товар с ID {product_id} не найден",
        )

    previous_local_urls = _collect_local_product_urls(product)
    explicit_fields = set(product_update.model_fields_set)
    update_dict = product_update.model_dump(exclude_unset=True)
    images_list = update_dict.pop("images", None)

    previous_price = product.price
    for field, value in update_dict.items():
        setattr(product, field, value)
    _sync_set_price(product, previous_price)
    if product.price != previous_price:
        explicit_fields.add("price")

    if images_list is not None:
        cleaned_images = [img.strip() for img in images_list if img and img.strip()][:10]
        if "image" in update_dict and update_dict["image"]:
            chosen_primary = update_dict["image"].strip()
            product.image = chosen_primary
            if not cleaned_images:
                cleaned_images = [chosen_primary]
            elif cleaned_images[0] != chosen_primary:
                cleaned_images = [chosen_primary] + [
                    u for u in cleaned_images if u != chosen_primary
                ]
            product.images = cleaned_images[:10]
        elif cleaned_images:
            product.images = cleaned_images
            product.image = cleaned_images[0]
        elif product.image:
            product.images = [product.image]
        else:
            product.images = []
    elif "image" in update_dict and update_dict["image"]:
        chosen_primary = update_dict["image"].strip()
        product.image = chosen_primary
        existing_gallery = list(product.images)
        if existing_gallery:
            product.images = (
                [chosen_primary]
                + [u for u in existing_gallery[1:] if u != chosen_primary]
            )[:10]
        else:
            product.images = [chosen_primary]

    old_price, discount_percent = _normalize_discount(
        price=product.price,
        old_price=product.old_price,
        discount_percent=product.discount_percent,
        explicit_fields=explicit_fields,
    )
    product.old_price = old_price
    product.discount_percent = discount_percent

    await db.commit()
    invalidate_products_cache()
    await db.refresh(product)

    removed_local_urls = previous_local_urls - _collect_local_product_urls(product)
    if removed_local_urls:
        await _cleanup_orphan_product_files(db, removed_local_urls)

    logger.info(
        f"Администратор '{admin.username}' обновил товар ID {product.id} ({product.name})"
    )
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_product(
    product_id: int,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Удаление товара из базы данных магазина и очистка неиспользуемых локальных фото.
    """
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalars().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Товар с ID {product_id} не найден",
        )

    product_name = product.name
    candidate_urls = _collect_local_product_urls(product)

    await db.delete(product)
    await db.commit()
    invalidate_products_cache()
    await _cleanup_orphan_product_files(db, candidate_urls)

    logger.info(
        f"Администратор '{admin.username}' удалил товар: '{product_name}' (ID: {product_id})"
    )
    return None
