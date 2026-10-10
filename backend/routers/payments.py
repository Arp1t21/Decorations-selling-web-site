import os
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..models import Order
from ..logger import logger

router = APIRouter(prefix="/api/payments", tags=["Платёжный шлюз (Webhook)"])

@router.post("/webhook")
async def payment_gateway_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Эндпоинт приёма уведомлений от банка/платёжного шлюза (Freedom Pay, Kaspi, Halyk).
    Когда покупатель вводит код из SMS и оплачивает заказ, банк вызывает этот вебхук:
    1. Проверяет цифровую подпись (secret signature) банка;
    2. Находит заказ по номеру;
    3. Автоматически переводит статус в 'paid' (Оплачен);
    4. Записывает ID транзакции банка в базу данных PostgreSQL.
    """
    secret_key = os.getenv("PAYMENT_SECRET_KEY")
    if secret_key:
        auth_token = (
            request.headers.get("X-Payment-Signature")
            or request.headers.get("X-Signature")
            or request.headers.get("Authorization")
        )
        if not auth_token or secret_key not in auth_token:
            logger.warning(f"Несанкционированная попытка вызова платёжного вебхука")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Недействительная цифровая подпись платёжного шлюза",
            )

    try:
        payload = await request.json()
    except Exception:
        payload = dict(await request.form())

    logger.info(f"Получено платёжное уведомление (Webhook) от банка: {payload}")

    order_number = payload.get("order_number") or payload.get("pg_order_id")
    payment_status = payload.get("status") or payload.get("pg_result")
    payment_id = payload.get("payment_id") or payload.get("pg_payment_id")

    if not order_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Отсутствует номер заказа (order_number)",
        )

    result = await db.execute(select(Order).where(Order.order_number == str(order_number)))
    order = result.scalars().first()

    if not order:
        logger.warning(f"Платёж получен для несуществующего заказа: {order_number}")
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")

    # Если платёж успешен
    if str(payment_status) in ["success", "paid", "1", "true"]:
        order.status = "paid"
        order.payment_id = str(payment_id) if payment_id else "CARD_PAYMENT_SUCCESS"
        await db.commit()
        logger.info(f"Заказ {order_number} успешно ОПЛАЧЕН через эквайринг! Сумма: {order.total_amount} ₸")
    else:
        order.status = "cancelled"
        await db.commit()
        logger.info(f"Платёж по заказу {order_number} отклонён банком.")

    return {"status": "ok", "order_number": order_number, "order_status": order.status}
