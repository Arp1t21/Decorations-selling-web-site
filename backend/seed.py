from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from .models import User, Product
from .auth import get_password_hash
from .config import ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_EMAIL
from .logger import logger

INITIAL_PRODUCTS = [
    {
        "name": "Позолоченное колье с шарами БАЗОВАЯ",
        "price": 34500,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "description": "Изящное длинное колье с подвесными сферами из натурального латунного сплава с гальваническим золочением 24 карата. Ручная сборка.",
        "image": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop"
    },
    {
        "name": "Позолоченные серьги с малахитом",
        "price": 28900,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "description": "Серьги-трансформеры с цепочками и сферами из натурального узорчатого малахита глубокого зеленого цвета. Позолота 18 карат.",
        "image": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop"
    },
    {
        "name": "Позолоченные серьги-пальмы АР-ДЕКО с малахитом",
        "price": 36800,
        "category": "СЕРЬГИ",
        "collection": "АР-ДЕКО",
        "description": "Коллекционные геометрические длинные серьги с инкрустацией натуральным малахитом в стиле эпохи ар-деко. Ручная огранка камней.",
        "image": "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&h=700&fit=crop"
    },
    {
        "name": "Браслет из лунного камня и серебра БАЗОВАЯ",
        "price": 24500,
        "category": "БРАСЛЕТЫ",
        "collection": "БАЗОВАЯ",
        "description": "Лаконичный браслет ручной работы из переливающегося природного лунного камня с серебряными шармиками.",
        "image": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop"
    },
    {
        "name": "Кафф с жемчугом и фианитами БАРОККО",
        "price": 19800,
        "category": "КАФФЫ",
        "collection": "БАРОККО",
        "description": "Изящный ушной кафф без прокола с натуральным барочным культивированным жемчугом и микро-инкрустацией.",
        "image": "https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&h=700&fit=crop"
    },
    {
        "name": "Широкое кольцо с дымчатым кварцем ДИКАЯ ПРИРОДА",
        "price": 26000,
        "category": "КОЛЬЦА",
        "collection": "ДИКАЯ ПРИРОДА",
        "description": "Фактурное кольцо из ювелирного сплава с крупным натуральным кристаллом раухтопаза необработанной природной формы.",
        "image": "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=700&fit=crop"
    },
    {
        "name": "Колье-чокер из барочного жемчуга БАРОККО",
        "price": 42000,
        "category": "КОЛЬЕ",
        "collection": "БАРОККО",
        "description": "Эксклюзивное колье из крупного барочного жемчуга неправильной формы с позолоченным замком-тоглом.",
        "image": "https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&h=700&fit=crop"
    },
    {
        "name": "Браслет манжета с черным ониксом АР-ДЕКО",
        "price": 31500,
        "category": "БРАСЛЕТЫ",
        "collection": "АР-ДЕКО",
        "description": "Строгий графичный браслет с пластинами из полированного черного оникса и золотистыми контурами.",
        "image": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=700&fit=crop"
    },
    {
        "name": "Кольцо с розовым мадагаскарским кварцем БАЗОВАЯ",
        "price": 18500,
        "category": "КОЛЬЦА",
        "collection": "БАЗОВАЯ",
        "description": "Нежный кабошон прозрачно-розового кварца в минималистичной позолоченной оправе ручной полировки.",
        "image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=700&fit=crop"
    },
    {
        "name": "Кафф с цепочкой и зеленым турмалином АР-ДЕКО",
        "price": 22400,
        "category": "КАФФЫ",
        "collection": "АР-ДЕКО",
        "description": "Асимметричный кафф с ниспадающей тонкой цепочкой и каплей натурального турмалина.",
        "image": "https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=600&h=700&fit=crop"
    },
    {
        "name": "Многорядный браслет из бирюзы ДИКАЯ ПРИРОДА",
        "price": 29800,
        "category": "БРАСЛЕТЫ",
        "collection": "ДИКАЯ ПРИРОДА",
        "description": "Аутентичный браслет из натуральной аризонской бирюзы и чеканных латунных бусин ручной ковки.",
        "image": "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600&h=700&fit=crop"
    },
    {
        "name": "Кольцо-печатка с сердоликом АР-ДЕКО",
        "price": 23500,
        "category": "КОЛЬЦА",
        "collection": "АР-ДЕКО",
        "description": "Винтажная печатка с теплым янтарно-оранжевым сердоликом ручной огранки и геометрической гравировкой.",
        "image": "https://images.unsplash.com/photo-1608042314453-ae338d80c427?w=600&h=700&fit=crop"
    },
    {
        "name": "Подарочный сертификат на 25 000 ₸",
        "price": 25000,
        "category": "СЕРТИФИКАТЫ",
        "collection": "БАЗОВАЯ",
        "description": "Электронный или дизайнерский подарочный сертификат в фирменном конверте с сургучной печатью Aru Stone.",
        "image": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&h=700&fit=crop"
    },
    {
        "name": "Серьги-капли с аметистом СКИДКИ",
        "price": 17200,
        "category": "СКИДКИ",
        "collection": "БАРОККО",
        "description": "Специальная цена на серьги из фиолетового природного аметиста в стиле барокко.",
        "image": "https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=600&h=700&fit=crop"
    },
    {
        "name": "Колье-галстук с тигровым глазом НОВИНКИ",
        "price": 33000,
        "category": "НОВИНКИ",
        "collection": "ДИКАЯ ПРИРОДА",
        "description": "Новинка сезона — трансформируемое колье-галстук с переливающимися камнями тигрового глаза.",
        "image": "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&h=700&fit=crop"
    }
]

