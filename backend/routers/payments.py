import hmac
import os
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from ..database import get_db
from ..logger import logger
from ..models import Order

router = APIRouter(prefix="/api/payments", tags=["Платёжный шлюз (Webhook)"])


def _extract_signature_token(request: Request) -> str:
    raw = (
        request.headers.get("X-Payment-Signature")
        or request.headers.get("X-Signature")
        or request.headers.get("Authorization")
        or ""
    ).strip()
    if raw.lower().startswith("bearer "):
        return raw[7:].strip()
    return raw


@router.post("/webhook")
async def payment_gateway_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Эндпоинт приёма уведомлений от банка/платёжного шлюза (Freedom Pay, Kaspi, Halyk).
    1. Требует настроенный PAYMENT_SECRET_KEY и проверяет подпись за константное время;
    2. Находит заказ по номеру;
    3. Безопасно обновляет статус заказа с защитой от повторных/устаревших коллбэков.
    """
    secret_key = (os.getenv("PAYMENT_SECRET_KEY") or "").strip()
    if not secret_key:
        logger.warning("Вызов /api/payments/webhook отклонён: PAYMENT_SECRET_KEY не задан")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Платёжный вебхук не настроен на сервере",
        )

    provided_token = _extract_signature_token(request)
    if not provided_token or not hmac.compare_digest(
        provided_token.encode("utf-8"),
        secret_key.encode("utf-8"),
    ):
        logger.warning("Несанкционированная попытка вызова платёжного вебхука")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Недействительная цифровая подпись платёжного шлюза",
        )

    try:
        payload = await request.json()
    except Exception:
        payload = dict(await request.form())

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

    is_paid = str(payment_status).strip().lower() in {"success", "paid", "1", "true"}

    if order.status == "shipped":
        logger.info(f"Игнорируем платёжный вебхук для уже отправленного заказа {order_number}")
        return {"status": "ok", "order_number": order_number, "order_status": order.status}

    if is_paid:
        order.status = "paid"
        order.payment_id = str(payment_id)[:100] if payment_id else (order.payment_id or "CARD_PAYMENT_SUCCESS")
        await db.commit()
        logger.info(
            f"Заказ {order_number} успешно ОПЛАЧЕН через эквайринг! Сумма: {order.total_amount} ₸"
        )
    elif order.status != "paid":
        order.status = "cancelled"
        await db.commit()
        logger.info(f"Платёж по заказу {order_number} отклонён банком.")

    return {"status": "ok", "order_number": order_number, "order_status": order.status}
