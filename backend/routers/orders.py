import json
import random
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..models import Order, Product, User
from ..schemas import OrderCreate, OrderResponse, OrderUpdateStatus, PaymentSessionResponse
from ..auth import get_current_admin
from ..logger import logger

router = APIRouter(prefix="/api/orders", tags=["Заказы и оплата"])

@router.post("", response_model=PaymentSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_order_and_payment_session(
    order_data: OrderCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Создание заказа покупателем и генерация платёжной сессии.
    1. Рассчитывает точную сумму заказа в ₸, проверяя актуальные цены в базе данных;
    2. Генерирует уникальный номер заказа (ARU-XXXXXX);
    3. Сохраняет заказ в базе данных PostgreSQL со статусом 'pending';
    4. Возвращает ссылку на оплату.
    """
    if not order_data.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Корзина не может быть пустой",
        )

    # Верификация цен по базе данных (защита от изменения цен на клиенте)
    product_ids = [item.product_id for item in order_data.items]
    result = await db.execute(select(Product).where(Product.id.in_(product_ids)))
    products_db = {p.id: p for p in result.scalars().all()}

    verified_items = []
    total_amount = 0
    for item in order_data.items:
        db_product = products_db.get(item.product_id)
        # Если товар найден в базе — берем подтвержденную цену из БД, иначе цену из запроса
        price = db_product.price if db_product else max(item.price, 0)
        name = db_product.name if db_product else item.name
        qty = max(item.quantity, 1)
        total_amount += price * qty
        verified_items.append({
            "product_id": item.product_id,
            "name": name,
            "price": price,
            "quantity": qty
        })

    # Уникальный номер заказа с временным штампом для исключения коллизий
    now_str = datetime.now().strftime("%y%m%d%H%M")
    order_number = f"ARU-{now_str}-{random.randint(100, 999)}"

    # Сериализация списка товаров в JSON для надёжного хранения
    items_serialized = json.dumps(verified_items, ensure_ascii=False)

    new_order = Order(
        order_number=order_number,
        customer_name=order_data.customer_name,
        customer_phone=order_data.customer_phone,
        customer_email=order_data.customer_email,
        delivery_address=order_data.delivery_address,
        items_json=items_serialized,
        total_amount=total_amount,
        status="pending",
        payment_method=order_data.payment_method,
    )

    db.add(new_order)
    await db.commit()
    await db.refresh(new_order)

    logger.info(f"Создан новый заказ: {order_number} на сумму {total_amount} ₸ (Клиент: {order_data.customer_name}, Телефон: {order_data.customer_phone})")

    # В боевом режиме эквайринга (Freedom Pay / Kaspi / Halyk) здесь формируется
    # подписанный запрос к API банка и возвращается реальный URL банковской формы 3D Secure.
    # Для демонстрации возвращается ссылка на страницу подтверждения заказа:
    payment_url = f"/payment/checkout/{order_number}"

    return PaymentSessionResponse(
        order_number=order_number,
        total_amount=total_amount,
        payment_url=payment_url,
        status=new_order.status
    )

@router.get("/status/{order_number}", response_model=OrderResponse)
async def check_order_status(order_number: str, db: AsyncSession = Depends(get_db)):
    """Проверка текущего статуса оплаты заказа покупателем"""
    result = await db.execute(select(Order).where(Order.order_number == order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")
    return order

@router.get("", response_model=List[OrderResponse])
async def list_all_orders_for_admin(
    status_filter: Optional[str] = None,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Просмотр всех заказов магазина (доступно только администратору/ИП).
    Позволяет фильтровать по статусу: pending, paid, shipped, cancelled.
    """
    query = select(Order).order_by(Order.id.desc())
    if status_filter:
        query = query.where(Order.status == status_filter)

    result = await db.execute(query)
    orders = result.scalars().all()
    return orders

@router.patch("/{order_number}/status", response_model=OrderResponse)
async def update_order_status(
    order_number: str,
    status_data: OrderUpdateStatus,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Смена статуса заказа администратором (например: перевести в 'shipped' после отправки посылки).
    """
    result = await db.execute(select(Order).where(Order.order_number == order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")

    old_status = order.status
    order.status = status_data.status
    await db.commit()
    await db.refresh(order)

    logger.info(f"Администратор '{admin.username}' изменил статус заказа {order_number} c '{old_status}' на '{order.status}'")
    return order
