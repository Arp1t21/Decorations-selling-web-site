"""Письмо владельцу магазина о новом заказе.

Отправляется через SMTP (например, Gmail с паролем приложения). Настройки в .env на сервере:
    SMTP_HOST=smtp.gmail.com
    SMTP_PORT=587
    SMTP_USER=адрес, с которого отправляются письма
    SMTP_PASSWORD=пароль приложения (не обычный пароль от почты)
    ORDER_EMAIL_TO=куда присылать заказы (по умолчанию chroma4ez@gmail.com, можно несколько через запятую)
Пока SMTP_USER/SMTP_PASSWORD не заданы, письма не отправляются, заказы работают как обычно.
"""

import html
import os
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formataddr, make_msgid

from .logger import logger
from . import notify_settings

ASTANA_TZ = timezone(timedelta(hours=5))

DELIVERY_LABELS = {
    "courier": "Курьер по Астане",
    "pickup": "Самовывоз из шоурума (Астана, проспект Сарыарка, 4)",
    "kazakhstan": "Доставка по Казахстану — СДЭК / Рика",
}

PAYMENT_LABELS = {
    "kaspi_link": "Ссылка Kaspi — отправьте клиенту в WhatsApp после подтверждения заказа",
    "kaspi": "Kaspi — покупатель платит по ссылке, сверьте поступление в Kaspi Pay",
    "card": "Банковская карта",
}

# Палитра сайта
IVORY = "#f7f5f0"
CHAMPAGNE = "#e8dfd0"
ESPRESSO = "#211c18"
SOFT = "#5b524b"
GRAY = "#8a8178"
LINE = "#e4ddd2"


def _site_url() -> str:
    return (os.getenv("PUBLIC_SITE_URL") or "https://aru-stone.kz").rstrip("/")


def recipients() -> list[str]:
    raw = notify_settings.get("order_email_to") or "chroma4ez@gmail.com"
    return [a.strip() for a in raw.split(",") if a.strip()]


def enabled() -> bool:
    return bool(notify_settings.get("smtp_user") and notify_settings.get("smtp_password"))


def whatsapp_link(phone: str, name: str = "", order_number: str = "") -> str:
    """Ссылка wa.me с готовым приветствием клиенту (номер приводится к виду 7XXXXXXXXXX)."""
    from urllib.parse import quote

    digits = "".join(ch for ch in str(phone) if ch.isdigit())
    if len(digits) == 11 and digits.startswith("8"):
        digits = "7" + digits[1:]
    if len(digits) == 10:
        digits = "7" + digits
    if len(digits) < 11:
        return ""
    return f"https://wa.me/{digits}?text={quote('Здравствуйте!')}"


def _money(value: int) -> str:
    return f"{int(value):,} ₸".replace(",", "\u00a0")


def public_image(src: str | None) -> str:
    """Полный адрес фото товара (крупная версия) — для Telegram."""
    if not src:
        return ""
    if src.startswith("/products/") and src.endswith(".jpg"):
        src = src[:-4] + "-lg.jpg"
    return src if src.startswith("http") else _site_url() + src


def _card_image(src: str | None) -> str:
    if not src:
        return ""
    if src.startswith("/products/") and src.endswith(".jpg"):
        src = src[:-4] + "-card.jpg"
    return src if src.startswith("http") else _site_url() + src


def _row(label: str, value_html: str) -> str:
    return (
        f'<tr><td style="padding:7px 12px 7px 0;width:118px;vertical-align:top;color:{GRAY};font-size:13px;">{label}</td>'
        f'<td style="padding:7px 0;vertical-align:top;color:{ESPRESSO};font-size:14px;line-height:1.5;">{value_html}</td></tr>'
    )


def _section(title: str, rows: str) -> str:
    return (
        f'<tr><td style="padding:28px 36px 0;">'
        f'<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:{ESPRESSO};'
        f'padding-bottom:10px;border-bottom:1px solid {LINE};">{title}</div>'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">{rows}</table>'
        f"</td></tr>"
    )


