from sqlalchemy import func, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from .auth import get_password_hash
from .config import ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME, UPLOAD_ROOT
from .logger import logger
from .models import Product, User

INITIAL_PRODUCTS = [
    {
        "name": "Колье из граната",
        "price": 50000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный гранат, позолоченные бусины",
        "description": "Колье из натурального граната с огранкой и позолоченными бусинами. Глубокий винный цвет камня красиво играет на свету. Ручная сборка.",
        "image": "/products/garnet-necklace-1.jpg",
        "images": [
            "/products/garnet-necklace-1.jpg",
            "/products/garnet-necklace-2.jpg",
        ],
    },
    {
        "name": "Позолоченные серьги с малахитом",
        "price": 28900,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный малахит, латунь с золочением 18К",
        "length": "4.2 см",
        "weight": "9 г",
        "description": "Серьги-трансформеры с цепочками и сферами из натурального узорчатого малахита глубокого зеленого цвета. Позолота 18 карат.",
        "image": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop",
    },
    {
        "name": "Позолоченные серьги-пальмы АР-ДЕКО с малахитом",
        "price": 36800,
        "category": "СЕРЬГИ",
        "collection": "АР-ДЕКО",
        "material": "Малахит, ювелирная латунь, позолота 24К",
        "length": "5.5 см",
        "weight": "12 г",
        "description": "Коллекционные геометрические длинные серьги с инкрустацией натуральным малахитом в стиле эпохи ар-деко. Ручная огранка камней.",
        "image": "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&h=700&fit=crop",
    },
    {
        "name": "Браслет из лунного камня и серебра БАЗОВАЯ",
        "price": 24500,
        "category": "БРАСЛЕТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Природный адуляр, серебро 925 пробы",
        "size": "16–19 см",
        "weight": "11 г",
        "description": "Лаконичный браслет ручной работы из переливающегося природного лунного камня с серебряными шармиками.",
        "image": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop",
    },
    {
        "name": "Кафф с жемчугом и фианитами БАРОККО",
        "price": 19800,
        "category": "КАФФЫ",
        "collection": "БАРОККО",
        "material": "Культивированный барочный жемчуг, фианиты, позолота 18К",
        "size": "Диаметр 1.8 см",
        "weight": "4 г",
        "description": "Изящный ушной кафф без прокола с натуральным барочным культивированным жемчугом и микро-инкрустацией.",
        "image": "https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&h=700&fit=crop",
    },
    {
        "name": "Широкое кольцо с дымчатым кварцем ДИКАЯ ПРИРОДА",
        "price": 26000,
        "category": "КОЛЬЦА",
        "collection": "ДИКАЯ ПРИРОДА",
        "material": "Раухтопаз (дымчатый кварц), фактурная позолоченная латунь",
        "size": "Регулируемый 16–18.5",
        "weight": "14 г",
        "description": "Фактурное кольцо из ювелирного сплава с крупным натуральным кристаллом раухтопаза необработанной природной формы.",
        "image": "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=700&fit=crop",
    },
    {
        "name": "Браслет манжета с черным ониксом АР-ДЕКО",
        "price": 31500,
        "category": "БРАСЛЕТЫ",
        "collection": "АР-ДЕКО",
        "material": "Полированный черный оникс, позолота 18К",
        "size": "Ширина 2.4 см",
        "weight": "26 г",
        "description": "Строгий графичный браслет с пластинами из полированного черного оникса и золотистыми контурами.",
        "image": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=700&fit=crop",
    },
    {
        "name": "Кольцо с розовым мадагаскарским кварцем БАЗОВАЯ",
        "price": 18500,
        "category": "КОЛЬЦА",
        "collection": "БАЗОВАЯ",
        "material": "Мадагаскарский розовый кварц, позолота 18К",
        "size": "16.5 / 17.5",
        "weight": "7 г",
        "description": "Нежный кабошон прозрачно-розового кварца в минималистичной позолоченной оправе ручной полировки.",
        "image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=700&fit=crop",
    },
    {
        "name": "Кафф с цепочкой и зеленым турмалином АР-ДЕКО",
        "price": 22400,
        "category": "КАФФЫ",
        "collection": "АР-ДЕКО",
        "material": "Зеленый турмалин, латунь с позолотой 24К",
        "length": "Подвеска 5 см",
        "weight": "5 г",
        "description": "Асимметричный кафф с ниспадающей тонкой цепочкой и каплей натурального турмалина.",
        "image": "https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=600&h=700&fit=crop",
    },
    {
        "name": "Многорядный браслет из бирюзы ДИКАЯ ПРИРОДА",
        "price": 29800,
        "category": "БРАСЛЕТЫ",
        "collection": "ДИКАЯ ПРИРОДА",
        "material": "Аризонская бирюза, чеканные латунные бусины",
        "size": "17–20 см",
        "weight": "22 г",
        "description": "Аутентичный браслет из натуральной аризонской бирюзы и чеканных латунных бусин ручной ковки.",
        "image": "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600&h=700&fit=crop",
    },
    {
        "name": "Кольцо-печатка с сердоликом АР-ДЕКО",
        "price": 23500,
        "category": "КОЛЬЦА",
        "collection": "АР-ДЕКО",
        "material": "Натуральный сердолик, позолота 18К",
        "size": "17 / 18",
        "weight": "10 г",
        "description": "Винтажная печатка с теплым янтарно-оранжевым сердоликом ручной огранки и геометрической гравировкой.",
        "image": "https://images.unsplash.com/photo-1608042314453-ae338d80c427?w=600&h=700&fit=crop",
    },
    {
        "name": "Серьги-капли с аметистом СКИДКИ",
        "price": 17200,
        "old_price": 21500,
        "discount_percent": 20,
        "category": "СКИДКИ",
        "collection": "БАРОККО",
        "material": "Природный аметист, позолота 18К",
        "length": "3.8 см",
        "weight": "8 г",
        "description": "Специальная цена на серьги из фиолетового природного аметиста в стиле барокко.",
        "image": "https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=600&h=700&fit=crop",
    },
    {
        "name": "Колье-галстук с тигровым глазом НОВИНКИ",
        "price": 33000,
        "category": "НОВИНКИ",
        "collection": "ДИКАЯ ПРИРОДА",
        "material": "Тигровый глаз, латунь с золочением 24К",
        "length": "52 см",
        "weight": "19 г",
        "description": "Новинка сезона — трансформируемое колье-галстук с переливающимися камнями тигрового глаза.",
        "image": "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&h=700&fit=crop",
    },
]

