import re
import asyncio
from datetime import datetime, timezone
import html
import json
import secrets
from typing import List, Optional
import urllib.error
import urllib.request

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..auth import get_current_admin, get_current_user, get_optional_current_user, rate_limit
from .. import notify_settings
from ..database import get_db
from ..logger import logger
from ..models import Order, Product, User
from .. import order_email
from ..schemas import (
    OrderCreate,
    OrderPublicStatusResponse,
    OrderResponse,
    OrderUpdateStatus,
    PaymentSessionResponse,
)

router = APIRouter(prefix="/api/orders", tags=["Заказы и оплата"])

# Защита от потока поддельных заказов; обычному покупателю лимит не мешает
order_rate_limiter = rate_limit("order_create", max_requests=10, window_seconds=600)


def _send_telegram_sync(text: str) -> None:
    notify_settings.send_telegram(text)


async def _notify_new_order(
    order_number: str,
    customer_name: str,
    customer_phone: str,
    total_amount: int,
    items: List[dict],
    payment_method: str = "",
    delivery_address: str = "",
) -> None:
    if not notify_settings.telegram_ready():
        return
    lines = [
        f"<b>Новый заказ {html.escape(str(order_number))}</b>",
        f"Клиент: {html.escape(str(customer_name))}",
        f"Телефон: {html.escape(str(customer_phone))}",
        f"Сумма: {total_amount:,} ₸".replace(",", " "),
    ]
    if delivery_address:
        lines.append(f"Доставка: {html.escape(str(delivery_address))}")
    if payment_method == "kaspi":
        lines.append("Оплата: Kaspi — проверьте поступление в Kaspi Pay или выставьте счёт на этот номер")
    elif payment_method == "kaspi_link":
        lines.append("Оплата: после подтверждения отправьте клиенту ссылку Kaspi в WhatsApp")
    wa = order_email.whatsapp_link(customer_phone, customer_name, order_number)
    if wa:
        lines.append(f'<a href="{html.escape(wa)}">Написать клиенту в WhatsApp</a>')
    lines += [
        "",
        "Состав заказа:",
    ]
    for item in items:
        safe_name = html.escape(str(item.get("name", "")))
        lines.append(
            f"• {safe_name} × {item['quantity']} ({item['price']:,} ₸)".replace(",", " ")
        )
    await asyncio.to_thread(_send_telegram_sync, "\n".join(lines))
    # Фото заказанных украшений отдельным сообщением
    photos = [
        (order_email.public_image(item.get("image")), f"{item.get('name', '')} × {item['quantity']}")
        for item in items
        if item.get("image")
    ]
    if photos:
        await asyncio.to_thread(notify_settings.send_telegram_photos, photos)


def _generate_order_number() -> str:
    now_str = datetime.now(timezone.utc).strftime("%y%m%d%H%M")
    return f"ARU-{now_str}-{secrets.token_hex(3).upper()}"


