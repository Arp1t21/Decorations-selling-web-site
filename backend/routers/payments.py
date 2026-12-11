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


# ═════════════════════════════════════════════════════════════
# Halyk ePay — оплата картой на странице банка
# ═════════════════════════════════════════════════════════════
import asyncio  # noqa: E402

from pydantic import BaseModel, Field  # noqa: E402

from .. import epay  # noqa: E402
from ..config import TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID  # noqa: E402


class EpayInitRequest(BaseModel):
    order_number: str = Field(..., min_length=3, max_length=50)


@router.get("/config")
async def payment_config():
    """Какие способы оплаты доступны на сайте (без секретов)."""
    kaspi_link = (os.getenv("KASPI_PAY_LINK") or "").strip()
    if not kaspi_link.startswith("https://pay.kaspi.kz/"):
        kaspi_link = ""
    return {
        "kaspi": {"link": kaspi_link or None},
        "card": {
            "enabled": epay.enabled(),
            "test_mode": epay.mode() == "test",
            "js_url": epay.urls()["js"] if epay.enabled() else None,
        }
    }


@router.post("/epay/init")
async def epay_init(data: EpayInitRequest, db: AsyncSession = Depends(get_db)):
    """Готовит оплату заказа картой: получает у ePay токен и возвращает параметры для halyk.pay()."""
    if not epay.enabled():
        raise HTTPException(status_code=503, detail="Оплата картой пока не подключена")

    result = await db.execute(select(Order).where(Order.order_number == data.order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    if order.status != "pending":
        raise HTTPException(status_code=409, detail="Заказ уже оплачен или закрыт")

    invoice_id = epay.new_invoice_id(order.id)
    try:
        token = await asyncio.to_thread(epay.get_payment_token, invoice_id, order.total_amount)
    except Exception as exc:  # сеть, ответ банка
        logger.error(f"ePay: не удалось получить токен для {order.order_number}: {exc}")
        raise HTTPException(status_code=502, detail="Платёжный сервис временно недоступен, попробуйте позже")
    if not token.get("access_token"):
        logger.error(f"ePay: пустой токен для {order.order_number}: {token}")
        raise HTTPException(status_code=502, detail="Платёжный сервис временно недоступен, попробуйте позже")

    order.payment_method = "card"
    order.payment_id = f"EPAY:{invoice_id}"
    await db.commit()

    _, _, terminal = epay.credentials()
    base = epay.site_url()
    return {
        "js_url": epay.urls()["js"],
        "payment": {
            "invoiceId": invoice_id,
            "backLink": f"{base}/payment/success?order={order.order_number}",
            "failureBackLink": f"{base}/payment/fail?order={order.order_number}",
            "postLink": f"{base}/api/payments/epay/callback",
            "failurePostLink": f"{base}/api/payments/epay/callback",
            "language": "rus",
            "description": f"Aru Stone, заказ {order.order_number}"[:60],
            "accountId": str(order.user_id or order.order_number),
            "terminal": terminal,
            "amount": order.total_amount,
            "currency": "KZT",
            "name": order.customer_name[:60],
            "phone": "".join(ch for ch in (order.customer_phone or "") if ch.isdigit())[-11:],
            "email": order.customer_email or "",
            "auth": token,
        },
    }


@router.post("/epay/callback")
async def epay_callback(request: Request, db: AsyncSession = Depends(get_db)):
    """Уведомление ePay о результате оплаты (postLink / failurePostLink)."""
    try:
        payload = await request.json()
    except Exception:
        payload = dict(await request.form())

    invoice_id = str(payload.get("invoiceId") or payload.get("invoiceID") or "").strip()
    if not invoice_id.isdigit():
        raise HTTPException(status_code=400, detail="Нет номера счёта")
    if not epay.safe_equal(payload.get("secret_hash"), epay.secret_hash(invoice_id)):
        logger.warning(f"ePay callback: неверный secret_hash для счёта {invoice_id}")
        raise HTTPException(status_code=401, detail="Неверная подпись")

    result = await db.execute(select(Order).where(Order.payment_id.like(f"EPAY:{invoice_id}%")))
    order = result.scalars().first()
    if not order:
        logger.warning(f"ePay callback: заказ для счёта {invoice_id} не найден")
        raise HTTPException(status_code=404, detail="Заказ не найден")

    success = str(payload.get("code")).lower() == "ok" and str(payload.get("reasonCode")) in {"0", "00"}
    if not success:
        logger.info(f"ePay: оплата заказа {order.order_number} не прошла: {payload.get('reason')}")
        return {"status": "ok"}
    if order.status != "pending":
        return {"status": "ok"}

    # Перепроверяем у банка: статус транзакции и сумма
    verified = False
    try:
        tx = await asyncio.to_thread(epay.check_status, invoice_id)
        verified = (
            str(tx.get("statusName", "")).upper() in epay.PAID_STATUSES
            and int(float(tx.get("amount", 0))) == int(order.total_amount)
        )
        if not verified:
            logger.warning(f"ePay: статус счёта {invoice_id} не подтверждён банком: {tx}")
    except Exception as exc:
        # Банк не ответил на проверку — доверяем подписанному уведомлению (secret_hash совпал)
        logger.warning(f"ePay: проверка статуса {invoice_id} недоступна ({exc}), принимаем подписанное уведомление")
        verified = int(float(payload.get("amount") or 0)) == int(order.total_amount)

    if not verified:
        return {"status": "ok"}

    reference = str(payload.get("reference") or "")[:40]
    order.status = "paid"
    order.payment_id = f"EPAY:{invoice_id}:{reference}"[:100]
    await db.commit()
    logger.info(f"ePay: заказ {order.order_number} ОПЛАЧЕН картой {payload.get('cardMask', '')}")

    if TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID:
        from .orders import _send_telegram_sync

        test = " (ТЕСТ)" if epay.mode() == "test" else ""
        text = (
            f"<b>Оплачен заказ {order.order_number}{test}</b>\n"
            f"Сумма: {order.total_amount:,} ₸".replace(",", " ")
            + f"\nКарта: {payload.get('cardMask', '')}"
        )
        asyncio.create_task(asyncio.to_thread(_send_telegram_sync, text))
    return {"status": "ok"}


@router.get("/status/{order_number}")
async def payment_status(order_number: str, db: AsyncSession = Depends(get_db)):
    """Статус оплаты заказа для страницы «Спасибо» (без личных данных)."""
    result = await db.execute(select(Order).where(Order.order_number == order_number))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return {"order_number": order.order_number, "status": order.status, "amount": order.total_amount}