async def seed_data(db: AsyncSession):
    """Инициализация администратора и первоначального каталога товаров"""
    # 1. Проверяем наличие администратора
    result = await db.execute(select(User).where(User.username == ADMIN_USERNAME))
    admin = result.scalars().first()

    if not admin:
        hashed = get_password_hash(ADMIN_PASSWORD)
        admin = User(
            username=ADMIN_USERNAME,
            email=ADMIN_EMAIL,
            hashed_password=hashed,
            is_admin=True
        )
        db.add(admin)
        await db.commit()
        logger.info(f"Создан администратор по умолчанию: {ADMIN_USERNAME}")
    else:
        logger.info(f"Администратор '{ADMIN_USERNAME}' уже существует в базе")

    # 2. Проверяем наличие товаров
    result = await db.execute(select(Product))
    existing_products = result.scalars().all()

    if not existing_products:
        for p in INITIAL_PRODUCTS:
            product_obj = Product(
                name=p["name"],
                price=p["price"],
                category=p["category"],
                collection=p["collection"],
                description=p["description"],
                image=p["image"],
                in_stock=True
            )
            db.add(product_obj)
        await db.commit()
        logger.info(f"В базу данных успешно загружено {len(INITIAL_PRODUCTS)} стартовых товаров")
    else:
        # Автоматическое исправление устаревших/битых ссылок Unsplash в существующих товарах
        URL_REPLACEMENTS = {
            "https://images.unsplash.com/photo-1515562141589-67f0d569b6e5?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&h=700&fit=crop",
            "https://images.unsplash.com/photo-1599459183200-59c3fd3c3c3e?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&h=700&fit=crop",
        }
        updated_count = 0
        for p in existing_products:
            if p.image in URL_REPLACEMENTS:
                p.image = URL_REPLACEMENTS[p.image]
                updated_count += 1
            if p.images:
                new_images = [URL_REPLACEMENTS.get(img, img) for img in p.images]
                if new_images != p.images:
                    p.images = new_images
                    updated_count += 1
        if updated_count > 0:
            await db.commit()
            logger.info(f"Автоматически обновлено {updated_count} устаревших ссылок на изображения в базе данных")
        else:
            logger.info(f"В каталоге уже содержится {len(existing_products)} товаров")