@router.post(
    "",
    response_model=PaymentSessionResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(order_rate_limiter)],
)
async def create_order_and_payment_session(
    order_data: OrderCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Создание заказа покупателем и генерация платёжной сессии.
    Проверяет наличие всех позиций в БД и рассчитывает сумму строго по ценам каталога.
    """
    if not order_data.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Корзина не может быть пустой",
        )

    product_ids = list({item.product_id for item in order_data.items})
    result = await db.execute(select(Product).where(Product.id.in_(product_ids)))
    products_db = {p.id: p for p in result.scalars().all()}

    # Объединяем одинаковые позиции (товар + вариант), чтобы проверить наличие и посчитать итог
    merged_quantities: dict[tuple[int, str], int] = {}
    for item in order_data.items:
        if item.product_id not in products_db:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Товар с ID {item.product_id} не найден в каталоге",
            )
        option = (item.option or "").strip()
        if option and products_db[item.product_id].option_price(option) is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Вариант «{option}» для товара «{products_db[item.product_id].name}» больше недоступен — обновите корзину",
            )
        key = (item.product_id, option)
        merged_quantities[key] = merged_quantities.get(key, 0) + item.quantity

    verified_items = []
    total_amount = 0
    for (product_id, option), qty in merged_quantities.items():
        db_product = products_db[product_id]
        if qty > 1 and re.search(r"единственн\S*\s+экземпляр", db_product.description or "", re.IGNORECASE):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"«{db_product.name}» — единственный экземпляр, можно заказать только один",
            )
        if not db_product.in_stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Товар «{db_product.name}» сейчас отсутствует в наличии",
            )
        price = db_product.option_price(option) if option else db_product.price
        total_amount += price * qty
        verified_items.append(
            {
                "product_id": db_product.id,
                "name": f"{db_product.name} — {option}" if option else db_product.name,
                "price": price,
                "quantity": qty,
                **({"option": option} if option else {}),
            }
        )

    items_serialized = json.dumps(verified_items, ensure_ascii=False)
    item_images = {pid: products_db[pid].image for pid, _ in merged_quantities}
    user_id = current_user.id if current_user else None

    new_order: Optional[Order] = None
    for _ in range(3):
        candidate_number = _generate_order_number()
        new_order = Order(
            order_number=candidate_number,
            user_id=user_id,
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
        try:
            await db.commit()
            await db.refresh(new_order)
            break
        except IntegrityError:
            await db.rollback()
            new_order = None

    if new_order is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Не удалось сформировать уникальный номер заказа",
        )

    logger.info(
        f"Создан новый заказ: {new_order.order_number} на сумму {total_amount} ₸ "
        f"(Пользователь ID: {user_id or 'гость'})"
    )

    if notify_settings.telegram_ready():
        asyncio.create_task(
            _notify_new_order(
                order_number=new_order.order_number,
                customer_name=order_data.customer_name,
                customer_phone=order_data.customer_phone,
                total_amount=total_amount,
                items=[dict(it, image=item_images.get(it["product_id"])) for it in verified_items],
                payment_method=order_data.payment_method,
                delivery_address=order_data.delivery_address or "",
            )
        )

    if order_email.enabled():
        email_data = {
            "order_number": new_order.order_number,
            "created_at": new_order.created_at,
            "total_amount": total_amount,
            "customer_name": order_data.customer_name,
            "customer_phone": order_data.customer_phone,
            "customer_email": order_data.customer_email,
            "delivery_address": order_data.delivery_address,
            "delivery_method": order_data.delivery_method,
            "delivery_city": order_data.delivery_city,
            "delivery_street": order_data.delivery_street,
            "delivery_apartment": order_data.delivery_apartment,
            "comment": order_data.comment,
            "payment_method": order_data.payment_method,
            "items": [dict(it, image=item_images.get(it["product_id"])) for it in verified_items],
        }
        asyncio.create_task(asyncio.to_thread(order_email.send_order_email, email_data))

    payment_url = f"/payment/checkout/{new_order.order_number}"
    return PaymentSessionResponse(
        order_number=new_order.order_number,
        total_amount=total_amount,
        payment_url=payment_url,
        status=new_order.status,
    )


@router.get("/my", response_model=List[OrderResponse])
async def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """История заказов авторизованного пользователя."""
    result = await db.execute(
        select(Order)
        .where(Order.user_id == current_user.id)
        .order_by(Order.id.desc())
    )
    return result.scalars().all()


@router.get("/status/{order_number}", response_model=OrderPublicStatusResponse)
async def check_order_status(order_number: str, db: AsyncSession = Depends(get_db)):
    """Публичная проверка статуса оплаты заказа без раскрытия персональных данных клиента."""
    result = await db.execute(select(Order).where(Order.order_number == order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")
    return order


@router.get("", response_model=List[OrderResponse])
async def list_all_orders_for_admin(
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Просмотр всех заказов магазина (доступно только администратору).
    Позволяет фильтровать по статусу и искать по номеру заказа или данным клиента.
    """
    query = select(Order).order_by(Order.id.desc())
    if status_filter:
        query = query.where(Order.status == status_filter)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Order.order_number.ilike(pattern),
                Order.customer_name.ilike(pattern),
                Order.customer_phone.ilike(pattern),
                Order.customer_email.ilike(pattern),
            )
        )

    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.patch("/{order_number}/status", response_model=OrderResponse)
async def update_order_status(
    order_number: str,
    status_data: OrderUpdateStatus,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Смена статуса заказа администратором."""
    result = await db.execute(select(Order).where(Order.order_number == order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")

    old_status = order.status
    order.status = status_data.status
    await db.commit()
    await db.refresh(order)

    logger.info(
        f"Администратор '{admin.username}' изменил статус заказа {order_number} "
        f"c '{old_status}' на '{order.status}'"
    )
    return order