def build_email(order: dict) -> tuple[str, str, str]:
    """Возвращает (тема, текст, html). order — словарь с данными заказа."""
    e = html.escape
    created = order.get("created_at") or datetime.now(timezone.utc)
    when = created.astimezone(ASTANA_TZ).strftime("%d.%m.%Y, %H:%M")
    number = str(order["order_number"])
    total = int(order["total_amount"])
    items = order["items"]
    count = sum(int(i["quantity"]) for i in items)

    method = order.get("delivery_method") or ""
    delivery = DELIVERY_LABELS.get(method, "Не указан")
    city = order.get("delivery_city") or ("Астана" if method in ("courier", "pickup") else "")
    street = order.get("delivery_street") or ""
    apartment = order.get("delivery_apartment") or ""
    address_line = street + (f", кв./офис {apartment}" if apartment else "")
    if method == "pickup":
        address_line = "Проспект Сарыарка, 4 (шоурум)"
    if not address_line and order.get("delivery_address"):
        address_line = order["delivery_address"]
    comment = order.get("comment") or ""
    payment = PAYMENT_LABELS.get(order.get("payment_method") or "", order.get("payment_method") or "—")

    phone = str(order["customer_phone"])
    phone_digits = "".join(ch for ch in phone if ch.isdigit() or ch == "+")
    wa_digits = "".join(ch for ch in phone if ch.isdigit())
    if len(wa_digits) == 11 and wa_digits.startswith("8"):
        wa_digits = "7" + wa_digits[1:]

    wa_url = whatsapp_link(phone, str(order["customer_name"]), number)
    subject = f"Новый заказ {number} · {_money(total)} · {order['customer_name']}"

    # ── Текстовая версия ──
    text_lines = [
        f"Новый заказ {number}",
        f"Дата: {when} (Астана)",
        f"Сумма: {_money(total)}",
        "",
        "ПОКУПАТЕЛЬ",
        f"Имя: {order['customer_name']}",
        f"Телефон: {phone}",
        f"Почта: {order.get('customer_email') or '—'}",
        "",
        "ДОСТАВКА",
        f"Способ: {delivery}",
        f"Город: {city or '—'}",
        f"Адрес: {address_line or '—'}",
        f"Комментарий: {comment or '—'}",
        "",
        "СОСТАВ ЗАКАЗА",
    ]
    for it in items:
        text_lines.append(
            f"• {it['name']} — {it['quantity']} шт. × {_money(it['price'])} = {_money(it['price'] * it['quantity'])}"
        )
    text_lines += ["", f"Итого: {_money(total)}", f"Оплата: {payment}", "", f"WhatsApp клиента: {wa_url or '—'}", f"Админка: {_site_url()}/admin"]
    text = "\n".join(text_lines)

    # ── HTML ──
    item_rows = ""
    for it in items:
        img = _card_image(it.get("image"))
        img_cell = (
            f'<img src="{e(img)}" width="56" height="75" alt="" '
            f'style="display:block;width:56px;height:75px;object-fit:cover;background:{CHAMPAGNE};border:0;">'
            if img
            else f'<div style="width:56px;height:75px;background:{CHAMPAGNE};"></div>'
        )
        item_rows += (
            f'<tr>'
            f'<td style="padding:12px 0;border-bottom:1px solid {LINE};width:72px;vertical-align:top;">{img_cell}</td>'
            f'<td style="padding:12px 12px 12px 0;border-bottom:1px solid {LINE};vertical-align:top;">'
            f'<div style="font-size:14px;color:{ESPRESSO};line-height:1.4;">{e(str(it["name"]))}</div>'
            f'<div style="font-size:12px;color:{GRAY};margin-top:4px;">{int(it["quantity"])} шт. × {_money(it["price"])}</div>'
            f"</td>"
            f'<td style="padding:12px 0;border-bottom:1px solid {LINE};vertical-align:top;text-align:right;'
            f'white-space:nowrap;font-size:14px;color:{ESPRESSO};">{_money(int(it["price"]) * int(it["quantity"]))}</td>'
            f"</tr>"
        )

    email_val = order.get("customer_email")
    buyer = (
        _row("Имя", e(str(order["customer_name"])))
        + _row(
            "Телефон",
            f'<a href="tel:{e(phone_digits)}" style="color:{ESPRESSO};text-decoration:none;">{e(phone)}</a>'
            + (
                f' &nbsp;·&nbsp; <a href="{e(wa_url)}" style="color:{SOFT};">WhatsApp</a>'
                if wa_url
                else ""
            ),
        )
        + _row(
            "Почта",
            f'<a href="mailto:{e(email_val)}" style="color:{ESPRESSO};">{e(email_val)}</a>' if email_val else "—",
        )
    )
    deliv = (
        _row("Способ", e(delivery))
        + _row("Город", e(city) if city else "—")
        + _row("Адрес", e(address_line) if address_line else "—")
        + _row("Комментарий", e(comment) if comment else "—")
    )
    pay = _row("Способ оплаты", e(payment)) + _row("Статус", "Ожидает подтверждения")

    wa_button = (
        f'<a href="{e(wa_url)}" style="display:inline-block;background:#1f7a4d;color:#ffffff;text-decoration:none;'
        f'font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:14px 26px;margin:0 8px 8px 0;">'
        f"Написать клиенту в WhatsApp</a>"
        if wa_url
        else ""
    )
    html_body = f"""<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(subject)}</title></head>
<body style="margin:0;padding:0;background:{IVORY};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">{e(order['customer_name'])} · {_money(total)} · {e(delivery)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{IVORY};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid {LINE};">
  <tr><td style="background:{CHAMPAGNE};padding:26px 36px;text-align:center;">
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:6px;color:{ESPRESSO};">ARU STONE</div>
    <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:{SOFT};margin-top:6px;">Новый заказ на сайте</div>
  </td></tr>
  <tr><td style="padding:32px 36px 4px;">
    <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:{GRAY};">Заказ № {e(number)} · {e(when)}</div>
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.15;color:{ESPRESSO};margin-top:10px;">{_money(total)}</div>
    <div style="font-size:13px;color:{SOFT};margin-top:6px;">{count} шт. · {e(delivery)}</div>
  </td></tr>
  {_section("Покупатель", buyer)}
  {_section("Доставка", deliv)}
  <tr><td style="padding:28px 36px 0;">
    <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:{ESPRESSO};padding-bottom:10px;border-bottom:1px solid {LINE};">Состав заказа</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">{item_rows}
      <tr><td></td><td style="padding:16px 12px 0 0;font-size:15px;color:{ESPRESSO};font-weight:600;">Итого</td>
      <td style="padding:16px 0 0;text-align:right;white-space:nowrap;font-size:15px;color:{ESPRESSO};font-weight:600;">{_money(total)}</td></tr>
    </table>
  </td></tr>
  {_section("Оплата", pay)}
  <tr><td style="padding:30px 36px 34px;">
    {wa_button}
    <a href="{_site_url()}/admin" style="display:inline-block;background:{ESPRESSO};color:#ffffff;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:14px 26px;">Открыть заказы в админке</a>
  </td></tr>
</table>
<div style="font-size:11px;color:{GRAY};margin-top:16px;">Письмо отправлено автоматически сайтом aru-stone.kz</div>
</td></tr></table>
</body></html>"""
    return subject, text, html_body


