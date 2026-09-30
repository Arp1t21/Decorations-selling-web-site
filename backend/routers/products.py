from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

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
    """
    new_product = Product(**product_data.model_dump())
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
    Редактирование параметров товара: название, цена, категория, коллекция, описание, фото, наличие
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
    for field, value in update_dict.items():
        setattr(product, field, value)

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
