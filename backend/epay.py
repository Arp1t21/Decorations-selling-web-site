"""Halyk ePay — онлайн-оплата картой (Visa, Mastercard, в том числе Kaspi Gold) на странице банка.

Схема:
1. Сервер получает у ePay одноразовый токен на конкретный заказ (invoiceId, сумма, терминал).
2. Браузер покупателя открывает платёжную страницу Халыка через halyk.pay(...).
   Данные карты вводятся только на странице банка — сайт их не видит.
3. ePay присылает результат на postLink. Сервер сверяет secret_hash и дополнительно
   запрашивает статус транзакции в ePay, и только после этого отмечает заказ оплаченным.

Настройки (файл .env на сервере):
    EPAY_MODE=prod            # prod — боевой режим, test — тестовый магазин Халыка
    EPAY_CLIENT_ID=...        # выдаёт банк после договора
    EPAY_CLIENT_SECRET=...
    EPAY_TERMINAL_ID=...
    PUBLIC_SITE_URL=https://aru-stone.kz
Пока ключи не заданы (и режим не test), оплата картой на сайте скрыта.
"""

import hashlib
import hmac
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request

# Открытый тестовый магазин из документации Халыка (epayment.kz → «Платёжная страница»)
_TEST_CLIENT_ID = "test"
_TEST_CLIENT_SECRET = "yF587AV9Ms94qN2QShFzVR3vFnWkhjbAK3sG"
_TEST_TERMINAL_ID = "67e34d63-102f-4bd1-898e-370781d0074d"

_URLS = {
    "test": {
        "token": "https://test-epay-oauth.epayment.kz/oauth2/token",
        "js": "https://test-epay.epayment.kz/payform/payment-api.js",
        "status": "https://testepay.homebank.kz/api/check-status/payment/transaction/{invoice}",
    },
    "prod": {
        "token": "https://epay-oauth.homebank.kz/oauth2/token",
        "js": "https://epay.homebank.kz/payform/payment-api.js",
        "status": "https://epay-api.homebank.kz/check-status/payment/transaction/{invoice}",
    },
}

# Статусы транзакции, при которых деньги списаны (или заблокированы к списанию)
PAID_STATUSES = {"CHARGE", "AUTH"}


def mode() -> str:
    return "test" if (os.getenv("EPAY_MODE") or "").strip().lower() == "test" else "prod"


def credentials():
    if mode() == "test":
        return (
            (os.getenv("EPAY_CLIENT_ID") or _TEST_CLIENT_ID).strip(),
            (os.getenv("EPAY_CLIENT_SECRET") or _TEST_CLIENT_SECRET).strip(),
            (os.getenv("EPAY_TERMINAL_ID") or _TEST_TERMINAL_ID).strip(),
        )
    return (
        (os.getenv("EPAY_CLIENT_ID") or "").strip(),
        (os.getenv("EPAY_CLIENT_SECRET") or "").strip(),
        (os.getenv("EPAY_TERMINAL_ID") or "").strip(),
    )


def enabled() -> bool:
    return all(credentials())


def urls() -> dict:
    return _URLS[mode()]


def site_url() -> str:
    return (os.getenv("PUBLIC_SITE_URL") or "https://aru-stone.kz").rstrip("/")


def new_invoice_id(order_id: int) -> str:
    """Номер счёта для ePay: только цифры, уникальный на каждую попытку оплаты (12–15 цифр)."""
    return f"{order_id:06d}{int(time.time()) % 1_000_000:06d}"[-15:]


def secret_hash(invoice_id: str) -> str:
    key = (os.getenv("SECRET_KEY") or "aru-stone").encode("utf-8")
    return hmac.new(key, f"epay:{invoice_id}".encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def _post_form(url: str, data: dict, timeout: int = 15) -> dict:
    body = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(url, data=body, method="POST")
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 — фиксированные URL банка
        return json.loads(resp.read().decode("utf-8"))


def get_payment_token(invoice_id: str, amount: int) -> dict:
    """Одноразовый токен ePay на оплату конкретного счёта (вызывать в отдельном потоке)."""
    client_id, client_secret, terminal = credentials()
    base = site_url()
    return _post_form(
        urls()["token"],
        {
            "grant_type": "client_credentials",
            "scope": "payment",
            "client_id": client_id,
            "client_secret": client_secret,
            "invoiceID": invoice_id,
            "secret_hash": secret_hash(invoice_id),
            "amount": str(int(amount)),
            "currency": "KZT",
            "terminal": terminal,
            "postLink": f"{base}/api/payments/epay/callback",
            "failurePostLink": f"{base}/api/payments/epay/callback",
        },
    )


def check_status(invoice_id: str) -> dict:
    """Статус транзакции в ePay (вызывать в отдельном потоке). Возвращает объект transaction или {}."""
    client_id, client_secret, terminal = credentials()
    token = _post_form(
        urls()["token"],
        {
            "grant_type": "client_credentials",
            "scope": "webapi usermanagement email_send verification statement statistics payment",
            "client_id": client_id,
            "client_secret": client_secret,
            "terminal": terminal,
        },
    )
    req = urllib.request.Request(urls()["status"].format(invoice=urllib.parse.quote(invoice_id)))
    req.add_header("Authorization", f"Bearer {token.get('access_token', '')}")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:  # noqa: S310
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError:
        return {}
    if str(data.get("resultCode")) != "100":
        return {}
    return data.get("transaction") or {}


def safe_equal(a: str, b: str) -> bool:
    return bool(a) and bool(b) and secrets.compare_digest(str(a), str(b))
