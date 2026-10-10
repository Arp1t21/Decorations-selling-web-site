from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_

from ..database import get_db
from ..models import Product, User
from ..schemas import ProductCreate, ProductUpdate, ProductResponse
from ..auth import get_current_admin
from ..logger import logger

router = APIRouter(prefix="/api/products", tags=["Товары"])

@router.get("", response_model=List[ProductResponse])
async def list_products(
    category: Optional[str] = None,
    collection: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Получение списка товаров каталога с возможностью фильтрации по категории,
    коллекции и текстовому поиску по названию.
    """
    query = select(Product).order_by(Product.id.desc())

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
    if search:
        query = query.where(Product.name.ilike(f"%{search}%"))

    result = await db.execute(query)
    products = result.scalars().all()
    return products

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
    db: AsyncSession = Depends(get_db)
):
    """
    Создание нового товара в магазине (доступно только администратору).
    Поддерживает список до 10 фотографий и дату поступления.
    """
    data = product_data.model_dump()
    images_list = data.pop("images", None)

    if not data.get("image") and images_list:
        data["image"] = images_list[0]
    elif not data.get("image"):
        data["image"] = "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop"

    price = data.get("price")
    old_price = data.get("old_price")
    discount_percent = data.get("discount_percent")
    if old_price and price and old_price > price and not discount_percent:
        data["discount_percent"] = int(round((1.0 - price / old_price) * 100))
    elif discount_percent and discount_percent > 0 and not old_price and price:
        data["old_price"] = int(round(price / (1.0 - discount_percent / 100.0)))

    new_product = Product(**data)
    if images_list:
        new_product.images = images_list
    elif new_product.image:
        new_product.images = [new_product.image]

    db.add(new_product)
    await db.commit()
    await db.refresh(new_product)

    logger.info(f"Администратор '{admin.username}' создал новый товар: {new_product.name} (ID: {new_product.id}, Цена: {new_product.price} ₸)")
    return new_product

@router.put("/{product_id}", response_model=ProductResponse)
async def update_product_params(
    product_id: int,
    product_update: ProductUpdate,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Редактирование параметров товара: название, цена, категория, коллекция, описание, фото (до 10 шт), наличие и дата
    (доступно только администратору).
    """
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalars().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Товар с ID {product_id} не найден",
        )

    update_dict = product_update.model_dump(exclude_unset=True)
    images_list = update_dict.pop("images", None)

    for field, value in update_dict.items():
        setattr(product, field, value)

    if images_list is not None:
        product.images = images_list
        if images_list and not update_dict.get("image"):
            product.image = images_list[0]
    elif "image" in update_dict and update_dict["image"]:
        current_imgs = product.images
        if len(current_imgs) <= 1:
            product.images = [update_dict["image"]]

    if product.old_price and product.price and product.old_price > product.price and not product.discount_percent:
        product.discount_percent = int(round((1.0 - product.price / product.old_price) * 100))
    elif product.discount_percent and product.discount_percent > 0 and not product.old_price and product.price:
        product.old_price = int(round(product.price / (1.0 - product.discount_percent / 100.0)))

    await db.commit()
    await db.refresh(product)

    logger.info(f"Администратор '{admin.username}' обновил товар ID {product.id} ({product.name})")
    return product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_product(
    product_id: int,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Удаление товара из базы данных магазина (доступно только администратору).
    """
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalars().first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Товар с ID {product_id} не найден",
        )

    product_name = product.name
    await db.delete(product)
    await db.commit()

    logger.info(f"Администратор '{admin.username}' удалил товар: '{product_name}' (ID: {product_id})")
    return None
