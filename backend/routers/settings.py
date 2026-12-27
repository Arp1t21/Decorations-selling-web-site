"""Админка: настройки уведомлений о заказах (Telegram и почта)."""

import asyncio
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from .. import notify_settings, order_email
from ..auth import get_current_admin
from ..database import get_db
from ..models import User

router = APIRouter(prefix="/api/admin/notifications", tags=["Admin settings"])


def _status() -> dict:
    """Что настроено — без самих ключей и паролей."""
    get = notify_settings.get
    return {
        "telegram": {
            "token_set": bool(get("telegram_bot_token")),
            "chat_set": bool(get("telegram_chat_id")),
            "ready": notify_settings.telegram_ready(),
            "from_server": notify_settings.from_env("telegram_bot_token"),
        },
        "email": {
            "user": get("smtp_user"),
            "password_set": bool(get("smtp_password")),
            "to": ", ".join(order_email.recipients()),
            "ready": order_email.enabled(),
            "from_server": notify_settings.from_env("smtp_password"),
        },
    }


class TelegramIn(BaseModel):
    token: Optional[str] = Field(default=None, max_length=200)
    disconnect: bool = False


class EmailIn(BaseModel):
    user: Optional[str] = Field(default=None, max_length=200)
    password: Optional[str] = Field(default=None, max_length=200)
    to: Optional[str] = Field(default=None, max_length=500)
    disconnect: bool = False


@router.get("")
async def get_status(_: User = Depends(get_current_admin)):
    return _status()


@router.post("/telegram")
async def connect_telegram(data: TelegramIn, db: AsyncSession = Depends(get_db), _: User = Depends(get_current_admin)):
    """Сохраняет ключ бота и сам находит ваш чат (после того как вы нажали Start у бота)."""
    if data.disconnect:
        await notify_settings.save(db, {"telegram_bot_token": "", "telegram_chat_id": ""})
        return _status()

    token = (data.token or "").strip() or notify_settings.get("telegram_bot_token")
    if not token:
        raise HTTPException(status_code=400, detail="Вставьте ключ бота из @BotFather")
    ok, info = await asyncio.to_thread(notify_settings.check_token, token)
    if not ok:
        raise HTTPException(status_code=400, detail=info)
    chat_id, chat_title = await asyncio.to_thread(notify_settings.detect_chat, token)
    await notify_settings.save(db, {"telegram_bot_token": token, "telegram_chat_id": chat_id or None})
    status = _status()
    status["telegram"]["bot"] = info
    status["telegram"]["chat"] = chat_title
    if not chat_id and not notify_settings.get("telegram_chat_id"):
        status["telegram"]["hint"] = f"Ключ сохранён. Откройте {info} в Telegram, нажмите Start и снова нажмите «Подключить»."
    return status


@router.post("/email")
async def save_email(data: EmailIn, db: AsyncSession = Depends(get_db), _: User = Depends(get_current_admin)):
    if data.disconnect:
        await notify_settings.save(db, {"smtp_user": "", "smtp_password": ""})
        return _status()
    user = (data.user or "").strip()
    if user and ("@" not in user or "." not in user.split("@")[-1]):
        raise HTTPException(status_code=400, detail="Проверьте адрес Gmail")
    password = (data.password or "").replace(" ", "").strip()
    if password and len(password) != 16:
        raise HTTPException(status_code=400, detail="Пароль приложения Gmail — это 16 латинских букв")
    to = (data.to or "").strip()
    await notify_settings.save(
        db,
        {
            "smtp_user": user or None,
            "smtp_password": password or None,
            "order_email_to": to if data.to is not None else None,
        },
    )
    return _status()


@router.post("/test")
async def send_test(_: User = Depends(get_current_admin)):
    """Пробное уведомление в Telegram и пробное письмо."""
    result = {"telegram": None, "email": None}
    if notify_settings.telegram_ready():
        ok, err = await asyncio.to_thread(
            notify_settings.send_telegram,
            "<b>Aru Stone</b>\nПроверка связи: уведомления о новых заказах будут приходить сюда.",
        )
        result["telegram"] = {"ok": ok, "error": err}
    if order_email.enabled():
        sample = {
            "order_number": "ТЕСТ-0001",
            "created_at": datetime.now(timezone.utc),
            "total_amount": 250000,
            "customer_name": "Пробный заказ",
            "customer_phone": "+7 700 000 00 00",
            "customer_email": None,
            "delivery_method": "courier",
            "delivery_city": "Астана",
            "delivery_street": "проспект Сарыарка, 4",
            "delivery_apartment": None,
            "comment": "Это проверочное письмо из админки — заказа нет",
            "payment_method": "kaspi_link",
            "items": [{"product_id": 0, "name": "Колье из граната", "price": 250000, "quantity": 1,
                       "image": "/products/garnet-necklace-1.jpg"}],
        }
        ok, err = await asyncio.to_thread(order_email.send_order_email, sample)
        result["email"] = {"ok": ok, "error": err}
    return result