def send_order_email(order: dict) -> tuple[bool, str]:
    """Синхронная отправка (вызывать в отдельном потоке). Ошибки только логируются."""
    if not enabled():
        return False, "Почта не настроена"
    host = os.getenv("SMTP_HOST") or "smtp.gmail.com"
    port = int(os.getenv("SMTP_PORT") or 587)
    user = notify_settings.get("smtp_user")
    password = notify_settings.get("smtp_password").replace(" ", "")
    to = recipients()
    try:
        subject, text, html_body = build_email(order)
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = formataddr(("Aru Stone — заказы", user))
        msg["To"] = ", ".join(to)
        if order.get("customer_email"):
            msg["Reply-To"] = order["customer_email"]
        msg["Message-ID"] = make_msgid(domain="aru-stone.kz")
        msg.set_content(text)
        msg.add_alternative(html_body, subtype="html")
        context = ssl.create_default_context()
        if port == 465:
            with smtplib.SMTP_SSL(host, port, context=context, timeout=20) as s:
                s.login(user, password)
                s.send_message(msg)
        else:
            with smtplib.SMTP(host, port, timeout=20) as s:
                s.starttls(context=context)
                s.login(user, password)
                s.send_message(msg)
        logger.info(f"Письмо о заказе {order['order_number']} отправлено на {', '.join(to)}")
        return True, ""
    except smtplib.SMTPAuthenticationError:
        logger.warning("Gmail не принял пароль приложения")
        return False, "Gmail не принял адрес или пароль приложения. Проверьте, что это пароль приложения из 16 букв"
    except Exception as exc:  # почта не должна ломать оформление заказа
        logger.warning(f"Не удалось отправить письмо о заказе {order.get('order_number')}: {exc}")
        return False, "Не удалось отправить письмо: сервер не смог связаться с почтой"