# Подарочные сертификаты: фирменные картинки лежат во frontend/public/certificates
# и отдаются nginx вместе со сборкой фронтенда.
CERTIFICATE_AMOUNTS = [25000, 50000, 75000, 100000, 150000, 200000]


def _format_amount(amount: int) -> str:
    return f"{amount:,}".replace(",", " ")


def certificate_product(amount: int) -> dict:
    return {
        "name": f"Подарочный сертификат на {_format_amount(amount)} ₸",
        "price": amount,
        "category": "СЕРТИФИКАТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Дизайнерский картон, фирменный конверт",
        "description": (
            f"Подарочный сертификат Aru Stone номиналом {_format_amount(amount)} ₸ "
            "в фирменном конверте. Можно обменять на любые украшения из коллекции."
        ),
        "image": f"/certificates/certificate-{amount}.jpg",
    }


INITIAL_PRODUCTS.extend(certificate_product(a) for a in CERTIFICATE_AMOUNTS)

# Файл-отметка: обновление сертификатов в уже работающей базе выполняется один раз.
# Если позже администратор удалит какой-то номинал, при перезапуске он не вернётся.
_CERTIFICATES_MARKER = UPLOAD_ROOT / ".certificates_v2_done"


async def _sync_certificates(db: AsyncSession) -> None:
    if _CERTIFICATES_MARKER.exists():
        return

    result = await db.execute(select(Product).where(Product.category == "СЕРТИФИКАТЫ"))
    existing = result.scalars().all()
    by_price = {}
    for product in existing:
        by_price.setdefault(product.price, product)

    changed = 0
    for amount in CERTIFICATE_AMOUNTS:
        data = certificate_product(amount)
        product = by_price.get(amount)
        if product is None:
            product = Product(
                name=data["name"],
                price=amount,
                category=data["category"],
                collection=data["collection"],
                material=data["material"],
                description=data["description"],
                image=data["image"],
                in_stock=True,
            )
            product.images = [data["image"]]
            db.add(product)
            changed += 1
        elif product.image != data["image"]:
            product.name = data["name"]
            product.material = data["material"]
            product.description = data["description"]
            product.image = data["image"]
            product.images = [data["image"]]
            changed += 1

    if changed:
        await db.commit()
        logger.info(f"Подарочные сертификаты обновлены: {changed} шт.")

    try:
        _CERTIFICATES_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _CERTIFICATES_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления сертификатов: {exc}")


# Колье из граната вместо «Позолоченного колье с шарами», чокер из барочного жемчуга убран.
# Выполняется один раз (файл-отметка в uploads), чтобы последующие правки в админке не затирались.
_NECKLACES_MARKER = UPLOAD_ROOT / ".necklaces_v1_done"
_GARNET = INITIAL_PRODUCTS[0]


