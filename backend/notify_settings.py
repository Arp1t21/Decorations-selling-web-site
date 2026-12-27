"""Настройки уведомлений о заказах (Telegram и почта), которые владелец вводит в админке.

Значения хранятся в базе (таблица app_settings) на сервере и никогда не отдаются в браузер.
Переменные окружения из .env, если заданы, имеют приоритет над значениями из админки.
"""

import json
import os
import urllib.error
import urllib.request

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .logger import logger
from .models import AppSetting

KEYS = ("telegram_bot_token", "telegram_chat_id", "smtp_user", "smtp_password", "order_email_to")
ENV = {
    "telegram_bot_token": "TELEGRAM_BOT_TOKEN",
    "telegram_chat_id": "TELEGRAM_CHAT_ID",
    "smtp_user": "SMTP_USER",
    "smtp_password": "SMTP_PASSWORD",
    "order_email_to": "ORDER_EMAIL_TO",
}

_cache: dict[str, str] = {}


def get(key: str) -> str:
    env_value = (os.getenv(ENV[key]) or "").strip()
    return env_value or _cache.get(key, "")


def from_env(key: str) -> bool:
    return bool((os.getenv(ENV[key]) or "").strip())


async def load(db: AsyncSession) -> None:
    result = await db.execute(select(AppSetting).where(AppSetting.key.in_(KEYS)))
    _cache.clear()
    for row in result.scalars().all():
        if row.value:
            _cache[row.key] = row.value


async def save(db: AsyncSession, values: dict[str, str | None]) -> None:
    """Сохраняет переданные ключи. Пустая строка удаляет значение, None — оставляет как есть."""
    for key, value in values.items():
        if key not in KEYS or value is None:
            continue
        value = value.strip()
        row = await db.get(AppSetting, key)
        if not value:
            if row:
                await db.delete(row)
            continue
        if row:
            row.value = value
        else:
            db.add(AppSetting(key=key, value=value))
    await db.commit()
    await load(db)


# ── Telegram ──────────────────────────────────────────────
def telegram_ready() -> bool:
    return bool(get("telegram_bot_token") and get("telegram_chat_id"))


def _telegram_call(method: str, payload: dict | None = None, token: str | None = None) -> dict:
    token = token or get("telegram_bot_token")
    url = f"https://api.telegram.org/bot{token}/{method}"
    data = json.dumps(payload or {}).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:  # noqa: S310 — фиксированный адрес Telegram
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            return json.loads(exc.read().decode("utf-8"))
        except Exception:
            return {"ok": False, "description": f"HTTP {exc.code}"}


def send_telegram(text: str) -> tuple[bool, str]:
    """Синхронная отправка (вызывать в отдельном потоке)."""
    if not telegram_ready():
        return False, "Telegram не настроен"
    try:
        res = _telegram_call(
            "sendMessage",
            {"chat_id": get("telegram_chat_id"), "text": text, "parse_mode": "HTML", "disable_web_page_preview": True},
        )
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.warning(f"Не удалось отправить сообщение в Telegram: {exc}")
        return False, "Нет связи с Telegram"
    new_id = (res.get("parameters") or {}).get("migrate_to_chat_id")
    if not res.get("ok") and new_id:
        # Группа стала супергруппой: у неё новый номер, запомним его до перезапуска и отправим ещё раз
        _cache["telegram_chat_id"] = str(new_id)
        res = _telegram_call(
            "sendMessage",
            {"chat_id": new_id, "text": text, "parse_mode": "HTML", "disable_web_page_preview": True},
        )
    if not res.get("ok"):
        logger.warning(f"Telegram отказал: {res.get('description')}")
        return False, str(res.get("description") or "Telegram отказал")
    return True, ""


def send_telegram_photos(photos: list[tuple[str, str]]) -> None:
    """Фото товаров: одно — sendPhoto, несколько — альбомом (до 10). Ошибки только в лог."""
    if not telegram_ready() or not photos:
        return
    chat_id = get("telegram_chat_id")
    try:
        if len(photos) == 1:
            url, caption = photos[0]
            res = _telegram_call("sendPhoto", {"chat_id": chat_id, "photo": url, "caption": caption[:1000]})
        else:
            media = [{"type": "photo", "media": url, "caption": caption[:1000]} for url, caption in photos[:10]]
            res = _telegram_call("sendMediaGroup", {"chat_id": chat_id, "media": media})
        if not res.get("ok"):
            logger.warning(f"Telegram не принял фото заказа: {res.get('description')}")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.warning(f"Не удалось отправить фото заказа в Telegram: {exc}")


def check_token(token: str) -> tuple[bool, str]:
    """Проверяет ключ бота. Возвращает (ok, имя бота или ошибка)."""
    try:
        res = _telegram_call("getMe", token=token)
    except (urllib.error.URLError, TimeoutError, OSError):
        return False, "Нет связи с Telegram"
    if not res.get("ok"):
        return False, "Ключ бота не подошёл — скопируйте его из @BotFather целиком"
    return True, "@" + str(res["result"].get("username", ""))


def detect_chat(token: str) -> tuple[str, str]:
    """Находит, куда слать заказы: группа, в которую добавлен бот, важнее личного чата.

    Возвращает (chat_id, название чата) или ("", "").
    """
    try:
        res = _telegram_call(
            "getUpdates", {"limit": 100, "allowed_updates": ["message", "my_chat_member"]}, token=token
        )
    except (urllib.error.URLError, TimeoutError, OSError):
        return "", ""
    group, private = None, None
    for upd in res.get("result") or []:
        msg = upd.get("message") or upd.get("my_chat_member") or {}
        chat = msg.get("chat") or {}
        if not chat.get("id"):
            continue
        if (msg.get("migrate_to_chat_id")):
            chat = {"id": msg["migrate_to_chat_id"], "type": "supergroup", "title": chat.get("title")}
        if chat.get("type") in ("group", "supergroup"):
            status = ((upd.get("my_chat_member") or {}).get("new_chat_member") or {}).get("status")
            if status in ("left", "kicked"):
                if group and group[0] == str(chat["id"]):
                    group = None
                continue
            group = (str(chat["id"]), chat.get("title") or "группа")
        elif chat.get("type") == "private":
            private = (str(chat["id"]), "личный чат")
    return group or private or ("", "")


def detect_chat_id(token: str) -> str:
    return detect_chat(token)[0]
