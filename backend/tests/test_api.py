import asyncio
from io import BytesIO
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
from urllib.parse import urlencode

from PIL import Image

# Configure isolated test environment BEFORE importing backend modules
_TEST_TMPDIR = Path(tempfile.mkdtemp(prefix="arustone_tests_"))
_TEST_DB_PATH = _TEST_TMPDIR / "test.db"
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_TEST_DB_PATH.as_posix()}"
os.environ["SECRET_KEY"] = "test-only-super-secret-signing-key-2026"
os.environ["ADMIN_USERNAME"] = "admin"
os.environ["ADMIN_PASSWORD"] = "AdminStrongPass123!"
os.environ["ADMIN_EMAIL"] = "admin@aru-stone.kz"

from sqlalchemy import select  # noqa: E402
from backend import auth, config, database, main as main_mod, models, seed  # noqa: E402
from backend.routers import auth as auth_router, products as products_router, upload as upload_router  # noqa: E402


async def asgi_request(
    app,
    method: str,
    path: str,
    *,
    query: dict | None = None,
    headers: dict[str, str] | None = None,
    json_body: dict | None = None,
    raw_body: bytes = b"",
    client_ip: str = "127.0.0.10",
) -> tuple[int, dict[str, str], bytes]:
    """Minimal in-process ASGI 3 HTTP test client with zero third-party dependencies."""
    req_headers: list[tuple[bytes, bytes]] = [(b"host", b"testserver")]
    if headers:
        for k, v in headers.items():
            req_headers.append((k.lower().encode("latin-1"), v.encode("latin-1")))

    body = raw_body
    if json_body is not None:
        body = json.dumps(json_body).encode("utf-8")
        req_headers.append((b"content-type", b"application/json"))

    req_headers.append((b"content-length", str(len(body)).encode("latin-1")))
    query_string = urlencode(query or {}).encode("latin-1")

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": query_string,
        "headers": req_headers,
        "client": (client_ip, 50000),
        "server": ("testserver", 80),
    }

    sent_body = False

    async def receive():
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": body, "more_body": False}
        return {"type": "http.disconnect"}

    status_code = 500
    resp_headers: dict[str, str] = {}
    chunks: list[bytes] = []

    async def send(message):
        nonlocal status_code, resp_headers
        if message["type"] == "http.response.start":
            status_code = message["status"]
            resp_headers = {
                k.decode("latin-1").lower(): v.decode("latin-1")
                for k, v in message.get("headers", [])
            }
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))

    await app(scope, receive, send)
    return status_code, resp_headers, b"".join(chunks)


def encode_multipart(
    field_name: str,
    filename: str,
    content: bytes,
    content_type: str = "application/octet-stream",
) -> tuple[bytes, str]:
    boundary = "----AruStoneTestBoundary7e12"
    parts = [
        f"--{boundary}\r\n".encode("ascii"),
        (
            f'Content-Disposition: form-data; name="{field_name}"; '
            f'filename="{filename}"\r\n'
        ).encode("utf-8"),
        f"Content-Type: {content_type}\r\n\r\n".encode("ascii"),
        content,
        f"\r\n--{boundary}--\r\n".encode("ascii"),
    ]
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def make_test_png_bytes(color: tuple[int, int, int] = (140, 112, 81)) -> bytes:
    buf = BytesIO()
    img = Image.new("RGB", (64, 64), color=color)
    img.save(buf, format="PNG")
    return buf.getvalue()


class AruStoneApiTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.upload_root = _TEST_TMPDIR / "uploads"
        cls.products_dir = cls.upload_root / "products"
        cls.avatars_dir = cls.upload_root / "avatars"
        cls.products_dir.mkdir(parents=True, exist_ok=True)
        cls.avatars_dir.mkdir(parents=True, exist_ok=True)

        # Point upload/deletion directories at isolated test temp directories
        config.UPLOAD_ROOT = cls.upload_root
        config.UPLOAD_DIR = cls.products_dir
        config.AVATARS_DIR = cls.avatars_dir
        upload_router.UPLOAD_DIR = cls.products_dir
        upload_router.AVATARS_DIR = cls.avatars_dir
        products_router.UPLOAD_ROOT = cls.upload_root
        products_router.UPLOAD_DIR = cls.products_dir
        auth_router.UPLOAD_ROOT = cls.upload_root
        auth_router.AVATARS_DIR = cls.avatars_dir

        cls.app = main_mod.app

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(_TEST_TMPDIR, ignore_errors=True)

    async def asyncSetUp(self):
        auth.clear_rate_limits()
        async with database.engine.begin() as conn:
            await conn.run_sync(database.Base.metadata.drop_all)
        await database.init_db()
        async with database.AsyncSessionLocal() as session:
            await seed.seed_data(session)
            await auth.load_signing_key(session)

    async def _login(self, username: str, password: str, client_ip: str = "127.0.0.2") -> dict:
        status, _, raw = await asgi_request(
            self.app,
            "POST",
            "/api/auth/login",
            json_body={"username": username, "password": password},
            client_ip=client_ip,
        )
        self.assertEqual(status, 200, raw.decode("utf-8", errors="ignore"))
        return json.loads(raw)

    async def _register_user(
        self,
        username: str = "buyer1",
        password: str = "StrongPass123",
        email: str = "buyer1@example.com",
    ) -> dict:
        status, _, raw = await asgi_request(
            self.app,
            "POST",
            "/api/auth/register",
            json_body={"username": username, "password": password, "email": email},
        )
        self.assertEqual(status, 201, raw.decode("utf-8", errors="ignore"))
        return json.loads(raw)

    async def test_health_and_idempotent_seeding(self):
        status, _, raw = await asgi_request(self.app, "GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["status"], "ok")

        async with database.AsyncSessionLocal() as session:
            await seed.seed_data(session)

        status, _, raw = await asgi_request(self.app, "GET", "/api/products")
        self.assertEqual(status, 200)
        products = json.loads(raw)
        self.assertEqual(len(products), len(seed.INITIAL_PRODUCTS))

    async def test_auth_password_validation_token_revocation_and_rbac(self):
        # Password shorter than 6 characters rejected on registration
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/auth/register",
            json_body={"username": "shortpw", "password": "12345"},
        )
        self.assertEqual(status, 422)

        # Password over 72 UTF-8 bytes rejected explicitly (no silent truncation)
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/auth/register",
            json_body={"username": "longpw", "password": "a" * 73},
        )
        self.assertEqual(status, 422)

        reg = await self._register_user("aigerim", "SecretPass1!", "aigerim@example.com")
        old_token = reg["access_token"]

        # Customer must NOT access admin endpoints
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers={"Authorization": f"Bearer {old_token}"},
            json_body={
                "name": "Unauthorized Item",
                "price": 10000,
                "category": "СЕРЬГИ",
                "collection": "БАЗОВАЯ",
            },
        )
        self.assertEqual(status, 403)

        # Updating password increments token_version and revokes old_token
        status, _, raw = await asgi_request(
            self.app,
            "PUT",
            "/api/auth/profile",
            headers={"Authorization": f"Bearer {old_token}"},
            json_body={
                "phone": "+77015554433",
                "city": "Алматы",
                "current_password": "SecretPass1!",
                "new_password": "NewSecretPass2!",
            },
        )
        self.assertEqual(status, 200, raw.decode("utf-8", errors="ignore"))
        new_token = json.loads(raw)["access_token"]
        self.assertNotEqual(new_token, old_token)

        # Old token must be rejected
        status_old, _, _ = await asgi_request(
            self.app,
            "GET",
            "/api/auth/me",
            headers={"Authorization": f"Bearer {old_token}"},
        )
        self.assertEqual(status_old, 401)

        # New token stays valid
        status_new, _, raw_me = await asgi_request(
            self.app,
            "GET",
            "/api/auth/me",
            headers={"Authorization": f"Bearer {new_token}"},
        )
        self.assertEqual(status_new, 200)
        self.assertEqual(json.loads(raw_me)["phone"], "+77015554433")

    async def test_login_rate_limiter_blocks_burst(self):
        for idx in range(10):
            status, _, _ = await asgi_request(
                self.app,
                "POST",
                "/api/auth/login",
                json_body={"username": "admin", "password": f"wrong-{idx}"},
                client_ip="10.20.30.40",
            )
            self.assertEqual(status, 401)

        status_blocked, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/auth/login",
            json_body={"username": "admin", "password": "AdminStrongPass123!"},
            client_ip="10.20.30.40",
        )
        self.assertEqual(status_blocked, 429)

    async def test_signing_key_is_unique_and_persistent(self):
        import jwt

        session = await self._login("admin", "AdminStrongPass123!")
        token = session["access_token"]
        with self.assertRaises(jwt.InvalidSignatureError):
            jwt.decode(token, config.SECRET_KEY, algorithms=[config.ALGORITHM])
        first = auth._get_signing_key()
        async with database.AsyncSessionLocal() as db:
            await auth.load_signing_key(db)  # как после перезапуска сервера
        self.assertEqual(auth._get_signing_key(), first)
        status, _, _ = await asgi_request(
            self.app, "GET", "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(status, 200)

    async def test_client_ip_comes_from_proxy(self):
        from starlette.requests import Request

        def ip(headers):
            raw = [(k.encode(), v.encode()) for k, v in headers.items()]
            return auth._extract_client_ip(
                Request({"type": "http", "headers": raw, "client": ("172.18.0.5", 1)})
            )

        self.assertEqual(ip({"x-forwarded-for": "1.1.1.1, 8.8.8.8", "x-real-ip": "8.8.8.8"}), "8.8.8.8")
        self.assertEqual(ip({"x-forwarded-for": "1.1.1.1, 8.8.8.8"}), "8.8.8.8")
        self.assertEqual(ip({}), "172.18.0.5")
        self.assertEqual(auth._limit_for_ip("172.18.0.1", 10), 100)
        self.assertEqual(auth._limit_for_ip("8.8.8.8", 10), 10)

    async def test_login_failures_limited_per_account(self):
        for _ in range(auth._LOGIN_FAIL_MAX):
            auth.record_login_failure("Admin")
        body = {"username": "admin", "password": "AdminStrongPass123!"}
        status, _, _ = await asgi_request(self.app, "POST", "/api/auth/login", json_body=body, client_ip="8.8.4.4")
        self.assertEqual(status, 429)
        auth.reset_login_failures("admin")
        status, _, _ = await asgi_request(self.app, "POST", "/api/auth/login", json_body=body, client_ip="8.8.4.4")
        self.assertEqual(status, 200)

    async def test_order_creation_is_rate_limited(self):
        async with database.AsyncSessionLocal() as session:
            pid = (await session.execute(select(models.Product.id).where(models.Product.in_stock.is_(True)))).scalars().first()
        body = {"customer_name": "Тест", "customer_phone": "+77010000000", "items": [{"product_id": pid, "quantity": 1}]}
        codes = []
        for _ in range(11):
            status, _, _ = await asgi_request(self.app, "POST", "/api/orders", json_body=body, client_ip="8.8.8.8")
            codes.append(status)
        self.assertEqual(codes, [201] * 10 + [429])
        status, _, _ = await asgi_request(self.app, "POST", "/api/orders", json_body=body, client_ip="9.9.9.9")
        self.assertEqual(status, 201)

    async def test_upload_rejects_svg_and_corrupt_bytes_and_cleans_old_avatar(self):
        admin_session = await self._login("admin", "AdminStrongPass123!")
        admin_headers = {"Authorization": f"Bearer {admin_session['access_token']}"}

        # SVG must be blocked (XSS prevention)
        svg_body, svg_ct = encode_multipart(
            "file", "evil.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml"
        )
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/upload",
            headers={**admin_headers, "Content-Type": svg_ct},
            raw_body=svg_body,
        )
        self.assertEqual(status, 400)

        # Spoofed extension with HTML payload must fail Pillow verification
        bad_body, bad_ct = encode_multipart(
            "file", "fake.jpg", b"<html>not an image</html>", "image/jpeg"
        )
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/upload",
            headers={**admin_headers, "Content-Type": bad_ct},
            raw_body=bad_body,
        )
        self.assertEqual(status, 400)

        # Customer avatar replacement cleans up previous avatar file
        user_session = await self._register_user("avataruser", "Secret123!", "av@example.com")
        user_headers = {"Authorization": f"Bearer {user_session['access_token']}"}

        png_body1, png_ct1 = encode_multipart("file", "a1.png", make_test_png_bytes((10, 20, 30)), "image/png")
        st1, _, raw1 = await asgi_request(
            self.app,
            "POST",
            "/api/upload/avatar",
            headers={**user_headers, "Content-Type": png_ct1},
            raw_body=png_body1,
        )
        self.assertEqual(st1, 200)
        av1_url = json.loads(raw1)["url"]
        av1_file = self.avatars_dir / Path(av1_url).name
        self.assertTrue(av1_file.is_file())

        st_p1, _, _ = await asgi_request(
            self.app,
            "PUT",
            "/api/auth/profile",
            headers=user_headers,
            json_body={"avatar_url": av1_url},
        )
        self.assertEqual(st_p1, 200)

        png_body2, png_ct2 = encode_multipart("file", "a2.png", make_test_png_bytes((50, 60, 70)), "image/png")
        st2, _, raw2 = await asgi_request(
            self.app,
            "POST",
            "/api/upload/avatar",
            headers={**user_headers, "Content-Type": png_ct2},
            raw_body=png_body2,
        )
        self.assertEqual(st2, 200)
        av2_url = json.loads(raw2)["url"]
        av2_file = self.avatars_dir / Path(av2_url).name

        st_p2, _, _ = await asgi_request(
            self.app,
            "PUT",
            "/api/auth/profile",
            headers=user_headers,
            json_body={"avatar_url": av2_url},
        )
        self.assertEqual(st_p2, 200)
        self.assertFalse(av1_file.exists())
        self.assertTrue(av2_file.is_file())

    async def test_product_discount_image_sync_search_and_delete_cleanup(self):
        admin_session = await self._login("admin", "AdminStrongPass123!")
        admin_headers = {"Authorization": f"Bearer {admin_session['access_token']}"}

        # 100% discount rejected cleanly (prevents ZeroDivisionError)
        status, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers=admin_headers,
            json_body={
                "name": "Bad Discount",
                "price": 10000,
                "discount_percent": 100,
                "category": "КОЛЬЦА",
                "collection": "БАЗОВАЯ",
            },
        )
        self.assertEqual(status, 422)

        # Upload real product photo and create item with old_price
        png_body, png_ct = encode_multipart("file", "ring.png", make_test_png_bytes(), "image/png")
        st_up, _, raw_up = await asgi_request(
            self.app,
            "POST",
            "/api/upload",
            headers={**admin_headers, "Content-Type": png_ct},
            raw_body=png_body,
        )
        self.assertEqual(st_up, 200)
        photo_url = json.loads(raw_up)["url"]
        photo_path = self.products_dir / Path(photo_url).name
        self.assertTrue(photo_path.is_file())

        st_cr, _, raw_cr = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers=admin_headers,
            json_body={
                "name": "Кольцо с чароитом",
                "price": 10000,
                "old_price": 12500,
                "category": "КОЛЬЦА",
                "collection": "БАРОККО",
                "material": "Редкий сибирский чароит",
                "image": photo_url,
                "images": [photo_url, "https://example.com/2.jpg"],
            },
        )
        self.assertEqual(st_cr, 201)
        created = json.loads(raw_cr)
        self.assertEqual(created["discount_percent"], 20)

        # Search by material should match this item
        st_search, _, raw_search = await asgi_request(
            self.app,
            "GET",
            "/api/products",
            query={"search": "чароит"},
        )
        self.assertEqual(st_search, 200)
        self.assertEqual(len(json.loads(raw_search)), 1)

        # Updating price above old_price clears stale discount AND editing primary image updates images[0]
        st_upd, _, raw_upd = await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{created['id']}",
            headers=admin_headers,
            json_body={
                "price": 16000,
                "image": "https://example.com/new-primary.jpg",
                "images": [photo_url, "https://example.com/2.jpg"],
            },
        )
        self.assertEqual(st_upd, 200)
        updated = json.loads(raw_upd)
        self.assertIsNone(updated["old_price"])
        self.assertIsNone(updated["discount_percent"])
        self.assertEqual(updated["image"], "https://example.com/new-primary.jpg")
        self.assertEqual(updated["images"][0], "https://example.com/new-primary.jpg")

        # Put local photo back and delete product -> verify local upload file cleanup
        await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{created['id']}",
            headers=admin_headers,
            json_body={"image": photo_url, "images": [photo_url]},
        )
        st_del, _, _ = await asgi_request(
            self.app,
            "DELETE",
            f"/api/products/{created['id']}",
            headers=admin_headers,
        )
        self.assertEqual(st_del, 204)
        self.assertFalse(photo_path.exists())

    async def test_orders_price_enforcement_my_orders_and_public_status_masking(self):
        admin_session = await self._login("admin", "AdminStrongPass123!")
        admin_headers = {"Authorization": f"Bearer {admin_session['access_token']}"}
        user1 = await self._register_user("client_one", "Pass123!", "c1@example.com")
        user2 = await self._register_user("client_two", "Pass123!", "c2@example.com")

        # Pick first real seeded product
        _, _, raw_list = await asgi_request(self.app, "GET", "/api/products")
        products = json.loads(raw_list)
        target = products[0]

        # Unknown product ID rejected
        st_missing, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/orders",
            json_body={
                "customer_name": "Guest",
                "customer_phone": "+77001112233",
                "items": [{"product_id": 999999, "price": 1, "quantity": 1}],
            },
        )
        self.assertEqual(st_missing, 400)

        # Out-of-stock item rejected
        await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{target['id']}",
            headers=admin_headers,
            json_body={"in_stock": False},
        )
        st_oos, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/orders",
            json_body={
                "customer_name": "Client",
                "customer_phone": "+77001112233",
                "items": [{"product_id": target["id"], "quantity": 1}],
            },
        )
        self.assertEqual(st_oos, 400)

        # Restore stock & verify server calculates real DB price even if client tampers price=1
        await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{target['id']}",
            headers=admin_headers,
            json_body={"in_stock": True},
        )
        st_ord, _, raw_ord = await asgi_request(
            self.app,
            "POST",
            "/api/orders",
            headers={"Authorization": f"Bearer {user1['access_token']}"},
            json_body={
                "customer_name": "Айгерим Нур",
                "customer_phone": "+77009998877",
                "customer_email": "c1@example.com",
                "delivery_address": "г. Алматы, ул. Сатпаева 10",
                "items": [{"product_id": target["id"], "price": 1, "quantity": 2}],
            },
        )
        self.assertEqual(st_ord, 201, raw_ord.decode("utf-8", errors="ignore"))
        order_res = json.loads(raw_ord)
        self.assertEqual(order_res["total_amount"], target["price"] * 2)

        # Public status endpoint MUST NOT expose PII
        st_pub, _, raw_pub = await asgi_request(
            self.app,
            "GET",
            f"/api/orders/status/{order_res['order_number']}",
        )
        self.assertEqual(st_pub, 200)
        pub_data = json.loads(raw_pub)
        self.assertEqual(pub_data["status"], "pending")
        self.assertNotIn("customer_phone", pub_data)
        self.assertNotIn("customer_email", pub_data)
        self.assertNotIn("delivery_address", pub_data)

        # /api/orders/my returns order for user1 and empty list for user2
        st_my1, _, raw_my1 = await asgi_request(
            self.app,
            "GET",
            "/api/orders/my",
            headers={"Authorization": f"Bearer {user1['access_token']}"},
        )
        self.assertEqual(st_my1, 200)
        self.assertEqual(len(json.loads(raw_my1)), 1)

        st_my2, _, raw_my2 = await asgi_request(
            self.app,
            "GET",
            "/api/orders/my",
            headers={"Authorization": f"Bearer {user2['access_token']}"},
        )
        self.assertEqual(st_my2, 200)
        self.assertEqual(len(json.loads(raw_my2)), 0)

        # Admin can search orders and update valid status; invalid status rejected
        st_adm_s, _, raw_adm_s = await asgi_request(
            self.app,
            "GET",
            "/api/orders",
            query={"search": "Айгерим"},
            headers=admin_headers,
        )
        self.assertEqual(st_adm_s, 200)
        self.assertEqual(len(json.loads(raw_adm_s)), 1)

        st_bad_patch, _, _ = await asgi_request(
            self.app,
            "PATCH",
            f"/api/orders/{order_res['order_number']}/status",
            headers=admin_headers,
            json_body={"status": "arbitrary_invalid"},
        )
        self.assertEqual(st_bad_patch, 422)

        st_patch, _, raw_patch = await asgi_request(
            self.app,
            "PATCH",
            f"/api/orders/{order_res['order_number']}/status",
            headers=admin_headers,
            json_body={"status": "paid"},
        )
        self.assertEqual(st_patch, 200)
        self.assertEqual(json.loads(raw_patch)["status"], "paid")

    async def test_store_photos_are_editable_but_other_paths_are_not(self):
        """Украшение с фото из сборки сайта сохраняется в админке; чужие пути по-прежнему отклоняются."""
        admin_session = await self._login("admin", "AdminStrongPass123!")
        headers = {"Authorization": f"Bearer {admin_session['access_token']}"}
        photos = ["/products/agate-set-1.jpg", "/products/agate-set-2.jpg"]
        st, _, raw = await asgi_request(
            self.app, "POST", "/api/products", headers=headers,
            json_body={"name": "Колье из агата", "price": 95000, "category": "КОЛЬЕ", "collection": "БАЗОВАЯ",
                       "image": photos[0], "images": photos},
        )
        self.assertEqual(st, 201)
        url = f"/api/products/{json.loads(raw)['id']}"
        st, _, raw = await asgi_request(
            self.app, "PUT", url, headers=headers,
            json_body={"price": 71250, "old_price": 95000, "discount_percent": 25, "image": photos[0], "images": photos},
        )
        body = json.loads(raw)
        self.assertEqual((st, body["images"], body["old_price"], body["discount_percent"]), (200, photos, 95000, 25))
        st, _, _ = await asgi_request(
            self.app, "PUT", url, headers=headers, json_body={"image": "/certificates/certificate-50000.jpg"},
        )
        self.assertEqual(st, 200)
        for bad in ("/products/../secret.jpg", "/products/a/b.jpg", "/etc/passwd", "javascript:alert(1)", "/products/x.svg"):
            st, _, _ = await asgi_request(self.app, "PUT", url, headers=headers, json_body={"image": bad, "images": [bad]})
            self.assertEqual(st, 422, bad)

    async def test_set_discount_keeps_set_price_in_sync(self):
        """Скидка на комплект меняет и цену варианта «Комплект» — в каталоге и в заказе одна цена."""
        admin_session = await self._login("admin", "AdminStrongPass123!")
        headers = {"Authorization": f"Bearer {admin_session['access_token']}"}
        options = [
            {"label": "Комплект", "price": 150000},
            {"label": "Колье", "price": 85000, "category": "КОЛЬЕ", "title": "Колье из агата"},
            {"label": "Серьги", "price": 65000, "category": "СЕРЬГИ", "title": "Серьги с агатом"},
        ]
        st, _, raw = await asgi_request(
            self.app, "POST", "/api/products", headers=headers,
            json_body={
                "name": "Комплект из агата", "price": 150000, "category": "КОМПЛЕКТЫ",
                "collection": "БАЗОВАЯ", "image": "https://example.com/set.jpg", "options": options,
            },
        )
        self.assertEqual(st, 201)
        url = f"/api/products/{json.loads(raw)['id']}"

        def set_price(body):
            return next(o["price"] for o in body["options"] if o["label"] == "Комплект")

        # скидка 20 %: меняется цена товара — вариант «Комплект» следует за ней, изделия не трогаем
        st, _, raw = await asgi_request(
            self.app, "PUT", url, headers=headers,
            json_body={"price": 120000, "old_price": 150000, "discount_percent": 20, "options": options},
        )
        body = json.loads(raw)
        self.assertEqual((st, body["price"], body["old_price"], set_price(body)), (200, 120000, 150000, 120000))
        self.assertEqual([o["price"] for o in body["options"][1:]], [85000, 65000])

        # поменяли только цену варианта «Комплект» — цена товара и процент следуют за ней
        changed = [{**o, "price": 135000} if o["label"] == "Комплект" else o for o in body["options"]]
        st, _, raw = await asgi_request(self.app, "PUT", url, headers=headers, json_body={"options": changed})
        body = json.loads(raw)
        self.assertEqual(
            (body["price"], body["old_price"], body["discount_percent"], set_price(body)), (135000, 150000, 10, 135000)
        )

        # скидку убрали — цена прежняя, из «Аутлета» украшение уходит
        st, _, raw = await asgi_request(
            self.app, "PUT", url, headers=headers,
            json_body={"price": 150000, "old_price": None, "discount_percent": None},
        )
        body = json.loads(raw)
        self.assertEqual((body["price"], body["old_price"], body["discount_percent"], set_price(body)), (150000, None, None, 150000))

    async def test_webhook_security_url_validation_orphan_cleanup_and_discount_sort(self):
        admin_session = await self._login("  admin  ", "AdminStrongPass123!")
        admin_headers = {"Authorization": f"Bearer {admin_session['access_token']}"}

        # 1. Creating a product with image=None and images=[] succeeds using backend default image
        st_nophoto, _, raw_nophoto = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers=admin_headers,
            json_body={
                "name": "Серьги без фото",
                "price": 15000,
                "category": "СЕРЬГИ",
                "collection": "БАЗОВАЯ",
                "image": None,
                "images": [],
            },
        )
        self.assertEqual(st_nophoto, 201, raw_nophoto.decode("utf-8", errors="ignore"))

        # 2. Unsafe javascript:/data: URLs rejected on product create/update
        st_unsafe, _, _ = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers=admin_headers,
            json_body={
                "name": "Bad URL Item",
                "price": 12000,
                "category": "СЕРЬГИ",
                "collection": "БАЗОВАЯ",
                "image": "javascript:alert(1)",
            },
        )
        self.assertEqual(st_unsafe, 422)

        # 3. Updating a product's photos cleans up orphaned local uploads & partial old_price=None clears discount
        png_body, png_ct = encode_multipart("file", "orphan.png", make_test_png_bytes((20, 40, 60)), "image/png")
        st_up, _, raw_up = await asgi_request(
            self.app,
            "POST",
            "/api/upload",
            headers={**admin_headers, "Content-Type": png_ct},
            raw_body=png_body,
        )
        self.assertEqual(st_up, 200)
        orphan_url = json.loads(raw_up)["url"]
        orphan_path = self.products_dir / Path(orphan_url).name
        self.assertTrue(orphan_path.is_file())

        created_id = json.loads(raw_nophoto)["id"]
        st_attach, _, _ = await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{created_id}",
            headers=admin_headers,
            json_body={"image": orphan_url, "images": [orphan_url], "old_price": 20000},
        )
        self.assertEqual(st_attach, 200)

        st_replace, _, raw_replace = await asgi_request(
            self.app,
            "PUT",
            f"/api/products/{created_id}",
            headers=admin_headers,
            json_body={
                "image": "https://example.com/replaced.jpg",
                "images": ["https://example.com/replaced.jpg"],
                "old_price": None,
            },
        )
        self.assertEqual(st_replace, 200)
        replaced_prod = json.loads(raw_replace)
        self.assertFalse(orphan_path.exists())
        self.assertIsNone(replaced_prod["old_price"])
        self.assertIsNone(replaced_prod["discount_percent"])

        # 4. sort=discount places discounted items first (NULLS LAST)
        # (в стартовых товарах скидок нет, поэтому создаём товар со скидкой сами)
        st_disc, _, raw_disc = await asgi_request(
            self.app,
            "POST",
            "/api/products",
            headers=admin_headers,
            json_body={
                "name": "Серьги со скидкой",
                "price": 16000,
                "old_price": 20000,
                "category": "СЕРЬГИ",
                "collection": "БАЗОВАЯ",
                "image": "https://example.com/discount.jpg",
            },
        )
        self.assertEqual(st_disc, 201, raw_disc.decode("utf-8", errors="ignore"))
        st_sort, _, raw_sort = await asgi_request(
            self.app,
            "GET",
            "/api/products",
            query={"sort": "discount"},
        )
        self.assertEqual(st_sort, 200)
        sorted_items = json.loads(raw_sort)
        self.assertGreater(sorted_items[0]["discount_percent"] or 0, 0)

        # 5. Payment webhook security: 503 when PAYMENT_SECRET_KEY unset, 401 on substring/invalid token, 200 on exact match
        st_ord, _, raw_ord = await asgi_request(
            self.app,
            "POST",
            "/api/orders",
            json_body={
                "customer_name": "Webhook Buyer <Test>",
                "customer_phone": "+77012223344",
                "items": [{"product_id": created_id, "quantity": 1}],
            },
        )
        self.assertEqual(st_ord, 201)
        ord_num = json.loads(raw_ord)["order_number"]

        prev_secret = os.environ.pop("PAYMENT_SECRET_KEY", None)
        try:
            st_no_secret, _, _ = await asgi_request(
                self.app,
                "POST",
                "/api/payments/webhook",
                json_body={"order_number": ord_num, "status": "paid"},
            )
            self.assertEqual(st_no_secret, 503)

            os.environ["PAYMENT_SECRET_KEY"] = "bank-secret-hmac-2026"

            # Substring bypass attempt must fail with 401
            st_substr, _, _ = await asgi_request(
                self.app,
                "POST",
                "/api/payments/webhook",
                headers={"X-Payment-Signature": "prefix-bank-secret-hmac-2026-suffix"},
                json_body={"order_number": ord_num, "status": "paid"},
            )
            self.assertEqual(st_substr, 401)

            # Exact secret succeeds and marks order paid
            st_valid, _, raw_valid = await asgi_request(
                self.app,
                "POST",
                "/api/payments/webhook",
                headers={"X-Payment-Signature": "bank-secret-hmac-2026"},
                json_body={"order_number": ord_num, "status": "paid", "payment_id": "TXN-777"},
            )
            self.assertEqual(st_valid, 200)
            self.assertEqual(json.loads(raw_valid)["order_status"], "paid")

            # Subsequent failed callback must NOT downgrade an already-paid order to cancelled
            st_dup_fail, _, raw_dup_fail = await asgi_request(
                self.app,
                "POST",
                "/api/payments/webhook",
                headers={"Authorization": "Bearer bank-secret-hmac-2026"},
                json_body={"order_number": ord_num, "status": "failed"},
            )
            self.assertEqual(st_dup_fail, 200)
            self.assertEqual(json.loads(raw_dup_fail)["order_status"], "paid")
        finally:
            if prev_secret is not None:
                os.environ["PAYMENT_SECRET_KEY"] = prev_secret
            else:
                os.environ.pop("PAYMENT_SECRET_KEY", None)


    async def test_epay_card_payment_flow(self):
        from unittest import mock
        from backend import epay

        for key in ("EPAY_MODE", "EPAY_CLIENT_ID", "EPAY_CLIENT_SECRET", "EPAY_TERMINAL_ID"):
            os.environ.pop(key, None)
        try:
            # Без ключей оплата картой скрыта, init отклоняется
            st, _, raw = await asgi_request(self.app, "GET", "/api/payments/config")
            self.assertEqual(st, 200)
            self.assertFalse(json.loads(raw)["card"]["enabled"])

            _, _, raw_list = await asgi_request(self.app, "GET", "/api/products")
            product = json.loads(raw_list)[0]
            st, _, raw = await asgi_request(
                self.app, "POST", "/api/orders",
                json_body={
                    "customer_name": "Покупатель",
                    "customer_phone": "+7 701 111 22 33",
                    "items": [{"product_id": product["id"], "price": product["price"], "quantity": 1}],
                    "payment_method": "card",
                },
            )
            self.assertEqual(st, 201, raw)
            order = json.loads(raw)
            number = order["order_number"]
            st, _, _ = await asgi_request(self.app, "POST", "/api/payments/epay/init", json_body={"order_number": number})
            self.assertEqual(st, 503)

            # Тестовый режим включается только явно
            os.environ["EPAY_MODE"] = "test"
            st, _, raw = await asgi_request(self.app, "GET", "/api/payments/config")
            cfg = json.loads(raw)["card"]
            self.assertTrue(cfg["enabled"])
            self.assertTrue(cfg["test_mode"])
            self.assertIn("test-epay", cfg["js_url"])

            fake_token = {"access_token": "tok", "expires_in": 7200, "token_type": "Bearer"}
            with mock.patch.object(epay, "get_payment_token", return_value=fake_token) as gt:
                st, _, raw = await asgi_request(self.app, "POST", "/api/payments/epay/init", json_body={"order_number": number})
            self.assertEqual(st, 200, raw)
            pay = json.loads(raw)["payment"]
            invoice = pay["invoiceId"]
            self.assertTrue(invoice.isdigit())
            self.assertEqual(pay["amount"], order["total_amount"])
            self.assertEqual(pay["auth"], fake_token)
            self.assertEqual(pay["phone"], "77011112233")
            self.assertIn(f"/payment/success?order={number}", pay["backLink"])
            gt.assert_called_once_with(invoice, order["total_amount"])

            # Поддельная подпись отклоняется
            bad = {"code": "ok", "reasonCode": 0, "invoiceId": invoice, "amount": order["total_amount"], "secret_hash": "x"}
            st, _, _ = await asgi_request(self.app, "POST", "/api/payments/epay/callback", json_body=bad)
            self.assertEqual(st, 401)

            good = dict(bad, secret_hash=epay.secret_hash(invoice), reference="123456", cardMask="440043...0128")

            # Банк не подтвердил статус — заказ остаётся неоплаченным
            with mock.patch.object(epay, "check_status", return_value={"statusName": "REJECT", "amount": order["total_amount"]}):
                st, _, _ = await asgi_request(self.app, "POST", "/api/payments/epay/callback", json_body=good)
            self.assertEqual(st, 200)
            st, _, raw = await asgi_request(self.app, "GET", f"/api/payments/status/{number}")
            self.assertEqual(json.loads(raw)["status"], "pending")

            # Сумма не совпадает — не оплачен
            with mock.patch.object(epay, "check_status", return_value={"statusName": "CHARGE", "amount": 1}):
                await asgi_request(self.app, "POST", "/api/payments/epay/callback", json_body=good)
            st, _, raw = await asgi_request(self.app, "GET", f"/api/payments/status/{number}")
            self.assertEqual(json.loads(raw)["status"], "pending")

            # Подтверждено банком — оплачен
            with mock.patch.object(epay, "check_status", return_value={"statusName": "CHARGE", "amount": order["total_amount"]}):
                st, _, _ = await asgi_request(self.app, "POST", "/api/payments/epay/callback", json_body=good)
            self.assertEqual(st, 200)
            st, _, raw = await asgi_request(self.app, "GET", f"/api/payments/status/{number}")
            res = json.loads(raw)
            self.assertEqual(res["status"], "paid")
            self.assertNotIn("customer_phone", res)

            # Повторная оплата оплаченного заказа невозможна
            st, _, _ = await asgi_request(self.app, "POST", "/api/payments/epay/init", json_body={"order_number": number})
            self.assertEqual(st, 409)
        finally:
            os.environ.pop("EPAY_MODE", None)

    async def test_order_email_sent_with_full_details(self):
        from unittest import mock
        from backend import order_email

        os.environ["SMTP_USER"] = "shop@example.com"
        os.environ["SMTP_PASSWORD"] = "abcd efgh ijkl mnop"
        sent = []

        class FakeSMTP:
            def __init__(self, *a, **k): pass
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def starttls(self, **k): pass
            def login(self, user, pwd): sent.append(("login", user, pwd))
            def send_message(self, msg): sent.append(("msg", msg))

        try:
            _, _, raw_list = await asgi_request(self.app, "GET", "/api/products")
            product = json.loads(raw_list)[0]
            with mock.patch.object(order_email.smtplib, "SMTP", FakeSMTP):
                st, _, raw = await asgi_request(
                    self.app, "POST", "/api/orders",
                    json_body={
                        "customer_name": "Айгерим Садыкова",
                        "customer_phone": "+7 701 234 56 78",
                        "customer_email": "aigerim@example.com",
                        "items": [{"product_id": product["id"], "price": product["price"], "quantity": 2}],
                        "payment_method": "kaspi",
                        "delivery_address": "Курьер по Астане: Астана, Кабанбай батыра, 11",
                        "delivery_method": "courier",
                        "delivery_city": "Астана",
                        "delivery_street": "Кабанбай батыра, 11",
                        "delivery_apartment": "45",
                        "comment": "Подарочная упаковка",
                    },
                )
                self.assertEqual(st, 201, raw)
                for _ in range(50):
                    if any(k == "msg" for k, *_ in sent):
                        break
                    await asyncio.sleep(0.05)
            msg = [e[1] for e in sent if e[0] == "msg"][0]
            self.assertIn(("login", "shop@example.com", "abcdefghijklmnop"), sent)
            self.assertEqual(msg["To"], "chroma4ez@gmail.com")
            self.assertEqual(msg["Reply-To"], "aigerim@example.com")
            self.assertIn("Айгерим Садыкова", msg["Subject"])
            body = msg.get_body(preferencelist=("html",)).get_content()
            for needle in ("Кабанбай батыра, 11, кв./офис 45", "Астана", "Подарочная упаковка",
                           product["name"], "2 шт.", "+7 701 234 56 78", "Курьер по Астане"):
                self.assertIn(needle, body)
        finally:
            os.environ.pop("SMTP_USER", None)
            os.environ.pop("SMTP_PASSWORD", None)

    async def test_admin_notification_settings(self):
        from unittest import mock
        from backend import notify_settings

        for k in ("SMTP_USER", "SMTP_PASSWORD", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"):
            os.environ.pop(k, None)
        st, _, _ = await asgi_request(self.app, "GET", "/api/admin/notifications")
        self.assertIn(st, (401, 403))

        admin = await self._login("admin", "AdminStrongPass123!", client_ip="127.0.0.9")
        h = {"Authorization": f"Bearer {admin['access_token']}"}
        st, _, raw = await asgi_request(self.app, "GET", "/api/admin/notifications", headers=h)
        self.assertEqual(st, 200, raw)
        self.assertFalse(json.loads(raw)["email"]["ready"])

        st, _, raw = await asgi_request(self.app, "POST", "/api/admin/notifications/email", headers=h,
                                        json_body={"user": "shop@gmail.com", "password": "abc"})
        self.assertEqual(st, 400)
        st, _, raw = await asgi_request(self.app, "POST", "/api/admin/notifications/email", headers=h,
                                        json_body={"user": "shop@gmail.com", "password": "abcd efgh ijkl mnop"})
        self.assertEqual(st, 200, raw)
        self.assertTrue(json.loads(raw)["email"]["ready"])
        self.assertNotIn(b"abcdefghijklmnop", raw)
        self.assertEqual(notify_settings.get("smtp_password"), "abcdefghijklmnop")

        with mock.patch.object(notify_settings, "check_token", return_value=(True, "@aru_bot")), \
             mock.patch.object(notify_settings, "detect_chat", return_value=("-100123", "Aru Stone заказы")):
            st, _, raw = await asgi_request(self.app, "POST", "/api/admin/notifications/telegram", headers=h,
                                            json_body={"token": "111:SECRET"})
        self.assertEqual(st, 200, raw)
        self.assertTrue(json.loads(raw)["telegram"]["ready"])
        self.assertNotIn(b"SECRET", raw)

        st, _, raw = await asgi_request(self.app, "POST", "/api/admin/notifications/telegram", headers=h,
                                        json_body={"disconnect": True})
        self.assertFalse(json.loads(raw)["telegram"]["ready"])
        await asgi_request(self.app, "POST", "/api/admin/notifications/email", headers=h, json_body={"disconnect": True})

    async def test_telegram_order_photos_and_plain_whatsapp_greeting(self):
        from unittest import mock
        from urllib.parse import unquote
        from backend import notify_settings, order_email
        from backend.routers import orders as orders_router

        link = order_email.whatsapp_link("8 701 234 56 78", "Садыкова Айгерим", "ARU-1")
        self.assertTrue(link.startswith("https://wa.me/77012345678?text="))
        text = unquote(link.split("text=")[1])
        self.assertEqual(text, "Здравствуйте!")

        calls = []
        os.environ["TELEGRAM_BOT_TOKEN"] = "1:x"
        os.environ["TELEGRAM_CHAT_ID"] = "-100"
        try:
            with mock.patch.object(notify_settings, "_telegram_call",
                                   side_effect=lambda m, p=None, token=None: calls.append((m, p)) or {"ok": True}):
                await orders_router._notify_new_order(
                    order_number="ARU-1", customer_name="Айгерим", customer_phone="+77012345678",
                    total_amount=450000, payment_method="kaspi_link", delivery_address="Астана",
                    items=[{"name": "Колье из граната", "price": 250000, "quantity": 1, "image": "/products/garnet-necklace-1.jpg"},
                           {"name": "Колье с гранатовой каплей", "price": 200000, "quantity": 1, "image": "/products/garnet-drop-necklace-1.jpg"}],
                )
        finally:
            os.environ.pop("TELEGRAM_BOT_TOKEN", None)
            os.environ.pop("TELEGRAM_CHAT_ID", None)
        methods = [m for m, _ in calls]
        self.assertEqual(methods, ["sendMessage", "sendMediaGroup"])
        media = calls[1][1]["media"]
        self.assertEqual(media[0]["media"], "https://aru-stone.kz/products/garnet-necklace-1-lg.jpg")
        self.assertIn("Колье из граната × 1", media[0]["caption"])
        self.assertNotIn("ARU-1", calls[0][1]["text"].split("WhatsApp")[-1])

    async def test_product_options_priced_by_catalog(self):
        _, _, raw_list = await asgi_request(self.app, "GET", "/api/products")
        products = json.loads(raw_list)
        choker = next(p for p in products if p["name"] == "Чокер из чёрной шпинели с зелёной подвеской")
        self.assertEqual([o["label"] for o in choker["options"]], ["Комплект", "Чокер", "Серьги", "Подвеска"])
        ring = next(p for p in products if p["name"] == "Кольцо с сапфиром")
        self.assertEqual(ring["category"], "КОЛЬЦА")
        self.assertEqual(ring["options"], [])

        base = {"customer_name": "Айгерим Садыкова", "customer_phone": "+7 701 234 56 78",
                "payment_method": "kaspi_link", "delivery_address": "Астана"}
        # клиент прислал заниженную цену — сервер берёт цену варианта из каталога
        st, _, raw = await asgi_request(self.app, "POST", "/api/orders", json_body=dict(base, items=[
            {"product_id": choker["id"], "price": 1, "quantity": 2, "option": "Серьги"},
            {"product_id": choker["id"], "price": 1, "quantity": 1, "option": "Комплект"},
            {"product_id": ring["id"], "quantity": 1},
        ]))
        self.assertEqual(st, 201, raw)
        order = json.loads(raw)
        self.assertEqual(order["total_amount"], 2 * 40000 + 110000 + 280000)

        st, _, raw = await asgi_request(self.app, "POST", "/api/orders", json_body=dict(base, items=[
            {"product_id": choker["id"], "quantity": 1, "option": "Браслет"}]))
        self.assertEqual(st, 400, raw)

    async def test_link_preview_page_for_messengers(self):
        _, _, raw_list = await asgi_request(self.app, "GET", "/api/products")
        product = next(p for p in json.loads(raw_list) if p.get("options"))
        st, _, raw = await asgi_request(self.app, "GET", f"/api/og/product/{product['id']}")
        self.assertEqual(st, 200)
        page = raw.decode()
        self.assertIn('property="og:title"', page)
        self.assertIn('property="og:image" content="https://aru-stone.kz/products/', page)
        self.assertIn("₸", page)
        st, _, _ = await asgi_request(self.app, "GET", "/api/og/product/999999")
        self.assertEqual(st, 404)

if __name__ == "__main__":
    unittest.main()