async def _sync_necklaces(db: AsyncSession) -> None:
    if _NECKLACES_MARKER.exists():
        return

    changed = 0
    result = await db.execute(select(Product).where(Product.name == _GARNET["name"]))
    garnet = result.scalars().first()

    if garnet is None:
        result = await db.execute(
            select(Product).where(Product.name.startswith("Позолоченное колье с шарами"))
        )
        garnet = result.scalars().first()
        if garnet is None:
            garnet = Product(name=_GARNET["name"], price=_GARNET["price"],
                             category=_GARNET["category"], collection=_GARNET["collection"],
                             image=_GARNET["image"])
            db.add(garnet)
        garnet.name = _GARNET["name"]
        garnet.price = _GARNET["price"]
        garnet.old_price = None
        garnet.discount_percent = None
        garnet.category = _GARNET["category"]
        garnet.collection = _GARNET["collection"]
        garnet.material = _GARNET["material"]
        garnet.length = None
        garnet.weight = None
        garnet.size = None
        garnet.description = _GARNET["description"]
        garnet.image = _GARNET["image"]
        garnet.images = _GARNET["images"]
        garnet.in_stock = True
        garnet.expected_date = None
        changed += 1

    result = await db.execute(
        select(Product).where(Product.name.startswith("Колье-чокер из барочного жемчуга"))
    )
    for old in result.scalars().all():
        await db.delete(old)
        changed += 1

    if changed:
        await db.commit()
        logger.info(f"Колье обновлены: {changed} изменений")

    try:
        _NECKLACES_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NECKLACES_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления колье: {exc}")


# Фото колье из граната: вместо выреза на белом — два ракурса на манекене (v2).
_NECKLACE_PHOTOS_MARKER = UPLOAD_ROOT / ".necklace_photos_v2_done"


async def _sync_necklace_photos(db: AsyncSession) -> None:
    if _NECKLACE_PHOTOS_MARKER.exists():
        return
    result = await db.execute(select(Product).where(Product.name == _GARNET["name"]))
    changed = 0
    for product in result.scalars().all():
        if product.images != _GARNET["images"] or product.image != _GARNET["image"]:
            product.image = _GARNET["image"]
            product.images = _GARNET["images"]
            changed += 1
    if changed:
        await db.commit()
        logger.info(f"Фото колье из граната обновлены: {changed} шт.")
    try:
        _NECKLACE_PHOTOS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NECKLACE_PHOTOS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления фото колье: {exc}")


_URL_REPLACEMENTS = {
    "https://images.unsplash.com/photo-1515562141589-67f0d569b6e5?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&h=700&fit=crop",
    "https://images.unsplash.com/photo-1599459183200-59c3fd3c3c3e?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&h=700&fit=crop",
}


async def seed_data(db: AsyncSession):
    """Инициализация администратора и первоначального каталога товаров (безопасно при --workers > 1)."""
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        await db.execute(text("SELECT pg_advisory_xact_lock(8842102)"))

    result = await db.execute(select(User).where(User.username == ADMIN_USERNAME))
    admin = result.scalars().first()

    if not admin:
        admin = User(
            username=ADMIN_USERNAME,
            email=ADMIN_EMAIL,
            hashed_password=get_password_hash(ADMIN_PASSWORD),
            is_admin=True,
        )
        db.add(admin)
        try:
            await db.commit()
            logger.info(f"Создан администратор по умолчанию: {ADMIN_USERNAME}")
        except IntegrityError:
            await db.rollback()
            logger.info(f"Администратор '{ADMIN_USERNAME}' уже создан параллельным воркером")
    else:
        logger.info(f"Администратор '{ADMIN_USERNAME}' уже существует в базе")

    product_count_res = await db.execute(select(func.count(Product.id)))
    product_count = product_count_res.scalar() or 0

    if product_count == 0:
        for p in INITIAL_PRODUCTS:
            product_obj = Product(
                name=p["name"],
                price=p["price"],
                old_price=p.get("old_price"),
                discount_percent=p.get("discount_percent"),
                category=p["category"],
                collection=p["collection"],
                material=p.get("material"),
                length=p.get("length"),
                size=p.get("size"),
                weight=p.get("weight"),
                description=p["description"],
                image=p["image"],
                in_stock=True,
            )
            product_obj.images = p.get("images") or [p["image"]]
            db.add(product_obj)
        await db.commit()
        logger.info(
            f"В базу данных успешно загружено {len(INITIAL_PRODUCTS)} стартовых товаров"
        )
    else:
        existing_res = await db.execute(select(Product))
        existing_products = existing_res.scalars().all()
        updated_count = 0
        for p in existing_products:
            if p.image in _URL_REPLACEMENTS:
                p.image = _URL_REPLACEMENTS[p.image]
                updated_count += 1
            if p.images:
                new_images = [_URL_REPLACEMENTS.get(img, img) for img in p.images]
                if new_images != p.images:
                    p.images = new_images
                    updated_count += 1
        if updated_count > 0:
            await db.commit()
            logger.info(
                f"Автоматически обновлено {updated_count} устаревших ссылок на изображения в базе данных"
            )
        else:
            logger.info(f"В каталоге уже содержится {len(existing_products)} товаров")

    await _sync_certificates(db)
    await _sync_necklaces(db)
    await _sync_necklace_photos(db)
