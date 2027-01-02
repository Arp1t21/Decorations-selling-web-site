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
        "price": 250000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный гранат",
        "description": "Колье из гранёного граната глубокого винного цвета, который красиво играет на свету. В центре — рифлёные бусины-разделители. Собрано вручную.",
        "image": "/products/garnet-necklace-1.jpg",
        "images": [
            "/products/garnet-necklace-1.jpg",
            "/products/garnet-necklace-2.jpg",
        ],
    },
    {
        "name": "Колье из изумруда",
        "price": 320000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный изумруд",
        "description": "Колье из гранёных бусин-кубиков изумруда — от светлого до глубокого зелёного оттенка. В центре камни чередуются с рифлёными бусинами-разделителями. Собрано вручную.",
        "image": "/products/emerald-necklace-1.jpg",
        "images": [
            "/products/emerald-necklace-1.jpg",
            "/products/emerald-necklace-2.jpg",
            "/products/emerald-necklace-3.jpg",
            "/products/emerald-necklace-4.jpg",
            "/products/emerald-necklace-5.jpg",
        ],
    },
    {
        "name": "Колье из чёрной шпинели",
        "price": 95000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральная чёрная шпинель",
        "description": "Колье из мелкой гранёной чёрной шпинели с ярким блеском граней. В центре — одна рифлёная бусина. Универсальное украшение и на каждый день, и на вечер.",
        "image": "/products/spinel-necklace-1.jpg",
        "images": [
            "/products/spinel-necklace-1.jpg",
            "/products/spinel-necklace-2.jpg",
        ],
    },
    {
        "name": "Колье с бирюзой",
        "price": 120000,
        "category": "СОТУАРЫ",
        "collection": "БАЗОВАЯ",
        "material": "Бирюза, цепочка с шариками",
        "description": "Длинное колье на тонкой цепочке с бусинами бирюзы и блестящими металлическими шариками. Носится в два ряда, как на фото, или одной длинной нитью. Лёгкое украшение, которое легко сочетать с другими.",
        "image": "/products/turquoise-necklace-1.jpg",
        "images": [
            "/products/turquoise-necklace-1.jpg",
            "/products/turquoise-necklace-2.jpg",
        ],
    },
    {
        "name": "Колье из аметиста с подвеской",
        "price": 65000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный аметист, подвеска-спичка",
        "description": "Нить из гранёного аметиста нежного фиолетового оттенка с подвеской в виде спички с ярко-розовой головкой. Держатель подвески украшен мелкими камнями. Классический камень и игривая деталь в одном украшении.",
        "image": "/products/amethyst-necklace-1.jpg",
        "images": [
            "/products/amethyst-necklace-1.jpg",
            "/products/amethyst-necklace-2.jpg",
        ],
    },
    {
        "name": "Колье из граната с горным хрусталём",
        "price": 250000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный гранат, горный хрусталь",
        "description": "Длинное колье из гранёного граната глубокого винного оттенка с подвеской из крупного горного хрусталя. Держатель подвески украшен мелкими камнями. Собрано вручную.",
        "image": "/products/garnet-crystal-necklace-1.jpg",
        "images": [
            "/products/garnet-crystal-necklace-1.jpg",
            "/products/garnet-crystal-necklace-2.jpg",
            "/products/garnet-crystal-necklace-3.jpg",
        ],
    },
    {
        "name": "Длинное колье из коралла",
        "price": 280000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Коралл",
        "description": "Длинная нить из круглых бусин коралла насыщенного красного цвета. Колье можно носить в несколько рядов или завязать свободным узлом, как на фото. Собрано вручную.",
        "image": "/products/coral-long-necklace-1.jpg",
        "images": ["/products/coral-long-necklace-1.jpg"],
    },
    {
        "name": "Колье из коралла",
        "price": 250000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Коралл",
        "description": "Колье из гранёного коралла яркого красного цвета: к центру бусины становятся крупнее и чередуются с рифлёными бусинами-разделителями. Хорошо смотрится и отдельно, и вместе с другими украшениями.",
        "image": "/products/coral-necklace-1.jpg",
        "images": ["/products/coral-necklace-1.jpg"],
    },
    {
        "name": "Колье с гранатовой каплей",
        "price": 200000,
        "category": "СОТУАРЫ",
        "collection": "БАЗОВАЯ",
        "material": "Гранат",
        "description": "Длинная цепочка с гранёными бусинами граната и блестящими шариками. В центре — подвеска-капля из граната глубокого винного оттенка на ажурном держателе. Собрано вручную.",
        "image": "/products/garnet-drop-necklace-1.jpg",
        "images": [
            "/products/garnet-drop-necklace-1.jpg",
            "/products/garnet-drop-necklace-3.jpg",
        ],
    },
    {
        "name": "Трёхрядное колье из граната",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Гранат",
        "description": "Три нити гранёного граната глубокого винно-красного оттенка. Застёжка — кольцо: её можно носить сзади или вывести вперёд как акцент, как на третьем фото. Собрано вручную.",
        "image": "/products/garnet-triple-necklace-1.jpg",
        "images": [
            "/products/garnet-triple-necklace-1.jpg",
            "/products/garnet-triple-necklace-2.jpg",
            "/products/garnet-triple-necklace-3.jpg",
        ],
    },
    {
        "name": "Комплект с бирюзой: колье и серьги",
        "price": 200000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Бирюза",
        "description": "Трёхрядное колье из гранёной бирюзы с застёжкой-кольцом и подвеской-кистью под ажурным куполом. В комплекте серьги-кисти в том же стиле. Собрано вручную.",
        "image": "/products/turquoise-set-1.jpg",
        "images": [
            "/products/turquoise-set-1.jpg",
            "/products/turquoise-set-2.jpg",
            "/products/turquoise-set-3.jpg",
        ],
    },
    {
        "name": "Длинное колье с жемчугом и бирюзой",
        "price": 200000,
        "category": "СОТУАРЫ",
        "collection": "БАЗОВАЯ",
        "material": "Жемчуг, бирюза, цепочка",
        "description": "Длинная цепочка с жемчугом, бусинами бирюзы и блестящими шариками. Можно носить одной длинной нитью или сложить в два ряда, как на фото. Собрано вручную.",
        "image": "/products/pearl-turquoise-necklace-1.jpg",
        "images": [
            "/products/pearl-turquoise-necklace-1.jpg",
            "/products/pearl-turquoise-necklace-2.jpg",
        ],
    },
    {
        "name": "Серьги-пусеты с изумрудом",
        "price": 200000,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "material": "Изумруд",
        "description": "Пусеты с круглым гранёным изумрудом в гладкой оправе. С обратной стороны — ажурный узор в виде цветка, серьги держатся на гвоздике с заглушкой. Изображения — 3D-визуализация изделия.",
        "image": "/products/earrings-emerald-stud-1.jpg",
        "images": [
            "/products/earrings-emerald-stud-1.jpg",
            "/products/earrings-emerald-stud-2.jpg",
        ],
    },
    {
        "name": "Чокер из чёрной шпинели с зелёной подвеской",
        "price": 110000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральная чёрная шпинель",
        "description": "Чокер из мелкой гранёной чёрной шпинели с ярким блеском граней. Подвеска — три зелёных камня-багета на планке с мелкими камнями; её можно снять и носить чокер отдельно. В пару — серьги с такими же зелёными багетами. Комплект включает чокер, подвеску и серьги; каждое украшение можно купить и отдельно.",
        "options": [
            {"label": "Комплект", "price": 110000, "image": "/products/spinel-choker-green-1.jpg"},
            {"label": "Чокер", "price": 55000, "image": "/products/spinel-choker-green-full.jpg", "category": "КОЛЬЕ", "title": "Чокер из чёрной шпинели"},
            {"label": "Серьги", "price": 40000, "image": "/products/spinel-choker-green-earrings-v2.jpg", "category": "СЕРЬГИ", "title": "Серьги с зелёными камнями-багетами"},
            {"label": "Подвеска", "price": 30000, "image": "/products/spinel-choker-green-pendant-v2.jpg", "category": "ПОДВЕСКИ", "title": "Подвеска с зелёными камнями-багетами"},
        ],
        "image": "/products/spinel-choker-green-1.jpg",
        "images": [
            "/products/spinel-choker-green-1.jpg",
            "/products/spinel-choker-green-full.jpg",
            "/products/spinel-choker-green-2.jpg",
            "/products/spinel-choker-green-earrings-v2.jpg",
            "/products/spinel-choker-green-pendant-v2.jpg",
            "/products/spinel-choker-green-strand-v2.jpg",
        ],
    },
    {
        "name": "Чокер из чёрной шпинели с голубой подвеской",
        "price": 110000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральная чёрная шпинель",
        "description": "Чокер из мелкой гранёной чёрной шпинели с ярким блеском граней. Подвеска — три голубых камня-багета на планке с мелкими камнями; её можно снять и носить чокер отдельно. В пару — серьги с такими же голубыми багетами. Комплект включает чокер, подвеску и серьги; каждое украшение можно купить и отдельно.",
        "options": [
            {"label": "Комплект", "price": 110000, "image": "/products/spinel-choker-blue-1.jpg"},
            {"label": "Чокер", "price": 55000, "image": "/products/spinel-choker-blue-full.jpg"},
            {"label": "Серьги", "price": 40000, "image": "/products/spinel-choker-blue-earrings-v2.jpg", "category": "СЕРЬГИ", "title": "Серьги с голубыми камнями-багетами"},
            {"label": "Подвеска", "price": 30000, "image": "/products/spinel-choker-blue-pendant-v2.jpg", "category": "ПОДВЕСКИ", "title": "Подвеска с голубыми камнями-багетами"},
        ],
        "image": "/products/spinel-choker-blue-1.jpg",
        "images": [
            "/products/spinel-choker-blue-1.jpg",
            "/products/spinel-choker-blue-full.jpg",
            "/products/spinel-choker-blue-2.jpg",
            "/products/spinel-choker-blue-earrings-v2.jpg",
            "/products/spinel-choker-blue-pendant-v2.jpg",
            "/products/spinel-choker-blue-strand-v2.jpg",
        ],
    },
    {
        "name": "Комплект из бордового агата: колье и серьги",
        "price": 150000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Агат, фианиты",
        "description": "Колье из крупных бусин-рондели агата глубокого бордового цвета с разделителями и застёжкой-кольцом. В центре — подвеска с чёрным гранёным камнем в обрамлении из мелких камней. В пару — серьги с такими же камнями, инкрустированные фианитами.",
        "image": "/products/bordeaux-agate-set-1.jpg",
        "images": [
            "/products/bordeaux-agate-set-1.jpg",
            "/products/bordeaux-agate-set-3.jpg",
        ],
    },
    {
        "name": "Кольцо с сапфиром",
        "price": 280000,
        "category": "КОЛЬЦА",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный голубой сапфир, Шри-Ланка",
        "size": "17,5 — любой размер выполним под заказ",
        "description": "Изящное кольцо с природным голубым камнем родом со Шри-Ланки. Кристалл отличается идеальной чистотой без единого включения и глубоким, живым переливом при любом освещении. Благородное сочетание оттенков, которое подчеркнёт женственность и станет акцентом как в повседневном, так и в вечернем образе.",
        "extra_details": "Вставка: натуральный голубой камень (Шри-Ланка), высокая чистота.\nОсобенности: природный перелив, без видимых включений.",
        "image": "/products/sapphire-ring-1.jpg",
        "images": [
            "/products/sapphire-ring-1.jpg",
            "/products/sapphire-ring-2.jpg",
        ],
    },
    {
        "name": "Комплект из пренита с подвеской-сердцем",
        "price": 210000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный пренит, чёрные фианиты",
        "description": "Эксклюзивный комплект из натурального пренита с плавной растяжкой цвета от тёмных природных тонов к светлым. Изящные серьги и подвеска-сердце с россыпью чёрных фианитов завершают образ, придавая ему утончённый контраст и статусное звучание.",
        "image": "/products/prehnite-heart-set-1.jpg",
        "images": [
            "/products/prehnite-heart-set-1.jpg",
            "/products/prehnite-heart-set-2.jpg",
            "/products/prehnite-heart-set-3.jpg",
        ],
    },
    {
        "name": "Комплект из розового кварца и горного хрусталя",
        "price": 250000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Розовый кварц, горный хрусталь, фианиты",
        "description": "Утончённый дуэт природного розового кварца и прозрачного горного хрусталя в ювелирной огранке. Два колье, трёхрядный браслет и серьги-пусеты с подвесками-сердцами в обрамлении сияющих фианитов создают эффект «живого» света. Пудровое тепло кварца и ледяная чистота хрусталя безупречно дополняют друг друга, рождая деликатный, благородный блик на коже. В комплекте — специальная стоимость; каждое украшение можно купить и отдельно.",
        "options": [
            {"label": "Комплект", "price": 250000, "image": "/products/rose-quartz-crystal-set-1.jpg"},
            {"label": "Колье из розового кварца", "price": 85000, "image": "/products/rose-quartz-crystal-set-full-a.jpg", "title": "Колье из розового кварца", "card": "/products/rose-quartz-crystal-set-quartz-v2.jpg"},
            {"label": "Колье из горного хрусталя", "price": 65000, "image": "/products/rose-quartz-crystal-set-full-b.jpg", "title": "Колье из горного хрусталя", "card": "/products/rose-quartz-crystal-set-crystal-v2.jpg"},
            {"label": "Серьги", "price": 45000, "image": "/products/rose-quartz-crystal-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-пусеты с сердцами из горного хрусталя"},
            {"label": "Браслет", "price": 95000, "image": "/products/rose-quartz-crystal-set-bracelet.jpg", "category": "БРАСЛЕТЫ", "title": "Трёхрядный браслет из горного хрусталя"},
        ],
        "image": "/products/rose-quartz-crystal-set-1.jpg",
        "images": [
            "/products/rose-quartz-crystal-set-1.jpg",
            "/products/rose-quartz-crystal-set-full-a.jpg",
            "/products/rose-quartz-crystal-set-full-b.jpg",
            "/products/rose-quartz-crystal-set-2.jpg",
            "/products/rose-quartz-crystal-set-3.jpg",
            "/products/rose-quartz-crystal-set-earrings.jpg",
            "/products/rose-quartz-crystal-set-quartz-v2.jpg",
            "/products/rose-quartz-crystal-set-crystal-v2.jpg",
            "/products/rose-quartz-crystal-set-bracelet.jpg",
        ],
    },
    {
        "name": "Комплект из изумруда и аметиста",
        "price": 230000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Изумруд (Африка), аметист, горный хрусталь, фианиты",
        "description": "Идеальный дуэт цвета: фактурный изумруд (куб 3 мм) и сияющий аметист ювелирной огранки (3 мм). В сете — двухрядное колье, пусеты с аметистом и подвески из чистого горного хрусталя в сиянии фианитов. Изумруд — африканский. В комплекте — специальная стоимость; каждое украшение можно купить и отдельно.",
        "options": [
            {"label": "Комплект", "price": 230000, "image": "/products/emerald-amethyst-set-1.jpg"},
            {"label": "Колье из изумруда", "price": 150000, "image": "/products/emerald-amethyst-set-full-a.jpg", "title": "Колье из африканского изумруда", "card": "/products/emerald-amethyst-set-emerald-v2.jpg"},
            {"label": "Колье из аметиста", "price": 70000, "image": "/products/emerald-amethyst-set-full-b.jpg", "title": "Колье из гранёного аметиста", "card": "/products/sautoir-amethyst.jpg"},
            {"label": "Серьги", "price": 45000, "image": "/products/emerald-amethyst-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-пусеты с аметистом и сердцами из горного хрусталя"},
        ],
        "image": "/products/emerald-amethyst-set-1.jpg",
        "images": [
            "/products/emerald-amethyst-set-1.jpg",
            "/products/emerald-amethyst-set-full-a.jpg",
            "/products/emerald-amethyst-set-full-b.jpg",
            "/products/emerald-amethyst-set-2.jpg",
            "/products/emerald-amethyst-set-3.jpg",
            "/products/emerald-amethyst-set-4.jpg",
            "/products/emerald-amethyst-set-earrings.jpg",
            "/products/emerald-amethyst-set-emerald-v2.jpg",
            "/products/emerald-amethyst-set-amethyst-v2.jpg",
        ],
    },
    {
        "name": "Браслет из натуральных камней",
        "price": 150000,
        "category": "БРАСЛЕТЫ",
        "collection": "БАЗОВАЯ",
        "material": None,
        "description": "Лаконичный браслет на запястье из натуральных камней в ювелирной огранке. Тонкая нить мягко ложится по руке, создавая эффект деликатного мерцания при каждом жесте. За счёт удлинительной цепочки браслет комфортно садится на запястье любого объёма и не мешает в повседневных делах.",
        "image": "/products/stone-bracelet-1.jpg",
        "images": [
            "/products/stone-bracelet-1.jpg",
        ],
    },
    {
        "name": "Серьги-пусеты с агатом и сердцами из горного хрусталя",
        "price": 45000,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный агат, горный хрусталь, фианиты",
        "description": "Эффектный акцент в вашем образе. Серьги-пусеты с натуральным агатом — в глубоком чёрном или насыщенном голубом оттенке — дополнены воздушными подвесками-сердцами из прозрачного горного хрусталя в инкрустации сияющими фианитами.",
        "options": [
            {"label": "Голубой агат", "price": 45000, "image": "/products/heart-drop-earrings-blue.jpg"},
            {"label": "Чёрный агат", "price": 45000, "image": "/products/heart-drop-earrings-black.jpg"},
        ],
        "image": "/products/heart-drop-earrings-1.jpg",
        "images": [
            "/products/heart-drop-earrings-1.jpg",
            "/products/heart-drop-earrings-blue.jpg",
            "/products/heart-drop-earrings-black.jpg",
        ],
    },
    {
        "name": "Серьги-пусеты с лабораторным рубином",
        "price": 150000,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "material": "Лабораторный рубин, муассаниты",
        "description": "Ваша точка притяжения и символ любви. Идеально чистый лабораторный рубин глубокого оттенка в огранке «сердце» — без единого дефекта внутри. Сияющая корона из муассанитов премиум-качества добавляет ослепительный блеск при каждом движении. Украшение-талисман для тех, кто выбирает лучшее.",
        "image": "/products/red-heart-studs-1.jpg",
        "images": [
            "/products/red-heart-studs-1.jpg",
            "/products/red-heart-studs-2.jpg",
        ],
    },
    {
        "name": "Сет из гематита и малахита с цепью и кольцом",
        "price": 180000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Гематит, малахит",
        "description": "Искусство многослойности: переливы гематита двух фактур, глубокий изумрудный малахит (гладкий шар, 2 мм) и акцентная фактурная цепь, дополненная кольцом. Готовый статусный ансамбль, где каждый элемент самодостаточен — любое украшение из сета можно приобрести отдельно.",
        "options": [
            {"label": "Комплект", "price": 180000, "image": "/products/gold-layered-set-1.jpg"},
            {"label": "Колье из малахита", "price": 65000, "image": "/products/gold-layered-set-full-a.jpg", "title": "Колье из малахита", "card": "/products/sautoir-malachite.jpg"},
            {"label": "Колье из гематита, гранёное", "price": 35000, "image": "/products/gold-layered-set-full-b.jpg", "title": "Колье из гранёного гематита", "card": "/products/sautoir-hematite-faceted.jpg"},
            {"label": "Колье из гематита, кубики", "price": 35000, "image": "/products/gold-layered-set-full-c.jpg", "title": "Колье из гематита-кубиков", "card": "/products/sautoir-hematite-cubes.jpg"},
            {"label": "Цепь", "price": 55000, "image": "/products/gold-layered-set-full-d.jpg", "title": "Фактурная цепь", "card": "/products/sautoir-chain.jpg"},
            {"label": "Кольцо", "price": 30000, "image": "/products/gold-layered-set-ring-v2.jpg", "category": "КОЛЬЦА", "title": "Кольцо с волнистыми гранями"},
        ],
        "image": "/products/gold-layered-set-1.jpg",
        "images": [
            "/products/gold-layered-set-1.jpg",
            "/products/gold-layered-set-full-a.jpg",
            "/products/gold-layered-set-full-b.jpg",
            "/products/gold-layered-set-full-c.jpg",
            "/products/gold-layered-set-full-d.jpg",
            "/products/gold-layered-set-ring-v2.jpg",
            "/products/gold-layered-set-malachite-v2.jpg",
            "/products/gold-layered-set-hematite-faceted-v2.jpg",
            "/products/gold-layered-set-hematite-cubes-v2.jpg",
            "/products/gold-layered-set-chain-v2.jpg",
        ],
    },
    {
        "name": "Сет из коралла: колье и серьги",
        "price": 315000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный коралл",
        "description": "Магия красного цвета — сет, который притягивает взгляды. Колье: натуральный коралл в ювелирной огранке двух размеров (2 мм и 3,5 мм) + удлиняющая цепочка для регулировки идеальной длины. Серьги: лёгкие, подвижные, на надёжном английском замке, с акцентным гладким шаром коралла (6 мм). Выразительная классика в современном прочтении. Безупречный выбор для особого вечера и яркий акцент на каждый день. Колье можно подобрать индивидуально в классическом варианте — от 70 000 ₸; при заказе обязательно напишите в комментарии «индивидуальный подбор».",
        "options": [
            {"label": "Комплект", "price": 315000, "image": "/products/red-fringe-set-1.jpg"},
            {"label": "Колье", "price": 260000, "image": "/products/red-fringe-set-full-a.jpg", "category": "КОЛЬЕ", "title": "Колье из коралла двух размеров"},
            {"label": "Серьги", "price": 55000, "image": "/products/red-fringe-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги с кораллом и бахромой"},
            {"label": "Колье — индивидуальный подбор", "price": 70000, "price_from": True, "image": "/products/red-fringe-set-full-b.jpg"},
        ],
        "image": "/products/red-fringe-set-1.jpg",
        "images": [
            "/products/red-fringe-set-1.jpg",
            "/products/red-fringe-set-full-a.jpg",
            "/products/red-fringe-set-full-b.jpg",
            "/products/red-fringe-set-2.jpg",
            "/products/red-fringe-set-3.jpg",
            "/products/red-fringe-set-earrings.jpg",
            "/products/red-fringe-set-necklace-v2.jpg",
        ],
    },
    {
        "name": "Комплект из турквенита: колье и серьги",
        "price": 120000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный турквенит",
        "description": "Магнетизм небесного оттенка. Колье из натурального турквенита в изящной форме «рис» со статусным центральным акцентом, который задаёт характер всему образу. Дополнено яркими, подвижными серьгами-полуконго с игривыми подвесками — живое движение камней при каждом шаге наполняет образ энергией и лёгкостью. Украшение-акцент, которое невозможно не заметить.",
        "options": [
            {"label": "Комплект", "price": 120000, "image": "/products/blue-hoop-set-1.jpg"},
            {"label": "Колье", "price": 75000, "image": "/products/blue-hoop-set-full.jpg", "category": "КОЛЬЕ", "title": "Колье из турквенита"},
            {"label": "Серьги", "price": 45000, "image": "/products/blue-hoop-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-полуконго с турквенитом"},
        ],
        "image": "/products/blue-hoop-set-1.jpg",
        "images": [
            "/products/blue-hoop-set-1.jpg",
            "/products/blue-hoop-set-full.jpg",
            "/products/blue-hoop-set-2.jpg",
            "/products/blue-hoop-set-earrings.jpg",
            "/products/blue-hoop-set-necklace-v2.jpg",
        ],
    },
    {
        "name": "Комплект из аметиста со съёмными кистями",
        "price": 210000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный аметист, чернёная фурнитура",
        "description": "Четыре образа в одном сете — роскошь, адаптированная под ваш ритм. Камень: натуральный аметист ювелирной огранки с деликатным мерцанием. Деталь: благородное чернение фурнитуры делает дизайн сдержанным и статусным — идеально для повседневных выходов. Трансформация 2 в 1: все подвески-кисти полностью съёмные — меняйте настроение украшения от лаконичной базы до вечерней роскоши за секунду. Каждое украшение можно приобрести отдельно.",
        "options": [
            {"label": "Комплект", "price": 210000, "image": "/products/violet-tassel-set-1.jpg"},
            {"label": "Колье", "price": 70000, "image": "/products/violet-tassel-set-full.jpg", "category": "КОЛЬЕ", "title": "Колье из аметиста с чернёной фурнитурой"},
            {"label": "Серьги", "price": 95000, "image": "/products/violet-tassel-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-кольца с кистями из аметиста"},
            {"label": "Подвеска", "price": 45000, "image": "/products/violet-tassel-set-pendant-v2.jpg", "category": "ПОДВЕСКИ", "title": "Подвеска-кисть из аметиста"},
        ],
        "image": "/products/violet-tassel-set-1.jpg",
        "images": [
            "/products/violet-tassel-set-1.jpg",
            "/products/violet-tassel-set-full.jpg",
            "/products/violet-tassel-set-earrings.jpg",
            "/products/violet-tassel-set-pendant-v2.jpg",
            "/products/violet-tassel-set-necklace-v2.jpg",
        ],
    },
    {
        "name": "Комплект из граната — коллекция «Шаңырақ»",
        "price": 550000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный гранат класса AAA",
        "description": "Коллекция «Шаңырақ» — наша гордость и визитная карточка. Именно по этим украшениям наш бренд узнают уже на протяжении 10 лет. Мы создаём коллекцию «Шаңырақ» непрерывно, вкладывая душу в каждую деталь. Её главные героини — пышные, струящиеся кисточки с натуральными камнями. За эти годы мы собрали невероятную палитру цветов и фактур, чтобы каждая девушка могла найти в ней своё идеальное отражение. Эти украшения созданы, чтобы раскрывать вашу красоту и позволять вам сиять в любой ситуации — от повседневных встреч до торжественных вечерних выходов. А мы всегда рядом, чтобы помочь подобрать идеальный камень и оттенок именно для вас.\n\nВ этом комплекте — авторская ручная работа и натуральный гранат высшего класса ААА в ювелирной фасетной огранке — каждый кристалл вспыхивает глубоким винным сиянием при малейшем движении. Пышные серьги-кисти и кулон с фирменными концевиками созданы с выверенной эргономикой: продуманная длина дарит абсолютный комфорт в течение всего дня. Вечная классика, которая безупречно вписывается в любую палитру вашего гардероба.",
        "options": [
            {"label": "Комплект", "price": 550000, "image": "/products/bordeaux-tassel-set-1.jpg"},
            {"label": "Колье", "price": 250000, "image": "/products/bordeaux-tassel-set-full.jpg", "category": "КОЛЬЕ", "title": "Колье из граната — коллекция «Шаңырақ»"},
            {"label": "Серьги", "price": 200000, "image": "/products/bordeaux-tassel-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-кисти из граната — коллекция «Шаңырақ»"},
            {"label": "Подвеска", "price": 100000, "image": "/products/bordeaux-tassel-set-pendant-v2.jpg", "category": "ПОДВЕСКИ", "title": "Подвеска-кисть из граната — коллекция «Шаңырақ»"},
        ],
        "image": "/products/bordeaux-tassel-set-1.jpg",
        "images": [
            "/products/bordeaux-tassel-set-1.jpg",
            "/products/bordeaux-tassel-set-full.jpg",
            "/products/bordeaux-tassel-set-2.jpg",
            "/products/bordeaux-tassel-set-3.jpg",
            "/products/bordeaux-tassel-set-earrings.jpg",
            "/products/bordeaux-tassel-set-pendant-v2.jpg",
            "/products/bordeaux-tassel-set-necklace-v3.jpg",
        ],
    },
    {
        "name": "Слейв-браслет с авантюрином и бирюзой",
        "price": 150000,
        "category": "БРАСЛЕТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Авантюрин, бирюза",
        "description": "Изящный слейв-браслет ручной работы — акцент, который притягивает взгляды к каждому движению вашей руки. Тонкая цепочка плавно соединяет запястье с пальцем, а благородное мерцание авантюрина, свежесть бирюзы и игривая кисточка создают безупречный, чувственный силуэт.\n\nУкрашение, созданное для тех, кто ценит эксклюзивность и не боится заявить о своей индивидуальности. Носите с удовольствием и наслаждайтесь своей уникальностью.",
        "image": "/products/hand-chain-tassel-1.jpg",
        "images": [
            "/products/hand-chain-tassel-1.jpg",
        ],
    },
    {
        "name": "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом",
        "price": 345000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Кианит, изумруд, пренит, нефрит",
        "description": "Изысканная игра природных оттенков зелёного — от нежных полутонов до глубоких акцентов. Эксклюзивный многослойный сет ручной работы объединяет три самостоятельных украшения, созданных в единой цветовой гармонии:\n\n• Двухъярусное колье-сотуар: светло-оливковый кианит в ювелирной огранке в сочетании с длинной изящной цепью, расставляющей акценты тремя вставками изумруда в форме куба.\n• Колье из пренита: минерал с тонким природным градиентом — от светлого серо-зелёного до мягкого фисташкового оттенка, идеально перекликающийся с подтоном кианита.\n• Колье с нефритом: база из светло-оливкового кианита с выразительным центральным акцентом из нефрита в форме «рис».\n\nБезупречная палитра, благородная огранка и продуманная многослойность для статусного, неповторимого образа.",
        "options": [
            {"label": "Комплект", "price": 345000, "image": "/products/green-layered-set-1.jpg"},
            {"label": "Сотуар в 2 яруса из фианита", "price": 95000, "image": "/products/green-layered-set-sautoir.jpg"},
            {"label": "Сотуар: цепь с изумрудом", "price": 130000, "image": "/products/green-layered-set-chain.jpg"},
            {"label": "Колье из пренита", "price": 55000, "image": "/products/green-layered-set-top.jpg"},
            {"label": "Колье из фианита с нефритом", "price": 65000, "image": "/products/green-layered-set-top.jpg"},
        ],
        "image": "/products/green-layered-set-1.jpg",
        "images": [
            "/products/green-layered-set-1.jpg",
            "/products/green-layered-set-2.jpg",
            "/products/green-layered-set-sautoir.jpg",
            "/products/green-layered-set-chain.jpg",
            "/products/green-layered-set-top.jpg",
        ],
    },
    {
        "name": "Браслет из изумруда",
        "price": 150000,
        "category": "БРАСЛЕТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный изумруд",
        "description": "Браслет из гранёных бусин-кубиков изумруда — от светлого до глубокого зелёного оттенка — с рифлёными бусинами-разделителями. Красиво сочетается с колье из изумруда.",
        "image": "/products/emerald-bracelet-1.jpg",
        "images": [
            "/products/emerald-bracelet-1.jpg",
        ],
    },
    {
        "name": "Двойная цепочка с изумрудом",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный изумруд",
        "description": "Две тонкие цепочки с бусинами-шариками и вставками из гранёных кубиков изумруда. Лёгкое украшение на каждый день; особенно красиво смотрится вместе с колье из изумруда.",
        "image": "/products/emerald-chains-1.jpg",
        "images": [
            "/products/emerald-chains-1.jpg",
            "/products/emerald-chains-2.jpg",
        ],
    },
    {
        "name": "Серьги-кисти с изумрудом",
        "price": 150000,
        "category": "СЕРЬГИ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный изумруд",
        "description": "Длинные серьги на английском замке: ажурный цилиндрический колпачок и кисть из гранёных бусин-кубиков изумруда. Хорошо сочетаются с колье и цепочками из изумруда.",
        "image": "/products/emerald-tassel-earrings-1.jpg",
        "images": [
            "/products/emerald-tassel-earrings-1.jpg",
        ],
    },
    {
        "name": "Классический комплект-трансформер с нефритом",
        "price": 235000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный нефрит",
        "description": "Утончённая игра природных оттенков и формы. Натуральный нефрит в необычной огранке «рис» завораживает глубоким зелёным цветом, мягко переходящим в благородный оливковый.\n\nВ комплект входят:\n• Классическое колье со съёмной подвеской, которое легко трансформируется в изящное колье-галстук;\n• Миниатюрные серьги-конго с подвесками из двух бусин нефрита в форме «рис».\n\nСтильный конструктор в вашей шкатулке: носите колье как сдержанную базу или добавляйте подвеску для эффектного вертикального акцента. Ручная работа для ценителей вневременной классики.",
        "options": [
            {"label": "Комплект", "price": 235000, "image": "/products/green-oval-necklace-1.jpg"},
            {"label": "Колье", "price": 150000, "image": "/products/green-oval-necklace-2.jpg", "category": "КОЛЬЕ", "title": "Колье-трансформер с нефритом"},
            {"label": "Серьги", "price": 85000, "image": "/products/green-oval-earrings-1.jpg", "category": "СЕРЬГИ", "title": "Серьги-конго с нефритом"},
        ],
        "image": "/products/green-oval-necklace-1.jpg",
        "images": [
            "/products/green-oval-necklace-1.jpg",
            "/products/green-oval-necklace-2.jpg",
            "/products/green-oval-necklace-3.jpg",
            "/products/green-oval-necklace-4.jpg",
            "/products/green-oval-earrings-1.jpg",
        ],
    },
    {
        "name": "Комплект из танзанита",
        "price": 380000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный танзанит",
        "description": "Нежность, классика и благородное сияние. Утончённый сет ручной работы из редчайшего природного танзанита в ювелирной огранке (2 мм). Миниатюрные камни создают эффект невесомой сиреневой дымки, а при попадании света вспыхивают освежающими переливами лавандовых и фиалковых оттенков.\n\n• Чокер-трансформер: деликатная нить с изящными акцентами и съёмной подвеской-солнцем — носите как роскошный акцент или как лаконичную классику.\n• Серьги-конго со съёмными подвесками: два образа в одном — эффектные кольца из танзанита или минималистичная база на каждый день.\n• Кольцо на эластичной нити: подстраивается под каждое ваше движение, не сковывая пальцы — невесомое и практически неощутимое, но притягивающее взгляды тонким мерцанием.\n• Изящный браслет: тонкие линии и ювелирная точность, подчёркивающие хрупкость запястья.\n\nБезупречная элегантность для тех, кто выбирает редкие минералы, абсолютный комфорт и эксклюзивную ручную работу. Носите с удовольствием!",
        "options": [
            {"label": "Комплект", "price": 380000, "image": "/products/lavender-set-1.jpg"},
            {"label": "Чокер с подвеской-солнцем", "price": 160000, "image": "/products/tanzanite-sun-1.jpg", "category": "КОЛЬЕ", "title": "Чокер-трансформер из танзанита с подвеской-солнцем"},
            {"label": "Серьги", "price": 60000, "image": "/products/lavender-set-earrings.jpg", "category": "СЕРЬГИ", "title": "Серьги-конго из танзанита"},
            {"label": "Кольцо", "price": 70000, "image": "/products/tanzanite-ring.jpg", "category": "КОЛЬЦА", "title": "Кольцо из танзанита"},
            {"label": "Браслет", "price": 90000, "image": "/products/tanzanite-bracelet.jpg", "category": "БРАСЛЕТЫ", "title": "Браслет из танзанита"},
        ],
        "image": "/products/lavender-set-1.jpg",
        "images": [
            "/products/lavender-set-1.jpg",
            "/products/tanzanite-sun-1.jpg",
            "/products/tanzanite-sun-2.jpg",
            "/products/tanzanite-set-glove-2.jpg",
            "/products/lavender-set-3.jpg",
            "/products/lavender-set-4.jpg",
            "/products/lavender-set-earrings.jpg",
            "/products/tanzanite-set-full.jpg",
            "/products/tanzanite-ring.jpg",
            "/products/tanzanite-bracelet.jpg",
        ],
    },
    {
        "name": "Комплект с агатом Ботсвана",
        "price": 150000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Агат Ботсвана, фианит",
        "description": "Изящность и игра геометрии. Эксклюзивный сет ручной работы из редкого агата Ботсвана. Природные переливы песочных и дымчатых оттенков в огранке «куб» создают безупречную гармонию цвета и формы.\n\nВ комплект входят:\n• Стильное колье, завораживающее игрой геометрии, с выразительным акцентом — фактурным кубом с сияющим фианитом;\n• Браслет в едином дизайне с изящными вставками и акцентным кубом;\n• Серьги-конго со съёмными подвесками — два образа в одном, от лаконичной классики до эффектного вечернего акцента.\n\nУтончённая роскошь и стиль в каждой детали. Носите с удовольствием!",
        "image": "/products/crazy-agate-set-1.jpg",
        "images": [
            "/products/crazy-agate-set-1.jpg",
            "/products/crazy-agate-set-2.jpg",
            "/products/crazy-agate-set-7.jpg",
            "/products/crazy-agate-set-4.jpg",
        ],
    },
    {
        "name": "Комплект из аметиста: колье, сотуар и подвеска-сердце",
        "price": 150000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный аметист",
        "description": "Колье из мелкого гранёного аметиста насыщенного фиолетового оттенка, длинный сотуар-цепь с гранёными бусинами аметиста и тонкая цепочка с подвеской-сердцем из крупного аметиста в ажурной закрепке. Украшения можно носить вместе, создавая многослойный образ, или по отдельности.",
        "image": "/products/amethyst-heart-set-1.jpg",
        "images": [
            "/products/amethyst-heart-set-1.jpg",
            "/products/amethyst-heart-set-2.jpg",
            "/products/amethyst-heart-set-3.jpg",
            "/products/amethyst-heart-set-4.jpg",
            "/products/amethyst-heart-set-5.jpg",
            "/products/amethyst-heart-set-6.jpg",
            "/products/amethyst-heart-set-7.jpg",
            "/products/amethyst-heart-set-8.jpg",
        ],
    },
    {
        "name": "Комплект с бирюзой и малахитом: колье и сотуар",
        "price": 150000,
        "category": "КОМПЛЕКТЫ",
        "collection": "БАЗОВАЯ",
        "material": "Бирюза, малахит",
        "description": "Колье из мелкой гранёной бирюзы и длинный сотуар на тонкой цепочке с крупными гранёными бусинами бирюзы, вставками малахита и ажурными медальонами. Сотуар можно носить одной длинной нитью или вместе с колье.",
        "image": "/products/turquoise-malachite-set-1.jpg",
        "images": [
            "/products/turquoise-malachite-set-1.jpg",
            "/products/turquoise-malachite-set-2.jpg",
            "/products/turquoise-malachite-set-3.jpg",
            "/products/turquoise-malachite-set-4.jpg",
            "/products/turquoise-malachite-set-5.jpg",
            "/products/turquoise-malachite-set-6.jpg",
            "/products/turquoise-malachite-set-7.jpg",
            "/products/turquoise-malachite-set-8.jpg",
            "/products/turquoise-malachite-set-9.jpg",
            "/products/turquoise-malachite-set-10.jpg",
        ],
    },
    {
        "name": "Колье из гранёного малахита",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Натуральный малахит",
        "description": "Колье из гранёных кубиков малахита с природным узором — от светлого травяного до глубокого изумрудного оттенка. Красиво смотрится отдельно и в паре с длинным сотуаром из бирюзы и малахита.",
        "image": "/products/malachite-cube-necklace-1.jpg",
        "images": [
            "/products/malachite-cube-necklace-1.jpg",
            "/products/malachite-cube-necklace-2.jpg",
        ],
    },
    {
        "name": "Колье из жемчуга",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Жемчуг",
        "description": "Колье из крупного белого жемчуга с мягким перламутровым сиянием и нежными розоватыми переливами. В центре — одна гранёная бусина, которая ловит свет.\n\nВне времени: дополнит и деловой образ, и вечернее платье.",
        "image": "/products/pearl-necklace-1.jpg",
        "images": [
            "/products/pearl-necklace-1.jpg",
            "/products/pearl-necklace-6.jpg",
            "/products/pearl-necklace-2.jpg",
            "/products/pearl-necklace-3.jpg",
            "/products/pearl-necklace-4.jpg",
            "/products/pearl-necklace-5.jpg",
        ],
    },
    {
        "name": "Колье из цитрина с гранатовой каплей",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Цитрин, гранат",
        "description": "Тонкая цепочка с шариками и гранёными камнями цитрина медового оттенка. Колье застёгивается спереди фигурным замком, от которого спускается подвеска-капля из граната глубокого винного цвета.\n\nТёплое, солнечное украшение, которое красиво удлиняет силуэт.",
        "image": "/products/citrine-lariat-1.jpg",
        "images": [
            "/products/citrine-lariat-1.jpg",
            "/products/citrine-lariat-2.jpg",
            "/products/citrine-lariat-3.jpg",
        ],
    },
    {
        "name": "Двойная цепочка с гранатом",
        "price": 150000,
        "category": "КОЛЬЕ",
        "collection": "БАЗОВАЯ",
        "material": "Гранат",
        "description": "Две тонкие цепочки с блестящими шариками и гранёными бусинами граната глубокого винного оттенка. Лёгкое многослойное колье на каждый день, которое красиво сочетается с другими украшениями.",
        "image": "/products/garnet-double-chain-1.jpg",
        "images": ["/products/garnet-double-chain-1.jpg"],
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
_EMERALD = INITIAL_PRODUCTS[1]
_SPINEL = INITIAL_PRODUCTS[2]
_TURQUOISE = INITIAL_PRODUCTS[3]
_AMETHYST = INITIAL_PRODUCTS[4]
_GARNET_CRYSTAL = INITIAL_PRODUCTS[5]
_CORAL_LONG = INITIAL_PRODUCTS[6]
_CORAL = INITIAL_PRODUCTS[7]
_GARNET_DROP = INITIAL_PRODUCTS[8]
_GARNET_TRIPLE = INITIAL_PRODUCTS[9]
_TURQUOISE_SET = INITIAL_PRODUCTS[10]
_PEARL_TURQUOISE = INITIAL_PRODUCTS[11]
_EARRINGS_EMERALD = INITIAL_PRODUCTS[12]
_CHOKER_GREEN = INITIAL_PRODUCTS[13]
_CHOKER_BLUE = INITIAL_PRODUCTS[14]
_AGATE_SET = INITIAL_PRODUCTS[15]
_SAPPHIRE_RING = INITIAL_PRODUCTS[16]
_PREHNITE_SET = INITIAL_PRODUCTS[17]
_ROSE_QUARTZ_SET = INITIAL_PRODUCTS[18]
_EMERALD_AMETHYST_SET = INITIAL_PRODUCTS[19]
_PLACEHOLDER_PRODUCTS = INITIAL_PRODUCTS[20:28]  # цены и описания уточняются у владельца
_BATCH_DEC27B = [p for p in INITIAL_PRODUCTS if p["name"] in ['Слейв-браслет с авантюрином и бирюзой', 'Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом', 'Браслет из изумруда', 'Двойная цепочка с изумрудом', 'Серьги-кисти с изумрудом', 'Классический комплект-трансформер с нефритом', 'Комплект из танзанита', 'Комплект с агатом Ботсвана', 'Комплект из аметиста: колье, сотуар и подвеска-сердце', 'Комплект с бирюзой и малахитом: колье и сотуар', 'Колье из гранёного малахита']]
_BATCH_DEC27C = [p for p in INITIAL_PRODUCTS if p["name"] in ['Колье из жемчуга', 'Колье из цитрина с гранатовой каплей', 'Двойная цепочка с гранатом']]
# Настоящие украшения магазина: их не трогает удаление демо-товаров.
_REAL_PRODUCT_NAMES = [p["name"] for p in INITIAL_PRODUCTS if p["category"] != "СЕРТИФИКАТЫ"]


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


# Демо-украшения удалены: на сайте остаются только настоящие товары
# (колье из натуральных камней) и подарочные сертификаты. Выполняется один раз.
_DEMO_CLEANUP_MARKER = UPLOAD_ROOT / ".demo_cleanup_v1_done"


async def _cleanup_demo_products(db: AsyncSession) -> None:
    if _DEMO_CLEANUP_MARKER.exists():
        return
    result = await db.execute(
        select(Product).where(
            Product.category != "СЕРТИФИКАТЫ",
            Product.name.notin_(_REAL_PRODUCT_NAMES),
        )
    )
    removed = 0
    for product in result.scalars().all():
        await db.delete(product)
        removed += 1
    if removed:
        await db.commit()
        logger.info(f"Удалены демо-украшения: {removed} шт.")
    try:
        _DEMO_CLEANUP_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _DEMO_CLEANUP_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку удаления демо-товаров: {exc}")


# Новые украшения добавляются в уже работающую базу один раз (у каждого своя отметка).
# Если администратор потом удалит товар, при перезапуске он не вернётся.
_NEW_PRODUCTS = [
    (_EMERALD, UPLOAD_ROOT / ".emerald_necklace_v1_done"),
    (_SPINEL, UPLOAD_ROOT / ".spinel_necklace_v1_done"),
    (_TURQUOISE, UPLOAD_ROOT / ".turquoise_necklace_v1_done"),
    (_AMETHYST, UPLOAD_ROOT / ".amethyst_necklace_v1_done"),
    (_GARNET_CRYSTAL, UPLOAD_ROOT / ".garnet_crystal_necklace_v1_done"),
    (_CORAL_LONG, UPLOAD_ROOT / ".coral_long_necklace_v1_done"),
    (_CORAL, UPLOAD_ROOT / ".coral_necklace_v1_done"),
    (_GARNET_DROP, UPLOAD_ROOT / ".garnet_drop_necklace_v1_done"),
    (_GARNET_TRIPLE, UPLOAD_ROOT / ".garnet_triple_necklace_v1_done"),
    (_TURQUOISE_SET, UPLOAD_ROOT / ".turquoise_set_v1_done"),
    (_PEARL_TURQUOISE, UPLOAD_ROOT / ".pearl_turquoise_necklace_v1_done"),
    (_EARRINGS_EMERALD, UPLOAD_ROOT / ".earrings_emerald_stud_v1_done"),
    (_CHOKER_GREEN, UPLOAD_ROOT / ".spinel_choker_green_v1_done"),
    (_CHOKER_BLUE, UPLOAD_ROOT / ".spinel_choker_blue_v1_done"),
    (_AGATE_SET, UPLOAD_ROOT / ".bordeaux_agate_set_v1_done"),
    (_SAPPHIRE_RING, UPLOAD_ROOT / ".sapphire_ring_v1_done"),
    (_PREHNITE_SET, UPLOAD_ROOT / ".prehnite_heart_set_v1_done"),
    (_ROSE_QUARTZ_SET, UPLOAD_ROOT / ".rose_quartz_crystal_set_v1_done"),
    (_EMERALD_AMETHYST_SET, UPLOAD_ROOT / ".emerald_amethyst_set_v1_done"),
] + [
    (item, UPLOAD_ROOT / f".new_product_{i}_v1_done")
    for i, item in enumerate(_PLACEHOLDER_PRODUCTS, start=20)
] + [
    (item, UPLOAD_ROOT / f".new_product_b2_{i}_v1_done")
    for i, item in enumerate(_BATCH_DEC27B)
] + [
    (item, UPLOAD_ROOT / f".new_product_c3_{i}_v1_done")
    for i, item in enumerate(_BATCH_DEC27C)
]


# Товары, снятые с сайта по просьбе владельца. Удаляются из базы один раз.
_REMOVED_PRODUCTS = [
    ("Серьги с аметистом", UPLOAD_ROOT / ".earrings_amethyst_removed_v1_done"),
]


async def _remove_products(db: AsyncSession) -> None:
    for name, marker in _REMOVED_PRODUCTS:
        if marker.exists():
            continue
        result = await db.execute(select(Product).where(Product.name == name))
        for product in result.scalars().all():
            await db.delete(product)
            logger.info(f"Удалён товар «{name}»")
        await db.commit()
        try:
            marker.parent.mkdir(parents=True, exist_ok=True)
            marker.write_text("ok", encoding="utf-8")
        except OSError as exc:
            logger.warning(f"Не удалось сохранить отметку удаления «{name}»: {exc}")


# Фото вариантов и удаление размытых кадров у товаров, уже добавленных в рабочую базу.
_PHOTO_FIX_V2_MARKER = UPLOAD_ROOT / ".photos_options_v2_done"
_BLURRY_PHOTOS = {"/products/garnet-drop-necklace-2.jpg", "/products/bordeaux-agate-set-2.jpg"}


async def _fix_photos_v2(db: AsyncSession) -> None:
    if _PHOTO_FIX_V2_MARKER.exists():
        return
    by_name = {p["name"]: p for p in INITIAL_PRODUCTS}
    changed = 0
    for product in (await db.execute(select(Product))).scalars().all():
        images = list(product.images)
        cleaned = [u for u in images if u not in _BLURRY_PHOTOS]
        data = by_name.get(product.name)
        if data and data.get("options"):
            for url in data["images"]:
                if url not in cleaned:
                    cleaned.append(url)
            # к существующим вариантам добавляем только фото, цены не трогаем
            images_by_label = {o["label"]: o.get("image") for o in data["options"]}
            opts = product.options
            if opts and any(images_by_label.get(o["label"]) and not o.get("image") for o in opts):
                product.options = [
                    dict(o, image=o.get("image") or images_by_label.get(o["label"])) for o in opts
                ]
                changed += 1
        if cleaned != images and cleaned:
            product.images = cleaned[:10]
            changed += 1
    if changed:
        await db.commit()
        logger.info(f"Обновлены фото товаров: {changed}")
    try:
        _PHOTO_FIX_V2_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _PHOTO_FIX_V2_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления фото: {exc}")


# Описания и цены от владельца для изделий, добавленных с временной ценой (27.12.2026).
_OWNER_DETAILS_V3_MARKER = UPLOAD_ROOT / ".owner_details_v3_done"
_OWNER_DETAILS_V4_MARKER = UPLOAD_ROOT / ".owner_details_v4_done"
_OWNER_DETAILS_V4 = {
    "Комплект: голубое колье и серьги-кольца": "Комплект из турквенита: колье и серьги",
}
_OWNER_DETAILS_V5_MARKER = UPLOAD_ROOT / ".owner_details_v5_done"
_OWNER_DETAILS_V5 = {
    "Комплект с кисточками: фиолетовое колье и серьги": "Комплект из аметиста со съёмными кистями",
}
_OWNER_DETAILS_V6_MARKER = UPLOAD_ROOT / ".owner_details_v6_done"
_OWNER_DETAILS_V6 = {
    "Комплект с кисточками: бордовое колье и серьги": "Комплект из граната — коллекция «Шаңырақ»",
}
_OWNER_DETAILS_V3 = {
    "Серьги-сердца с гранёным камнем": "Серьги-пусеты с агатом и сердцами из горного хрусталя",
    "Серьги-пусеты с красным сердцем": "Серьги-пусеты с лабораторным рубином",
    "Сет: колье-цепь, нити из бусин и кольцо": "Сет из гематита и малахита с цепью и кольцом",
    "Комплект: красное колье и серьги с бахромой": "Сет из коралла: колье и серьги",
}


async def _apply_owner_details(db: AsyncSession, mapping: dict, marker) -> None:
    if marker.exists():
        return
    by_name = {p["name"]: p for p in INITIAL_PRODUCTS}
    changed = 0
    for old_name, new_name in mapping.items():
        data = by_name[new_name]
        result = await db.execute(select(Product).where(Product.name == old_name))
        for product in result.scalars().all():
            product.name = new_name
            product.price = data["price"]
            product.material = data.get("material")
            product.description = data["description"]
            product.old_price = None
            product.discount_percent = None
            product.images = data["images"]
            product.image = data["image"]
            product.options = data.get("options") or []
            changed += 1
    if changed:
        await db.commit()
        logger.info(f"Обновлены описания и цены изделий: {changed}")
    try:
        marker.parent.mkdir(parents=True, exist_ok=True)
        marker.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления описаний: {exc}")


# Отдельные крупные планы каждой нити в сете из гематита и малахита.
_LAYERED_PHOTOS_MARKER = UPLOAD_ROOT / ".layered_set_photos_v1_done"
# Варианты-колье показывают изделие целиком (полный кадр), крупные планы остаются в галерее.
_FULL_OPTION_PHOTOS_MARKERS = {
    name: UPLOAD_ROOT / f".full_option_photos_v1_{i}_done"
    for i, name in enumerate([
        "Чокер из чёрной шпинели с зелёной подвеской",
        "Чокер из чёрной шпинели с голубой подвеской",
        "Комплект из розового кварца и горного хрусталя",
        "Комплект из изумруда и аметиста",
        "Сет из гематита и малахита с цепью и кольцом",
        "Сет из коралла: колье и серьги",
        "Комплект из турквенита: колье и серьги",
        "Комплект из аметиста со съёмными кистями",
        "Комплект из граната — коллекция «Шаңырақ»",
    ])
}
# Раздел «Комплекты» и изделия из комплектов в своих разделах (колье, серьги, подвески…).
_SETS_CATEGORY_MARKER = UPLOAD_ROOT / ".sets_category_v1_done"
_SET_PRODUCT_NAMES = ['Комплект с бирюзой: колье и серьги', 'Комплект из бордового агата: колье и серьги', 'Комплект из пренита с подвеской-сердцем', 'Чокер из чёрной шпинели с зелёной подвеской', 'Чокер из чёрной шпинели с голубой подвеской', 'Комплект из розового кварца и горного хрусталя', 'Комплект из изумруда и аметиста', 'Сет из гематита и малахита с цепью и кольцом', 'Сет из коралла: колье и серьги', 'Комплект из турквенита: колье и серьги', 'Комплект из аметиста со съёмными кистями', 'Комплект из граната — коллекция «Шаңырақ»']


async def _sync_sets_category(db: AsyncSession) -> None:
    if _SETS_CATEGORY_MARKER.exists():
        return
    by_name = {p["name"]: p for p in INITIAL_PRODUCTS}
    for name in _SET_PRODUCT_NAMES:
        extras = {o["label"]: o for o in by_name.get(name, {}).get("options", [])}
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            product.category = "КОМПЛЕКТЫ"
            opts = []
            for o in product.options:
                src = extras.get(o["label"], {})
                o = dict(o)
                for key in ("category", "title"):
                    if src.get(key) and not o.get(key):
                        o[key] = src[key]
                opts.append(o)
            if opts:
                product.options = opts
    await db.commit()
    try:
        _SETS_CATEGORY_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SETS_CATEGORY_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку раздела комплектов: {exc}")


# Владелец попросил убрать из описаний упоминания золота и серебра (декабрь 2026).
_NO_METAL_MARKER = UPLOAD_ROOT / ".no_metal_words_v1_done"
_NO_METAL_WORDS = [
 ("Металлические элементы — золото 585 пробы, держатель", "Держатель"),
 (", горный хрусталь, золото 585", ", горный хрусталь"),
 ("Гранат, золото 585", "Гранат"),
 ("Изумруд, белое золото 585", "Изумруд"),
 (" из белого золота 585 пробы", ""),
 ("Длинная цепочка из золота 585 с гранёными бусинами граната и золотыми шариками", "Длинная цепочка с гранёными бусинами граната и блестящими шариками"),
 (", позолоченные бусины", ""),
 (", позолоченная бусина", ""),
 ("позолоченная подвеска-спичка", "подвеска-спичка"),
 ("с позолоченной подвеской", "с подвеской"),
 ("позолоченными рифлёными бусинами", "рифлёными бусинами-разделителями"),
 ("В центре — позолоченные бусины.", "В центре — рифлёные бусины-разделители."),
 ("одна позолоченная бусина", "одна рифлёная бусина"),
 (", серебристая цепочка с шариками", ", цепочка с шариками"),
 ("тонкой серебристой цепочке", "тонкой цепочке"),
 ("Застёжка — золотистое кольцо", "Застёжка — кольцо"),
 (", золотистая фурнитура", ""),
 ("ажурным золотистым куполом", "ажурным куполом"),
 (", золотистая цепочка", ", цепочка"),
 ("Длинная золотистая цепочка", "Длинная цепочка"),
 ("с золотистыми разделителями", "с разделителями"),
 ("переливы золотистого гематита", "переливы гематита"),
 ("Магия красного и сияние золота — сет", "Магия красного цвета — сет"),
 ("Магнетизм небесного оттенка и благородного золота.", "Магнетизм небесного оттенка."),
 ("на ажурном золотом держателе", "на ажурном держателе"),
]


async def _remove_metal_words(db: AsyncSession) -> None:
    if _NO_METAL_MARKER.exists():
        return
    for product in (await db.execute(select(Product))).scalars().all():
        for field in ("material", "description", "name"):
            value = getattr(product, field)
            if not value:
                continue
            new = value
            for old, repl in _NO_METAL_WORDS:
                new = new.replace(old, repl)
            if new != value:
                setattr(product, field, new.strip() or None)
    await db.commit()
    try:
        _NO_METAL_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NO_METAL_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку правки описаний: {exc}")


# Раздел «Сотуары»: длинные колье и нити из сетов, у каждой своё фото для карточки.
_SAUTOIRS_MARKER = UPLOAD_ROOT / ".sautoirs_v1_done"
_SAUTOIR_PRODUCTS = ['Длинное колье с жемчугом и бирюзой', 'Колье с бирюзой', 'Колье с гранатовой каплей']
_SAUTOIR_SET_ITEMS = {'Колье из африканского изумруда': '/products/emerald-amethyst-set-emerald-v2.jpg', 'Колье из гранёного аметиста': '/products/sautoir-amethyst.jpg', 'Колье из розового кварца': '/products/rose-quartz-crystal-set-quartz-v2.jpg', 'Колье из горного хрусталя': '/products/rose-quartz-crystal-set-crystal-v2.jpg', 'Колье из малахита': '/products/sautoir-malachite.jpg', 'Колье из гранёного гематита': '/products/sautoir-hematite-faceted.jpg', 'Колье из гематита-кубиков': '/products/sautoir-hematite-cubes.jpg', 'Фактурная цепь': '/products/sautoir-chain.jpg'}


async def _sync_sautoirs(db: AsyncSession) -> None:
    if _SAUTOIRS_MARKER.exists():
        return
    for name in _SAUTOIR_PRODUCTS:
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            product.category = "СОТУАРЫ"
    for product in (await db.execute(select(Product).where(Product.category == "КОМПЛЕКТЫ"))).scalars().all():
        opts = product.options
        if any(o.get("title") in _SAUTOIR_SET_ITEMS for o in opts):
            product.options = [
                dict(o, category="СОТУАРЫ", card=_SAUTOIR_SET_ITEMS[o["title"]]) if o.get("title") in _SAUTOIR_SET_ITEMS else o
                for o in opts
            ]
    await db.commit()
    try:
        _SAUTOIRS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SAUTOIRS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку сотуаров: {exc}")


# Нити из сетов пока не показываем отдельными карточками в «Сотуарах» — ждём отдельные фото.
_SAUTOIRS_HIDE_MARKER = UPLOAD_ROOT / ".sautoirs_hide_v1_done"


async def _hide_set_sautoirs(db: AsyncSession) -> None:
    if _SAUTOIRS_HIDE_MARKER.exists():
        return
    for product in (await db.execute(select(Product).where(Product.category == "КОМПЛЕКТЫ"))).scalars().all():
        opts = product.options
        if any(o.get("category") == "СОТУАРЫ" for o in opts):
            product.options = [
                {k: v for k, v in o.items() if k != "category"} if o.get("category") == "СОТУАРЫ" else o
                for o in opts
            ]
    await db.commit()
    try:
        _SAUTOIRS_HIDE_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SAUTOIRS_HIDE_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Коллекция «Шаңырақ»: новое название и описание от владельца (цены не трогаем).
_SHANYRAQ_MARKER = UPLOAD_ROOT / ".shanyraq_v1_done"
_SHANYRAQ_OLD_NAME = "Комплект «Шанырак» из граната"


async def _rename_shanyraq(db: AsyncSession) -> None:
    if _SHANYRAQ_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект из граната — коллекция «Шаңырақ»")
    titles = {o["label"]: o.get("title") for o in data["options"]}
    for product in (await db.execute(select(Product).where(Product.name == _SHANYRAQ_OLD_NAME))).scalars().all():
        product.name = data["name"]
        product.description = data["description"]
        product.options = [dict(o, title=titles[o["label"]]) if titles.get(o["label"]) else o for o in product.options]
    await db.commit()
    try:
        _SHANYRAQ_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SHANYRAQ_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правильное казахское написание: «Шаңырақ».
_SHANYRAQ_V2_MARKER = UPLOAD_ROOT / ".shanyraq_v2_done"


async def _fix_shanyraq_spelling(db: AsyncSession) -> None:
    if _SHANYRAQ_V2_MARKER.exists():
        return
    for product in (await db.execute(select(Product).where(Product.name.contains("Шанырақ")))).scalars().all():
        product.name = product.name.replace("Шанырақ", "Шаңырақ")
        if product.description:
            product.description = product.description.replace("Шанырақ", "Шаңырақ")
        product.options = [
            dict(o, title=o["title"].replace("Шанырақ", "Шаңырақ")) if o.get("title") else o for o in product.options
        ]
    await db.commit()
    try:
        _SHANYRAQ_V2_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SHANYRAQ_V2_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Новые фото колье из изумруда (декабрь 2026)
_EMERALD_PHOTOS_MARKER = UPLOAD_ROOT / ".emerald_necklace_photos_v2_done"


async def _add_emerald_photos(db: AsyncSession) -> None:
    if _EMERALD_PHOTOS_MARKER.exists():
        return
    extra = ["/products/emerald-necklace-3.jpg", "/products/emerald-necklace-4.jpg", "/products/emerald-necklace-5.jpg"]
    for product in (await db.execute(select(Product).where(Product.name == "Колье из изумруда"))).scalars().all():
        images = list(product.images)
        product.images = (images + [u for u in extra if u not in images])[:10]
    await db.commit()
    try:
        _EMERALD_PHOTOS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _EMERALD_PHOTOS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_OWNER_DETAILS_V7_MARKER = UPLOAD_ROOT / ".owner_details_v7_done"
_OWNER_DETAILS_V7 = {"Браслет на руку с кистью": "Слейв-браслет с авантюрином и бирюзой"}
_OWNER_DETAILS_V8_MARKER = UPLOAD_ROOT / ".owner_details_v8_done"
_OWNER_DETAILS_V9_MARKER = UPLOAD_ROOT / ".owner_details_v9_done"
_OWNER_DETAILS_V9 = {"Комплект с кружевным агатом: колье и браслет": "Комплект с агатом Ботсвана"}
_OWNER_DETAILS_V8 = {"Многослойный сет в зелёных тонах": "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом"}
# Цены изделий зелёного многослойного комплекта от владельца
_GREEN_SET_PRICES_MARKER = UPLOAD_ROOT / ".green_set_prices_v1_done"


async def _apply_green_set_prices(db: AsyncSession) -> None:
    if _GREEN_SET_PRICES_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом")
    for product in (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().all():
        product.price = data["price"]
        product.options = data["options"]
        product.images = data["images"]
    await db.commit()
    try:
        _GREEN_SET_PRICES_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _GREEN_SET_PRICES_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Колье и серьги с зелёными камнями — это комплект-трансформер с нефритом (данные владельца)
_NEPHRITE_SET_MARKER = UPLOAD_ROOT / ".nephrite_set_v1_done"


async def _merge_nephrite_set(db: AsyncSession) -> None:
    if _NEPHRITE_SET_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Классический комплект-трансформер с нефритом")
    for product in (await db.execute(select(Product).where(Product.name == "Колье с зелёными гранёными камнями"))).scalars().all():
        product.name = data["name"]
        product.price = data["price"]
        product.category = data["category"]
        product.material = data["material"]
        product.description = data["description"]
        product.images = data["images"]
        product.image = data["image"]
        product.options = data["options"]
        product.old_price = None
        product.discount_percent = None
    for product in (await db.execute(select(Product).where(Product.name == "Серьги с зелёными гранёными камнями"))).scalars().all():
        await db.delete(product)
    await db.commit()
    try:
        _NEPHRITE_SET_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEPHRITE_SET_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_LAVENDER_PHOTOS_MARKER = UPLOAD_ROOT / ".lavender_photos_v1_done"


async def _add_lavender_photos(db: AsyncSession) -> None:
    if _LAVENDER_PHOTOS_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект из танзанита")
    for product in (await db.execute(select(Product).where(Product.name.in_([data["name"], "Комплект из сиреневых камней"])))).scalars().all():
        images = list(product.images)
        product.images = (images + [u for u in data["images"] if u not in images])[:10]
    await db.commit()
    try:
        _LAVENDER_PHOTOS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _LAVENDER_PHOTOS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_AGATE_PHOTOS_MARKER = UPLOAD_ROOT / ".crazy_agate_photos_v1_done"


async def _add_agate_photos(db: AsyncSession) -> None:
    if _AGATE_PHOTOS_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект с агатом Ботсвана")
    names = [data["name"], "Комплект с кружевным агатом: колье и браслет"]
    for product in (await db.execute(select(Product).where(Product.name.in_(names)))).scalars().all():
        images = list(product.images)
        product.images = (images + [u for u in data["images"] if u not in images])[:10]
    await db.commit()
    try:
        _AGATE_PHOTOS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _AGATE_PHOTOS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_MORE_PHOTOS_V3_MARKER = UPLOAD_ROOT / ".more_photos_v3_done"


_MORE_PHOTOS_V4_MARKER = UPLOAD_ROOT / ".more_photos_v4_done"


_TANZANITE_PHOTOS_V2_MARKER = UPLOAD_ROOT / ".tanzanite_photos_v2_done"


_PHOTOS_V5_MARKER = UPLOAD_ROOT / ".more_photos_v5_done"


# Данные владельца от 27.12 (вечер): пусеты сняты, бирюза и малахит — два отдельных комплекта
# с общим сотуаром, новые цены, часть колье переехала в «Сотуары».
_OWNER_V10_MARKER = UPLOAD_ROOT / ".owner_details_v10_done"
_STUDS_REMOVED_V10 = [
    "Серьги-пусеты с изумрудом",
    "Серьги-пусеты с агатом и сердцами из горного хрусталя",
    "Серьги-пусеты с лабораторным рубином",
]
_SAUTOIR_TM = "/products/turquoise-malachite-set-5.jpg"
_OWNER_V10 = {
    "Комплект с бирюзой и малахитом: колье и сотуар": {
        "name": "Комплект с бирюзой: колье и сотуар",
        "price": 170000,
        "material": "Бирюза, малахит",
        "description": "Колье из мелкой гранёной бирюзы и длинный сотуар на тонкой цепочке с крупными гранёными бусинами бирюзы, вставками малахита и ажурными медальонами. Сотуар можно носить одной длинной нитью или вместе с колье.",
        "options": [
            {"label": "Комплект", "price": 170000, "image": "/products/turquoise-malachite-set-1.jpg"},
            {"label": "Колье", "price": 75000, "image": "/products/turquoise-malachite-set-3.jpg", "category": "КОЛЬЕ", "title": "Колье из гранёной бирюзы"},
            {"label": "Сотуар", "price": 95000, "image": _SAUTOIR_TM},
        ],
    },
    "Колье из гранёного малахита": {
        "name": "Комплект с малахитом: колье и сотуар",
        "category": "КОМПЛЕКТЫ",
        "price": 165000,
        "material": "Малахит, бирюза",
        "description": "Колье из гранёных кубиков малахита с природным узором — от светлого травяного до глубокого изумрудного оттенка — и длинный сотуар на тонкой цепочке с гранёными бусинами бирюзы, вставками малахита и ажурными медальонами. Носите вместе, создавая многослойный образ, или по отдельности.",
        "images": [
            "/products/malachite-cube-necklace-1.jpg",
            "/products/malachite-cube-necklace-2.jpg",
            _SAUTOIR_TM,
            "/products/turquoise-malachite-set-6.jpg",
            "/products/turquoise-malachite-set-8.jpg",
        ],
        "options": [
            {"label": "Комплект", "price": 165000, "image": "/products/malachite-cube-necklace-1.jpg"},
            {"label": "Колье", "price": 70000, "image": "/products/malachite-cube-necklace-2.jpg", "category": "КОЛЬЕ", "title": "Колье из гранёного малахита"},
            {"label": "Сотуар", "price": 95000, "image": _SAUTOIR_TM},
        ],
    },
    "Колье из цитрина с гранатовой каплей": {"price": 120000},
    "Колье из жемчуга": {"price": 250000},
    "Двойная цепочка с гранатом": {"category": "СОТУАРЫ"},
    "Колье из граната с горным хрусталём": {"category": "СОТУАРЫ"},
}


# На рабочем сайте «Комплекта с агатом Ботсвана» не оказалось — добавляем его заново (один раз).
_BOTSWANA_RESTORE_MARKER = UPLOAD_ROOT / ".botswana_set_restore_v1_done"


async def _restore_botswana_set(db: AsyncSession) -> None:
    if _BOTSWANA_RESTORE_MARKER.exists():
        return
    item = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект с агатом Ботсвана")
    found = (await db.execute(select(Product).where(Product.name == item["name"]))).scalars().first()
    if found is None:
        product = Product(
            name=item["name"],
            price=item["price"],
            category=item["category"],
            collection=item["collection"],
            material=item["material"],
            description=item["description"],
            image=item["image"],
            in_stock=True,
        )
        product.images = item["images"]
        product.options = item.get("options") or []
        db.add(product)
        await db.commit()
        logger.info("Восстановлен «Комплект с агатом Ботсвана»")
    try:
        _BOTSWANA_RESTORE_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _BOTSWANA_RESTORE_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Длинные колье и цепочки — это сотуары: переносим в «Сотуары» и называем по-новому.
_OWNER_V11_MARKER = UPLOAD_ROOT / ".owner_details_v11_done"
_OWNER_V11 = {
    "Колье из граната с горным хрусталём": {
        "name": "Сотуар из граната с горным хрусталём",
        "description": "Длинный сотуар из гранёного граната глубокого винного оттенка с подвеской из крупного горного хрусталя. Держатель подвески украшен мелкими камнями. Собрано вручную.",
    },
    "Длинное колье из коралла": {
        "name": "Сотуар из коралла",
        "description": "Длинная нить из круглых бусин коралла насыщенного красного цвета. Сотуар можно носить в несколько рядов или завязать свободным узлом, как на фото. Собрано вручную.",
    },
    "Двойная цепочка с изумрудом": {
        "name": "Двойной сотуар с изумрудом",
        "description": "Две тонкие цепочки с бусинами-шариками и вставками из гранёных кубиков изумруда. Лёгкий сотуар на каждый день. Особенно красиво смотрится вместе с колье из изумруда.",
    },
    "Двойная цепочка с гранатом": {"name": "Двойной сотуар с гранатом"},
    "Колье с бирюзой": {"name": "Сотуар с бирюзой"},
    "Колье с гранатовой каплей": {"name": "Сотуар с гранатовой каплей"},
    "Длинное колье с жемчугом и бирюзой": {"name": "Сотуар с жемчугом и бирюзой"},
}


# Порядок в каталоге (27.12): у каждого комплекта его изделия видны в своих разделах.
# Если цену изделия владелец не называл — оно «только в комплекте» (отдельно не продаётся).
# Слово «сет» везде заменено на «комплект». Цены аметистового комплекта — от владельца.
_OWNER_V12_MARKER = UPLOAD_ROOT / ".owner_details_v12_done"


def _so(label, image, category, title):
    return {"label": label, "price": 1, "image": image, "category": category, "title": title, "set_only": True}


_SET_ITEMS_V12 = {
    "Комплект с агатом Ботсвана": [
        _so("Колье", "/products/crazy-agate-set-7.jpg", "КОЛЬЕ", "Колье из агата Ботсвана"),
        _so("Браслет", "/products/crazy-agate-set-2.jpg", "БРАСЛЕТЫ", "Браслет из агата Ботсвана"),
    ],
    "Комплект из бордового агата: колье и серьги": [
        _so("Колье", "/products/bordeaux-agate-set-1.jpg", "КОЛЬЕ", "Колье из бордового агата"),
        _so("Серьги", "/products/bordeaux-agate-set-2.jpg", "СЕРЬГИ", "Серьги с чёрными фианитами"),
    ],
    "Комплект с бирюзой: колье и серьги": [
        _so("Колье", "/products/turquoise-set-1.jpg", "КОЛЬЕ", "Трёхрядное колье из бирюзы с кистью"),
        _so("Серьги", "/products/turquoise-set-2.jpg", "СЕРЬГИ", "Серьги-кисти из бирюзы"),
    ],
    "Комплект из пренита с подвеской-сердцем": [
        _so("Колье", "/products/prehnite-heart-set-1.jpg", "КОЛЬЕ", "Колье из пренита с подвеской-сердцем"),
        _so("Серьги", "/products/prehnite-heart-set-2.jpg", "СЕРЬГИ", "Серьги-сердца с чёрными фианитами"),
    ],
}
_AMETHYST_HEART_V12 = [
    {"label": "Колье-классика", "price": 65000, "image": "/products/amethyst-heart-set-7.jpg", "category": "КОЛЬЕ", "title": "Колье из аметиста — классика"},
    {"label": "Колье-сердце на цепочке", "price": 350000, "image": "/products/amethyst-heart-set-5.jpg", "category": "КОЛЬЕ", "title": "Колье с аметистовым сердцем на цепочке"},
]


def _no_set_word(text):
    import re

    if not text:
        return text
    forms = {"": "комплект", "а": "комплекта", "у": "комплекту", "ом": "комплектом", "е": "комплекте",
             "ы": "комплекты", "ов": "комплектов", "ам": "комплектам", "ах": "комплектах"}

    def repl(m):
        word = forms[m.group(2) or ""]
        return word.capitalize() if m.group(1) == "С" else word

    return re.sub(r"(?<![А-Яа-яЁё])([Сс])ет(а|у|ом|е|ы|ов|ам|ах)?(?![А-Яа-яЁё])", repl, text)


# Изумрудные изделия — один комплект (решение 27.12): колье, двойной сотуар, серьги-кисти, браслет.
# Карточка колье становится комплектом, отдельные карточки сотуара, серёг и браслета убираются —
# каждое изделие по-прежнему видно в своём разделе. Цены сотуара, серёг и браслета — временные.
_EMERALD_SET_MARKER = UPLOAD_ROOT / ".emerald_set_v1_done"
_EMERALD_SET = {
    "name": "Комплект из изумруда",
    "category": "КОМПЛЕКТЫ",
    "price": 770000,
    "material": "Натуральный изумруд",
    "description": "Комплект ручной работы из натурального изумруда в огранке «кубик» — от светлого до глубокого зелёного оттенка.\n"
                   "• Колье: камни в центре чередуются с рифлёными бусинами-разделителями.\n"
                   "• Двойной сотуар: две тонкие цепочки с бусинами-шариками и вставками из изумруда.\n"
                   "• Серьги-кисти на английском замке с ажурным цилиндрическим колпачком.\n"
                   "• Браслет из гранёных кубиков изумруда с рифлёными разделителями.\n"
                   "Носите вместе, создавая многослойный образ, или по отдельности.",
    "images": [
        "/products/emerald-chains-1.jpg",
        "/products/emerald-necklace-3.jpg",
        "/products/emerald-chains-2.jpg",
        "/products/emerald-necklace-4.jpg",
        "/products/emerald-necklace-5.jpg",
        "/products/emerald-tassel-earrings-1.jpg",
        "/products/emerald-bracelet-1.jpg",
        "/products/emerald-necklace-1.jpg",
        "/products/emerald-necklace-2.jpg",
    ],
    "options": [
        {"label": "Комплект", "price": 770000, "image": "/products/emerald-chains-1.jpg"},
        {"label": "Колье", "price": 320000, "image": "/products/emerald-necklace-3.jpg", "category": "КОЛЬЕ", "title": "Колье из изумруда"},
        {"label": "Двойной сотуар", "price": 150000, "image": "/products/emerald-chains-2.jpg", "category": "СОТУАРЫ", "title": "Двойной сотуар с изумрудом"},
        {"label": "Серьги-кисти", "price": 150000, "image": "/products/emerald-tassel-earrings-1.jpg", "category": "СЕРЬГИ", "title": "Серьги-кисти с изумрудом"},
        {"label": "Браслет", "price": 150000, "image": "/products/emerald-bracelet-1.jpg", "category": "БРАСЛЕТЫ", "title": "Браслет из изумруда"},
    ],
}
_EMERALD_SET_PARTS = ["Двойной сотуар с изумрудом", "Двойная цепочка с изумрудом", "Серьги-кисти с изумрудом", "Браслет из изумруда"]


# Порядок v14 (27.12): все изделия комплектов, которые видны на фото, — в своих разделах.
# Нити-сотуары из комплектов выставлены в «Сотуары» (с отдельными кадрами), колье — в «Колье»;
# серьги-сердца с лабораторным рубином вернулись на сайт.
_OWNER_V14_MARKER = UPLOAD_ROOT / ".owner_details_v14_done"
_SAUTOIR_TITLES_V14 = {
    "Колье из розового кварца": "Сотуар из розового кварца",
    "Колье из горного хрусталя": "Сотуар из горного хрусталя",
    "Колье из африканского изумруда": "Сотуар из африканского изумруда",
    "Колье из гранёного аметиста": "Сотуар из гранёного аметиста",
    "Колье из малахита": "Сотуар из малахита",
    "Колье из гранёного гематита": "Сотуар из гранёного гематита",
    "Колье из гематита-кубиков": "Сотуар из гематита-кубиков",
    "Фактурная цепь": "Сотуар — фактурная цепь",
}
_GREEN_ITEMS_V14 = {
    "Сотуар в 2 яруса из фианита": ("СОТУАРЫ", "Сотуар в два яруса из фианита"),
    "Сотуар: цепь с изумрудом": ("СОТУАРЫ", "Сотуар-цепь с изумрудом"),
    "Колье из пренита": ("КОЛЬЕ", "Колье из пренита"),
    "Колье из фианита с нефритом": ("КОЛЬЕ", "Колье из фианита с нефритом"),
}


# Тексты и цены владельца от 28.12: колье из граната (2326) и жемчужное колье AAA (2373).
_OWNER_V15_MARKER = UPLOAD_ROOT / ".owner_details_v15_done"
_OWNER_V15 = {
    "Колье из граната": {
        "price": 55000,
        "material": "Натуральный гранат",
        "description": "Изящное колье из натурального граната в ювелирной огранке — благородная классика, которая легко вписывается в повседневный гардероб и уместна в любой ситуации.\n"
                       "Глубокий, насыщенный винный оттенок камня притягивает взгляд, а тонкие грани мягко улавливают свет, создавая деликатное, живое мерцание при каждом движении.\n"
                       "Лаконичный дизайн и ручная сборка позволяют носить украшение как сольно, так и в сочетании с другими колье, добавляя образу элегантности и уверенного акцента.",
    },
    "Колье из жемчуга": {
        "name": "Колье из жемчуга AAA с фактурной бусиной",
        "material": "Натуральный жемчуг AAA, 9,8 мм",
        "description": "Воплощение вневременной элегантности и безупречного вкуса. Это колье собрано вручную из крупных натуральных жемчужин диаметром 9,8 мм высшего ювелирного качества AAA.\n"
                       "• Живой блеск и радужные переливы. Жемчужины обладают глубоким сиянием перламутра и нежной радужностью, которая мягко играет при каждом движении. Именно это благородное радужное свечение служит главным признаком исключительной чистоты и высокого класса жемчуга.\n"
                       "• Безупречный акцент. Классическую нить освежает эффектная фактурная бусина. Эта лаконичная деталь придаёт украшению современное звучание, позволяя носить его как с вечерним платьем, так и со строгим деловым жакетом.\n"
                       "Украшение, которое подчёркивает статус, мягко подсвечивает кожу и придаёт уверенность в любой ситуации — от важных переговоров до торжественного выхода.",
    },
}


# Новое изделие от владельца (4673): серьги-конго с халцедоном, авантюрином и бирюзой.
_NEW_V16_MARKER = UPLOAD_ROOT / ".new_product_v16_done"
_NEW_V16 = {
    "name": "Серьги-конго с халцедоном, авантюрином и бирюзой",
    "price": 150000,
    "category": "СЕРЬГИ",
    "collection": "БАЗОВАЯ",
    "material": "Халцедон, авантюрин, бирюза, фианиты",
    "description": "Халцедон, авантюрин и бирюза: роскошь и магия цвета. Эффектные авторские серьги ручной работы, созданные притягивать восхищённые взгляды.\n"
                   "• Сияющая основа: элегантные серьги-конго с инкрустацией дополнены выразительной подвеской — ярким небесно-голубым халцедоном в ювелирной огранке и ореоле искрящихся фианитов.\n"
                   "• Роскошная кисть: изящная шапочка с фианитами удерживает нити глубокого тёмного авантюрина («ночи Каира»), кончики которых словно обмакнули в сочную бирюзу.\n"
                   "Контраст тёмного мерцающего камня и яркой бирюзы придаёт украшению королевский шарм, визуально вытягивает силуэт шеи и делает образ по-настоящему эксклюзивным. Носите с удовольствием!",
    "images": ["/products/chalcedony-tassel-earrings-1.jpg", "/products/chalcedony-tassel-earrings-2.jpg"],
}


# Новое изделие от владельца (2294): жемчужный сотуар со съёмной кистью из халцедона, 300 000.
_NEW_V17_MARKER = UPLOAD_ROOT / ".new_product_v17_done"
_NEW_V17 = {
    "name": "Жемчужный сотуар со съёмной кистью из халцедона",
    "price": 300000,
    "category": "СОТУАРЫ",
    "collection": "БАЗОВАЯ",
    "material": "Натуральный жемчуг, зелёный халцедон",
    "description": "Утончённый удлинённый сотуар ручной работы, построенный на живой игре форм и фактур. В основе украшения — ритмичное сочетание натурального жемчуга двух размеров: миниатюрные жемчужины деликатно чередуются с более крупными, создавая плавную динамику и благородный перламутровый перелив.\n"
                   "Главный акцент композиции — пышная съёмная кисточка из насыщенного зелёного халцедона, закреплённая в ажурной шапочке. Благодаря удобному замку сотуар легко трансформируется под ваш образ и настроение:\n"
                   "• С кисточкой — становится эффектной вертикалью, визуально вытягивающей силуэт и добавляющей наряду статуса.\n"
                   "• Без подвески — превращается в лаконичную жемчужную нить, которую можно носить в один длинный ряд или обернуть вокруг шеи в два яруса.\n"
                   "Создано в единственном экземпляре для тех, кто ценит индивидуальность и безупречную ручную работу.",
    "images": ["/products/pearl-chalcedony-sautoir-1.jpg", "/products/pearl-chalcedony-sautoir-2.jpg"],
}


# 28.12: четыре нити из комплектов — это колье, а не сотуары; в карточке — общий кадр,
# где изделие видно целиком. «Трёхрядное колье из бирюзы» → «трёхъярусное».
_OWNER_V18_MARKER = UPLOAD_ROOT / ".owner_details_v18_done"
_NECKLACES_V18 = {
    "Сотуар из африканского изумруда": ("Колье из африканского изумруда", "/products/emerald-amethyst-set-full-a.jpg"),
    "Сотуар из гранёного аметиста": ("Колье из гранёного аметиста", "/products/emerald-amethyst-set-full-b.jpg"),
    "Сотуар из розового кварца": ("Колье из розового кварца", "/products/rose-quartz-crystal-set-2.jpg"),
    "Сотуар из горного хрусталя": ("Колье из горного хрусталя", "/products/rose-quartz-crystal-set-full-b.jpg"),
}


# 28.12: в комплекте Ботсвана — два разных кадра колье на шее и два кадра браслета в руке.
_AGATE_PHOTOS_V19_MARKER = UPLOAD_ROOT / ".agate_photos_v19_done"


async def _agate_photos_v19(db: AsyncSession) -> None:
    if _AGATE_PHOTOS_V19_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект с агатом Ботсвана")
    for product in (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().all():
        product.images = data["images"]
        product.image = data["images"][0]
    await db.commit()
    try:
        _AGATE_PHOTOS_V19_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _AGATE_PHOTOS_V19_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v18(db: AsyncSession) -> None:
    if _OWNER_V18_MARKER.exists():
        return
    for product in (await db.execute(select(Product))).scalars().all():
        opts = []
        changed = False
        for o in product.options:
            if o.get("title") in _NECKLACES_V18:
                title, card = _NECKLACES_V18[o["title"]]
                o = dict(o, category="КОЛЬЕ", title=title, card=card)
                changed = True
            elif o.get("title") == "Трёхрядное колье из бирюзы с кистью":
                o = dict(o, title="Трёхъярусное колье из бирюзы с кистью")
                changed = True
            opts.append(o)
        if changed:
            product.options = opts
        if product.description and "Трёхрядное колье из гранёной бирюзы" in product.description:
            product.description = product.description.replace("Трёхрядное колье из гранёной бирюзы", "Трёхъярусное колье из гранёной бирюзы")
    await db.commit()
    try:
        _OWNER_V18_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V18_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _add_new_v17(db: AsyncSession) -> None:
    if _NEW_V17_MARKER.exists():
        return
    data = _NEW_V17
    if (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().first() is None:
        product = Product(
            name=data["name"], price=data["price"], category=data["category"], collection=data["collection"],
            material=data["material"], description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
    await db.commit()
    try:
        _NEW_V17_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEW_V17_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _add_new_v16(db: AsyncSession) -> None:
    if _NEW_V16_MARKER.exists():
        return
    data = _NEW_V16
    if (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().first() is None:
        product = Product(
            name=data["name"],
            price=data["price"],
            category=data["category"],
            collection=data["collection"],
            material=data["material"],
            description=data["description"],
            image=data["images"][0],
            in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
    # тот же кадр показывает и слейв-браслет — добавляем его в галерею браслета
    for bracelet in (await db.execute(select(Product).where(Product.name == "Слейв-браслет с авантюрином и бирюзой"))).scalars().all():
        imgs = list(bracelet.images)
        if "/products/chalcedony-tassel-earrings-2.jpg" not in imgs:
            bracelet.images = (imgs + ["/products/chalcedony-tassel-earrings-2.jpg"])[:10]
    await db.commit()
    try:
        _NEW_V16_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEW_V16_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v15(db: AsyncSession) -> None:
    if _OWNER_V15_MARKER.exists():
        return
    for name, data in _OWNER_V15.items():
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            for key, value in data.items():
                setattr(product, key, value)
    await db.commit()
    try:
        _OWNER_V15_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V15_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v14(db: AsyncSession) -> None:
    if _OWNER_V14_MARKER.exists():
        return
    for product in (await db.execute(select(Product))).scalars().all():
        opts = []
        changed = False
        for o in product.options:
            if o.get("title") in _SAUTOIR_SET_ITEMS and not o.get("category"):
                o = dict(o, category="СОТУАРЫ", card=_SAUTOIR_SET_ITEMS[o["title"]],
                         title=_SAUTOIR_TITLES_V14.get(o["title"], o["title"]))
                changed = True
            elif product.name == "Комплект с бирюзой: колье и сотуар" and o["label"] == "Сотуар" and not o.get("category"):
                o = dict(o, category="СОТУАРЫ", title="Сотуар с бирюзой и малахитом")
                changed = True
            elif product.name.startswith("Многослойный комплект") and o["label"] in _GREEN_ITEMS_V14 and not o.get("category"):
                cat, title = _GREEN_ITEMS_V14[o["label"]]
                o = dict(o, category=cat, title=title)
                changed = True
            opts.append(o)
        if product.name == "Комплект из пренита с подвеской-сердцем" and not any(o["label"] == "Подвеска" for o in opts):
            opts.append({"label": "Подвеска", "price": 1, "image": "/products/prehnite-heart-set-3.jpg",
                         "category": "ПОДВЕСКИ", "title": "Подвеска-сердце с чёрными фианитами", "set_only": True})
            changed = True
        if changed:
            product.options = opts
    ruby = next(p for p in INITIAL_PRODUCTS if p["name"] == "Серьги-пусеты с лабораторным рубином")
    exists = (await db.execute(select(Product).where(Product.name.contains("лабораторным рубином")))).scalars().first()
    if exists is None:
        product = Product(
            name="Серьги-сердца с лабораторным рубином",
            price=ruby["price"],
            category=ruby["category"],
            collection=ruby["collection"],
            material=ruby["material"],
            description=ruby["description"],
            image=ruby["image"],
            in_stock=True,
        )
        product.images = ruby["images"]
        db.add(product)
    await db.commit()
    try:
        _OWNER_V14_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V14_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _merge_emerald_set(db: AsyncSession) -> None:
    if _EMERALD_SET_MARKER.exists():
        return
    base = (await db.execute(select(Product).where(Product.name == "Колье из изумруда"))).scalars().first()
    if base is not None:
        for key in ("name", "category", "price", "material", "description"):
            setattr(base, key, _EMERALD_SET[key])
        base.images = _EMERALD_SET["images"]
        base.image = _EMERALD_SET["images"][0]
        base.options = _EMERALD_SET["options"]
        base.old_price = None
        base.discount_percent = None
        for name in _EMERALD_SET_PARTS:
            for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
                await db.delete(product)
    await db.commit()
    try:
        _EMERALD_SET_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _EMERALD_SET_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v12(db: AsyncSession) -> None:
    if _OWNER_V12_MARKER.exists():
        return
    for product in (await db.execute(select(Product))).scalars().all():
        product.name = _no_set_word(product.name)
        product.description = _no_set_word(product.description)
        opts = [dict(o, title=_no_set_word(o["title"])) if o.get("title") else o for o in product.options]
        extra = _SET_ITEMS_V12.get(product.name)
        if extra:
            have = {o["label"] for o in opts}
            opts = opts + [dict(o) for o in extra if o["label"] not in have]
        if product.name == "Комплект из аметиста: колье, сотуар и подвеска-сердце":
            opts = [dict(o) for o in _AMETHYST_HEART_V12]
            product.price = 65000
        product.options = opts
    await db.commit()
    try:
        _OWNER_V12_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V12_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v11(db: AsyncSession) -> None:
    if _OWNER_V11_MARKER.exists():
        return
    for name, data in _OWNER_V11.items():
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            product.category = "СОТУАРЫ"
            for key, value in data.items():
                setattr(product, key, value)
    await db.commit()
    try:
        _OWNER_V11_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V11_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _apply_owner_v10(db: AsyncSession) -> None:
    if _OWNER_V10_MARKER.exists():
        return
    for name in _STUDS_REMOVED_V10:
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            await db.delete(product)
    for name, data in _OWNER_V10.items():
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            for key in ("name", "price", "category", "material", "description"):
                if key in data:
                    setattr(product, key, data[key])
            if "images" in data:
                product.images = data["images"]
                product.image = data["images"][0]
            if "options" in data:
                product.options = data["options"]
            product.old_price = None
            product.discount_percent = None
    await db.commit()
    try:
        _OWNER_V10_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V10_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _add_more_photos_v5(db: AsyncSession) -> None:
    """Фото 2560 в агатовый комплект и кадр 2951 обратно в танзанит (по данным владельца)."""
    if _PHOTOS_V5_MARKER.exists():
        return
    for name in ("Комплект с агатом Ботсвана", "Комплект из танзанита"):
        data = next(p for p in INITIAL_PRODUCTS if p["name"] == name)
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            product.images = data["images"]
    await db.commit()
    try:
        _PHOTOS_V5_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _PHOTOS_V5_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _update_tanzanite_photos(db: AsyncSession) -> None:
    """Новая съёмка комплекта из танзанита (2953–2971) вместо прежних кадров."""
    if _TANZANITE_PHOTOS_V2_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект из танзанита")
    for product in (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().all():
        product.images = data["images"]
        product.image = data["image"]
        product.options = data["options"]
        product.description = data["description"]
    await db.commit()
    try:
        _TANZANITE_PHOTOS_V2_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _TANZANITE_PHOTOS_V2_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _add_more_photos_v4(db: AsyncSession) -> None:
    if _MORE_PHOTOS_V4_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект из аметиста: колье, сотуар и подвеска-сердце")
    for product in (await db.execute(select(Product).where(Product.name == data["name"]))).scalars().all():
        images = list(product.images)
        product.images = (images + [u for u in data["images"] if u not in images])[:10]
    await db.commit()
    try:
        _MORE_PHOTOS_V4_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _MORE_PHOTOS_V4_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


async def _add_more_photos_v3(db: AsyncSession) -> None:
    if _MORE_PHOTOS_V3_MARKER.exists():
        return
    for name in ("Комплект с бирюзой и малахитом: колье и сотуар", "Комплект из аметиста: колье, сотуар и подвеска-сердце"):
        data = next(p for p in INITIAL_PRODUCTS if p["name"] == name)
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            images = list(product.images)
            product.images = (images + [u for u in data["images"] if u not in images])[:10]
    await db.commit()
    try:
        _MORE_PHOTOS_V3_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _MORE_PHOTOS_V3_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Сиреневые изделия — это комплект из танзанита (данные владельца): колье с солнцем входит в него
_TANZANITE_MARKER = UPLOAD_ROOT / ".tanzanite_set_v1_done"


async def _merge_tanzanite_set(db: AsyncSession) -> None:
    if _TANZANITE_MARKER.exists():
        return
    data = next(p for p in INITIAL_PRODUCTS if p["name"] == "Комплект из танзанита")
    for product in (await db.execute(select(Product).where(Product.name == "Комплект из сиреневых камней"))).scalars().all():
        product.name = data["name"]
        product.price = data["price"]
        product.category = data["category"]
        product.material = data["material"]
        product.description = data["description"]
        product.images = data["images"]
        product.image = data["image"]
        product.options = data["options"]
        product.old_price = None
        product.discount_percent = None
    for product in (await db.execute(select(Product).where(Product.name == "Колье из сиреневых камней с подвеской-солнцем"))).scalars().all():
        await db.delete(product)
    await db.commit()
    try:
        _TANZANITE_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _TANZANITE_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_OPTION_PHOTOS_V2_MARKERS = {
    name: UPLOAD_ROOT / f".option_photos_v2_{i}_done"
    for i, name in enumerate([
        "Чокер из чёрной шпинели с зелёной подвеской",
        "Чокер из чёрной шпинели с голубой подвеской",
        "Комплект из розового кварца и горного хрусталя",
        "Сет из коралла: колье и серьги",
        "Комплект из турквенита: колье и серьги",
        "Комплект из аметиста со съёмными кистями",
    ])
}
_DUO_SET_PHOTOS_MARKERS = {
    "Комплект из розового кварца и горного хрусталя": UPLOAD_ROOT / ".rose_quartz_set_photos_v1_done",
    "Комплект из изумруда и аметиста": UPLOAD_ROOT / ".emerald_amethyst_set_photos_v1_done",
}


async def _update_option_photos(db: AsyncSession, name: str, marker) -> None:
    """Подставляет фото вариантов и галерею из каталога; цены в базе не трогает."""
    if marker.exists():
        return
    data = next((p for p in INITIAL_PRODUCTS if p["name"] == name), None)
    if data:
        images_by_label = {o["label"]: o.get("image") for o in data.get("options", [])}
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            product.options = [
                dict(o, image=images_by_label.get(o["label"]) or o.get("image")) for o in product.options
            ]
            product.images = data["images"]
        await db.commit()
    try:
        marker.parent.mkdir(parents=True, exist_ok=True)
        marker.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку фото вариантов: {exc}")


# Кнопка «Комплект» с ценой = сумма всех изделий, где владелец не назвал цену комплекта.
_SET_TOTALS_MARKER = UPLOAD_ROOT / ".set_totals_v1_done"
_SET_TOTALS = [
    "Сет из коралла: колье и серьги",
    "Комплект из турквенита: колье и серьги",
    "Комплект из аметиста со съёмными кистями",
    "Комплект из граната — коллекция «Шаңырақ»",
]


async def _add_set_totals(db: AsyncSession) -> None:
    if _SET_TOTALS_MARKER.exists():
        return
    by_name = {p["name"]: p for p in INITIAL_PRODUCTS}
    for name in _SET_TOTALS:
        set_option = by_name[name]["options"][0]
        for product in (await db.execute(select(Product).where(Product.name == name))).scalars().all():
            opts = product.options
            if any(o["label"] == "Комплект" for o in opts):
                continue
            total = sum(o["price"] for o in opts if not o.get("price_from"))
            product.options = [dict(set_option, price=total)] + opts
            product.price = total
            product.old_price = None
            product.discount_percent = None
    await db.commit()
    try:
        _SET_TOTALS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _SET_TOTALS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку цен комплектов: {exc}")


# Перекадрированные фото вариантов (менее крупный план, резче) под новыми именами,
# чтобы браузеры не показывали старые копии из кэша.
_RECROP_V2_MARKER = UPLOAD_ROOT / ".recrop_v2_done"
_RECROP_V2 = ["spinel-choker-green-earrings", "spinel-choker-green-pendant", "spinel-choker-blue-earrings", "spinel-choker-blue-pendant", "spinel-choker-green-strand", "spinel-choker-blue-strand", "gold-layered-set-hematite-faceted", "gold-layered-set-malachite", "gold-layered-set-hematite-cubes", "gold-layered-set-chain", "gold-layered-set-ring", "rose-quartz-crystal-set-quartz", "rose-quartz-crystal-set-crystal", "emerald-amethyst-set-emerald", "emerald-amethyst-set-amethyst", "red-fringe-set-necklace", "blue-hoop-set-necklace", "violet-tassel-set-necklace", "violet-tassel-set-pendant", "bordeaux-tassel-set-necklace", "bordeaux-tassel-set-pendant"]


async def _apply_recrop_v2(db: AsyncSession) -> None:
    if _RECROP_V2_MARKER.exists():
        return
    mapping = {f"/products/{n}.jpg": f"/products/{n}-v2.jpg" for n in _RECROP_V2}
    for product in (await db.execute(select(Product))).scalars().all():
        images = [mapping.get(u, u) for u in product.images]
        if images != list(product.images):
            product.images = images
        opts = product.options
        new_opts = [dict(o, image=mapping.get(o.get("image"), o.get("image"))) if o.get("image") else o for o in opts]
        if new_opts != opts:
            product.options = new_opts
    await db.commit()
    try:
        _RECROP_V2_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _RECROP_V2_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку новых кадров: {exc}")


_RECROP_V3_MARKER = UPLOAD_ROOT / ".recrop_v3_done"


async def _apply_recrop_v3(db: AsyncSession) -> None:
    if _RECROP_V3_MARKER.exists():
        return
    old, new = "/products/bordeaux-tassel-set-necklace-v2.jpg", "/products/bordeaux-tassel-set-necklace-v3.jpg"
    for product in (await db.execute(select(Product))).scalars().all():
        if old in product.images:
            product.images = [new if u == old else u for u in product.images]
        opts = product.options
        if any(o.get("image") == old for o in opts):
            product.options = [dict(o, image=new) if o.get("image") == old else o for o in opts]
    await db.commit()
    try:
        _RECROP_V3_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _RECROP_V3_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку новых кадров: {exc}")


async def _add_new_products(db: AsyncSession) -> None:
    for item, marker in _NEW_PRODUCTS:
        if marker.exists():
            continue
        result = await db.execute(select(Product).where(Product.name == item["name"]))
        if result.scalars().first() is None:
            product = Product(
                name=item["name"],
                price=item["price"],
                category=item["category"],
                collection=item["collection"],
                material=item["material"],
                size=item.get("size"),
                extra_details=item.get("extra_details"),
                description=item["description"],
                image=item["image"],
                in_stock=True,
            )
            product.images = item["images"]
            product.options = item.get("options") or []
            db.add(product)
            await db.commit()
            logger.info(f"Добавлен товар «{item['name']}»")
        try:
            marker.parent.mkdir(parents=True, exist_ok=True)
            marker.write_text("ok", encoding="utf-8")
        except OSError as exc:
            logger.warning(f"Не удалось сохранить отметку добавления «{item['name']}»: {exc}")


# Цены, материалы и описания колье от владельца магазина (декабрь 2026).
# Применяются к работающей базе один раз; дальнейшие правки — через админку.
_PRODUCT_DETAILS_V1 = {
    "Длинное колье из коралла": {
        "price": 280000,
        "description": "Длинная нить из круглых бусин коралла насыщенного красного цвета. Колье можно носить в несколько рядов или завязать свободным узлом, как на фото. Собрано вручную."
    },
    "Колье из граната с горным хрусталём": {
        "price": 250000,
        "material": "Натуральный гранат, горный хрусталь",
        "description": "Длинное колье из гранёного граната глубокого винного оттенка с подвеской из крупного горного хрусталя. Держатель подвески украшен мелкими камнями. Собрано вручную."
    },
    "Колье с бирюзой": {
        "price": 120000,
        "description": "Длинное колье на тонкой цепочке с бусинами бирюзы и блестящими металлическими шариками. Носится в два ряда, как на фото, или одной длинной нитью. Лёгкое украшение, которое легко сочетать с другими."
    },
    "Колье из аметиста с подвеской": {
        "price": 65000,
        "description": "Нить из гранёного аметиста нежного фиолетового оттенка с подвеской в виде спички с ярко-розовой головкой. Держатель подвески украшен мелкими камнями. Классический камень и игривая деталь в одном украшении."
    },
    "Колье из изумруда": {
        "price": 320000,
        "description": "Колье из гранёных бусин-кубиков изумруда — от светлого до глубокого зелёного оттенка. В центре камни чередуются с рифлёными бусинами-разделителями. Собрано вручную."
    },
    "Колье из коралла": {
        "price": 250000,
        "description": "Колье из гранёного коралла яркого красного цвета: к центру бусины становятся крупнее и чередуются с рифлёными бусинами-разделителями. Хорошо смотрится и отдельно, и вместе с другими украшениями."
    },
    "Колье из граната": {
        "price": 250000,
        "description": "Колье из гранёного граната глубокого винного цвета, который красиво играет на свету. В центре — рифлёные бусины-разделители. Собрано вручную."
    },
    "Колье из чёрной шпинели": {
        "price": 95000,
        "description": "Колье из мелкой гранёной чёрной шпинели с ярким блеском граней. В центре — одна рифлёная бусина. Универсальное украшение и на каждый день, и на вечер."
    }
}
_PRODUCT_DETAILS_MARKER = UPLOAD_ROOT / ".product_details_v1_done"


async def _update_product_details(db: AsyncSession) -> None:
    if _PRODUCT_DETAILS_MARKER.exists():
        return
    changed = 0
    for name, data in _PRODUCT_DETAILS_V1.items():
        result = await db.execute(select(Product).where(Product.name == name))
        for product in result.scalars().all():
            product.price = data["price"]
            product.description = data["description"]
            if data.get("material"):
                product.material = data["material"]
            # старая цена со скидкой теряет смысл при новой цене
            product.old_price = None
            product.discount_percent = None
            changed += 1
    if changed:
        await db.commit()
        logger.info(f"Обновлены цены и описания колье: {changed} шт.")
    try:
        _PRODUCT_DETAILS_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _PRODUCT_DETAILS_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку обновления описаний: {exc}")


# Новые изделия от владельца (30.12.2026, IMG_5194–5391): 31 украшение с ценами владельца.
_NEW_V20_MARKER = UPLOAD_ROOT / ".new_products_v20_done"
_NEW_V20 = [
    {
        "name": "Браслет из горного хрусталя",
        "price": 36000,
        "category": "БРАСЛЕТЫ",
        "material": "Горный хрусталь, жемчуг",
        "description": "Лёгкий браслет из гранёных прозрачных бусин с мягким переливом. Есть варианты с жемчужинами и с крупным гранёным кристаллом — красиво носить по одному или по несколько сразу. Цена за один браслет; понравившийся вариант укажите в комментарии к заказу.",
        "images": ["/products/crystal-bracelet-4.jpg", "/products/crystal-bracelet-1.jpg", "/products/crystal-bracelet-2.jpg", "/products/crystal-bracelet-3.jpg"],
    },
    {
        "name": "Браслет из лазурита",
        "price": 35000,
        "category": "БРАСЛЕТЫ",
        "material": "Лазурит",
        "description": "Браслет из гладких бусин лазурита глубокого синего цвета с природными вкраплениями. Есть варианты с крупными и мелкими бусинами, они красиво сочетаются в паре. Цена за один браслет; размер бусин укажите в комментарии к заказу.",
        "images": ["/products/lapis-bracelet-1.jpg", "/products/lapis-bracelet-2.jpg"],
    },
    {
        "name": "Браслет с малахитом",
        "price": 35000,
        "category": "БРАСЛЕТЫ",
        "material": "Малахит, чёрные бусины",
        "description": "Браслет с малахитом насыщенного зелёного оттенка. Есть варианты: чёрные бусины с крупной малахитовой вставкой и тонкие нити из малахита. Цена за один браслет; понравившийся вариант укажите в комментарии к заказу.",
        "images": ["/products/malachite-bracelet-1.jpg", "/products/malachite-bracelet-2.jpg"],
    },
    {
        "name": "Браслет из гематита с лазуритом",
        "price": 45000,
        "category": "БРАСЛЕТЫ",
        "material": "Гематит, лазурит",
        "description": "Браслет из гладких зеркальных бусин гематита с тремя крупными гранёными камнями лазурита в центре. Выразительное украшение, которое хорошо смотрится и само по себе.",
        "images": ["/products/hematite-lapis-bracelet-1.jpg", "/products/hematite-lapis-bracelet-2.jpg", "/products/hematite-lapis-bracelet-3.jpg"],
    },
    {
        "name": "Браслет из агата с лазуритом",
        "price": 50000,
        "category": "БРАСЛЕТЫ",
        "material": "Агат, лазурит",
        "description": "Браслет из бусин агата тёплого красного оттенка с центральной бусиной лазурита. Серьги-кольца с фото — в подарок к этому украшению.",
        "images": ["/products/agate-lapis-bracelet-1.jpg"],
    },
    {
        "name": "Многорядный браслет из авантюрина",
        "price": 75000,
        "category": "БРАСЛЕТЫ",
        "material": "Авантюрин",
        "description": "Объёмный браслет из нескольких нитей гранёного тёмно-синего авантюрина с мерцающими искрами. Застёжка — крупное кольцо, которое становится частью украшения.",
        "images": ["/products/aventurine-bracelet-1.jpg", "/products/aventurine-bracelet-2.jpg", "/products/aventurine-bracelet-3.jpg"],
    },
    {
        "name": "Многорядный браслет из чёрной шпинели",
        "price": 85000,
        "category": "БРАСЛЕТЫ",
        "material": "Чёрная шпинель",
        "description": "Браслет из нескольких нитей гранёной чёрной шпинели с ярким блеском граней. Застёжка в виде бусины, усыпанной мелкими камнями.",
        "images": ["/products/spinel-bracelet-1.jpg", "/products/spinel-bracelet-2.jpg"],
    },
    {
        "name": "Трёхрядный браслет из граната",
        "price": 95000,
        "category": "БРАСЛЕТЫ",
        "material": "Гранат",
        "description": "Браслет из трёх нитей гранёного граната винного оттенка со вставками-цветками и застёжкой-кольцом. Хорошо сочетается с серьгами-кольцами с гранатом.",
        "images": ["/products/garnet-star-bracelet-1.jpg", "/products/garnet-star-bracelet-2.jpg", "/products/garnet-star-bracelet-3.jpg"],
    },
    {
        "name": "Серьги-кольца с гранатом",
        "price": 45000,
        "category": "СЕРЬГИ",
        "material": "Гранат",
        "description": "Гладкие серьги-кольца с подвесками, собранными из гранёных бусин граната. Хорошо сочетаются с трёхрядным браслетом из граната.",
        "images": ["/products/garnet-hoop-earrings-1.jpg", "/products/garnet-hoop-earrings-2.jpg"],
    },
    {
        "name": "Серьги с рубиновыми каплями и малахитом",
        "price": 75000,
        "category": "СЕРЬГИ",
        "material": "Рубин, малахит",
        "description": "Длинные серьги с ажурным основанием и подвижными подвесками: капли насыщенного красного цвета и бусины малахита. Подвеска-капля с фото — в подарок к серьгам.",
        "images": ["/products/ruby-malachite-earrings-1.jpg", "/products/ruby-malachite-earrings-2.jpg", "/products/ruby-malachite-earrings-3.jpg"],
    },
    {
        "name": "Серьги-кисти с чёрной шпинелью",
        "price": 95000,
        "category": "СЕРЬГИ",
        "material": "Чёрная шпинель",
        "description": "Серьги с пышными кистями из гранёной чёрной шпинели. Камни подвижны и играют на свету при каждом повороте головы.",
        "images": ["/products/spinel-tassel-earrings-1.jpg", "/products/spinel-tassel-earrings-2.jpg", "/products/spinel-tassel-earrings-3.jpg"],
    },
    {
        "name": "Серьги-кисти с бирюзой",
        "price": 95000,
        "category": "СЕРЬГИ",
        "material": "Бирюза",
        "description": "Серьги-кольца с кистями из голубой бирюзы в ажурных чернёных шапочках. Хорошо сочетаются с тонким колье из бирюзы.",
        "images": ["/products/turquoise-tassel-earrings-1.jpg", "/products/turquoise-tassel-earrings-2.jpg"],
    },
    {
        "name": "Тонкое колье из бирюзы",
        "price": 80000,
        "category": "КОЛЬЕ",
        "material": "Бирюза",
        "description": "Тонкое колье из мелких бусин бирюзы яркого голубого оттенка. Серьги-кисти с фото продаются отдельно.",
        "images": ["/products/turquoise-strand-necklace-1.jpg", "/products/turquoise-strand-necklace-2.jpg"],
    },
    {
        "name": "Два колье из цирконов",
        "price": 70000,
        "category": "КОЛЬЕ",
        "material": "Циркон",
        "description": "Пара тонких колье из гранёных цирконов: нежно-розовое и винное. Их можно носить вместе слоями или по отдельности. Цена за оба колье. Серьги-кольца с фото — в подарок к этому украшению.",
        "images": ["/products/zircon-duo-necklace-1.jpg", "/products/zircon-duo-necklace-2.jpg", "/products/zircon-duo-necklace-3.jpg"],
    },
    {
        "name": "Колье из малахита с центральной бусиной",
        "price": 90000,
        "category": "КОЛЬЕ",
        "material": "Малахит",
        "description": "Колье из гранёного малахита с природным рисунком и одной гладкой бусиной в центре. Длина регулируется цепочкой.",
        "images": ["/products/malachite-bead-necklace-1.jpg", "/products/malachite-bead-necklace-2.jpg", "/products/malachite-bead-necklace-3.jpg"],
    },
    {
        "name": "Колье из турквенита с жемчужиной",
        "price": 115000,
        "category": "КОЛЬЕ",
        "material": "Турквенит, жемчуг",
        "description": "Колье из гранёных бусин турквенита яркого бирюзового оттенка с крупной жемчужиной в центре. Длина регулируется цепочкой. Серьги-кольца с фото — в подарок к этому украшению.",
        "images": ["/products/turquenite-pearl-necklace-1.jpg", "/products/turquenite-pearl-necklace-2.jpg", "/products/turquenite-pearl-necklace-3.jpg"],
    },
    {
        "name": "Многорядное колье из лазурита, жемчуга и гематита",
        "price": 125000,
        "category": "КОЛЬЕ",
        "material": "Лазурит, жемчуг, гематит",
        "description": "Четыре ряда разной фактуры: синий лазурит, тёмный жемчуг и гранёный гематит. Объёмное колье, которое само становится центром образа.",
        "images": ["/products/lapis-pearl-necklace-1.jpg", "/products/lapis-pearl-necklace-2.jpg", "/products/lapis-pearl-necklace-3.jpg", "/products/lapis-pearl-necklace-4.jpg"],
    },
    {
        "name": "Тонкое колье из цитрина",
        "price": 130000,
        "category": "КОЛЬЕ",
        "material": "Цитрин",
        "description": "Нежное колье из мелких бусин цитрина, 2 мм: от прозрачных до тёплых медовых. Почти невесомое, хорошо смотрится отдельно и в слоях. Серьги-кольца с фото — в подарок к этому украшению.",
        "images": ["/products/citrine-necklace-1.jpg", "/products/citrine-necklace-2.jpg", "/products/citrine-necklace-3.jpg", "/products/citrine-necklace-4.jpg"],
    },
    {
        "name": "Колье из чёрного жемчуга",
        "price": 180000,
        "category": "КОЛЬЕ",
        "material": "Жемчуг",
        "description": "Колье из тёмного жемчуга формы «рис» с зеленоватыми, синими и пурпурными переливами. Длина регулируется цепочкой.",
        "images": ["/products/black-pearl-necklace-1.jpg", "/products/black-pearl-necklace-2.jpg", "/products/black-pearl-necklace-3.jpg", "/products/black-pearl-necklace-4.jpg"],
    },
    {
        "name": "Колье с гранатом-сердцем",
        "price": 280000,
        "category": "КОЛЬЕ",
        "material": "Гранат",
        "description": "Крупный гранёный гранат в форме сердца на тонкой цепочке. Глубокий тёмно-красный цвет раскрывается на свету.",
        "images": ["/products/garnet-heart-necklace-1.jpg", "/products/garnet-heart-necklace-2.jpg"],
    },
    {
        "name": "Колье с аметистом-сердцем",
        "price": 280000,
        "category": "КОЛЬЕ",
        "material": "Аметист",
        "description": "Крупный гранёный аметист в форме сердца на тонкой цепочке. Насыщенный фиолетовый цвет с яркими бликами.",
        "images": ["/products/amethyst-heart-necklace-1.jpg", "/products/amethyst-heart-necklace-2.jpg"],
    },
    {
        "name": "Сотуар из чёрного агата с кистью",
        "price": 75000,
        "category": "СОТУАРЫ",
        "material": "Агат",
        "description": "Длинный сотуар из гранёного чёрного агата с подвеской из трёх нитей. Можно носить одной длинной нитью или обернуть в несколько рядов.",
        "images": ["/products/agate-tassel-sautoir-1.jpg", "/products/agate-tassel-sautoir-2.jpg", "/products/agate-tassel-sautoir-3.jpg"],
    },
    {
        "name": "Сотуар с лазуритом на цепочке",
        "price": 75000,
        "category": "СОТУАРЫ",
        "material": "Лазурит, цепочка",
        "description": "Длинная цепочка с гранёными камнями лазурита и блестящими бусинами. Можно носить в один ряд или сложить вдвое. Браслеты с фото продаются отдельно. Серьги-кольца с фото — в подарок к этому украшению.",
        "images": ["/products/lapis-chain-sautoir-1.jpg", "/products/lapis-chain-sautoir-2.jpg"],
    },
    {
        "name": "Сотуар из зелёных цирконов",
        "price": 90000,
        "category": "СОТУАРЫ",
        "material": "Циркон",
        "description": "Длинная нить из мелких гранёных цирконов нежного оливкового оттенка. Можно носить одной нитью или обернуть в несколько рядов.",
        "images": ["/products/green-zircon-sautoir-1.jpg", "/products/green-zircon-sautoir-2.jpg", "/products/green-zircon-sautoir-3.jpg", "/products/green-zircon-sautoir-4.jpg"],
    },
    {
        "name": "Сотуар с турмалином и подвеской",
        "price": 95000,
        "category": "СОТУАРЫ",
        "material": "Турмалин, цепочка",
        "description": "Длинная цепочка с гранёным турмалином в форме зерна: розовым, зелёным, голубым, тёмно-синим и медовым. Подвеска с тремя подвижными нитями завершает украшение.",
        "images": ["/products/tourmaline-sautoir-1.jpg", "/products/tourmaline-sautoir-2.jpg", "/products/tourmaline-sautoir-3.jpg", "/products/tourmaline-sautoir-4.jpg"],
    },
    {
        "name": "Сотуар с тёмным жемчугом",
        "price": 150000,
        "category": "СОТУАРЫ",
        "material": "Жемчуг",
        "description": "Длинный сотуар, где жемчужины с серо-синим переливом чередуются с тонкими блестящими трубочками. Можно носить одной нитью или обернуть в несколько рядов.",
        "images": ["/products/pearl-chain-sautoir-1.jpg", "/products/pearl-chain-sautoir-2.jpg", "/products/pearl-chain-sautoir-3.jpg", "/products/pearl-chain-sautoir-4.jpg"],
    },
    {
        "name": "Кольцо с розовым сапфиром",
        "price": 250000,
        "category": "КОЛЬЦА",
        "material": "Розовый сапфир",
        "description": "Лаконичное кольцо с розовым сапфиром. Наличие вашего размера уточните перед заказом.",
        "images": ["/products/pink-sapphire-ring-1.jpg", "/products/pink-sapphire-ring-2.jpg", "/products/pink-sapphire-ring-3.jpg"],
    },
    {
        "name": "Кольцо с сиреневым сапфиром",
        "price": 250000,
        "category": "КОЛЬЦА",
        "material": "Сапфир",
        "description": "Тонкое кольцо с сапфиром сиреневого оттенка в четырёх крапанах. Наличие вашего размера уточните перед заказом.",
        "images": ["/products/lavender-sapphire-ring-1.jpg", "/products/lavender-sapphire-ring-2.jpg", "/products/lavender-sapphire-ring-3.jpg"],
    },
    {
        "name": "Кольцо с аметистом",
        "price": 250000,
        "category": "КОЛЬЦА",
        "material": "Аметист",
        "description": "Кольцо с круглым гранёным аметистом глубокого фиолетового цвета. Наличие вашего размера уточните перед заказом.",
        "images": ["/products/amethyst-ring-1.jpg", "/products/amethyst-ring-2.jpg", "/products/amethyst-ring-3.jpg"],
    },
    {
        "name": "Кольцо с аметистом и сапфиром",
        "price": 650000,
        "category": "КОЛЬЦА",
        "material": "Аметист, сапфир",
        "description": "Открытое кольцо с двумя камнями: крупный аметист шахматной огранки и небольшой сапфир напротив. Наличие вашего размера уточните перед заказом.",
        "images": ["/products/amethyst-sapphire-ring-1.jpg", "/products/amethyst-sapphire-ring-2.jpg", "/products/amethyst-sapphire-ring-3.jpg"],
    },
    {
        "name": "Комплект с аметистом — коллекция «Ару Султан»",
        "price": 850000,
        "category": "КОМПЛЕКТЫ",
        "material": "Аметист",
        "description": "Комплект коллекции «Ару Султан»: жёсткий браслет и серьги с плавными завитками, напоминающими национальный орнамент, и гранёными аметистами.",
        "images": ["/products/aru-sultan-amethyst-set-1.jpg", "/products/aru-sultan-amethyst-set-2.jpg", "/products/aru-sultan-amethyst-set-3.jpg"],
    },
]


async def _add_new_v20(db: AsyncSession) -> None:
    if _NEW_V20_MARKER.exists():
        return
    for data in _NEW_V20:
        if (await db.execute(select(Product.id).where(Product.name == data["name"]))).first() is not None:
            continue
        product = Product(
            name=data["name"], price=data["price"], category=data["category"], collection="БАЗОВАЯ",
            material=data["material"], description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
        await db.flush()  # сохраняем порядок добавления
    await db.commit()
    try:
        _NEW_V20_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEW_V20_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_PREHNITE_PRICE_V21_MARKER = UPLOAD_ROOT / ".prehnite_price_v21_done"


async def _prehnite_price_v21(db: AsyncSession) -> None:
    """Цена владельца от 30.12.2026: комплект из пренита с подвеской-сердцем — 170 000 ₸."""
    if _PREHNITE_PRICE_V21_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Комплект из пренита с подвеской-сердцем"))
    ).scalars().first()
    if product is not None:
        product.price = 170000
    await db.commit()
    try:
        _PREHNITE_PRICE_V21_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _PREHNITE_PRICE_V21_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правки владельца от 30.12.2026 по карточкам разделов: четыре нити одного комплекта — одна карточка
# в «Колье», а из двух карточек с одинаковым фото остаётся одна. Купить каждое изделие отдельно
# по-прежнему можно на странице комплекта.
_OWNER_V22_MARKER = UPLOAD_ROOT / ".owner_v22_done"
_ONE_CARD_V22 = {
    "Комплект из гематита и малахита с цепью и кольцом": (
        {"Колье из малахита", "Колье из гематита, гранёное", "Колье из гематита, кубики", "Цепь"},
        {"label": "Комплект", "category": "КОЛЬЕ", "title": "Колье из малахита и гематита с цепью"},
    ),
    "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом": (
        {"Колье из фианита с нефритом"}, None,
    ),
    "Комплект из изумруда и аметиста": ({"Колье из аметиста"}, None),
    "Комплект из розового кварца и горного хрусталя": ({"Колье из горного хрусталя"}, None),
}


async def _owner_v22(db: AsyncSession) -> None:
    if _OWNER_V22_MARKER.exists():
        return
    for name, (hide, show) in _ONE_CARD_V22.items():
        product = (await db.execute(select(Product).where(Product.name == name))).scalars().first()
        if product is None:
            continue
        opts = []
        for o in product.options:
            if o["label"] in hide:
                o = {k: v for k, v in o.items() if k not in ("category", "title", "card")}
            elif show and o["label"] == show["label"]:
                o = dict(o, category=show["category"], title=show["title"])
            opts.append(o)
        product.options = opts
    await db.commit()
    try:
        _OWNER_V22_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V22_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 30.12.2026: главное фото браслета из горного хрусталя — где браслеты вместе, стопкой
_CRYSTAL_BRACELET_COVER_MARKER = UPLOAD_ROOT / ".crystal_bracelet_cover_v1_done"
_CRYSTAL_BRACELET_COVER = "/products/crystal-bracelet-4.jpg"


async def _crystal_bracelet_cover(db: AsyncSession) -> None:
    if _CRYSTAL_BRACELET_COVER_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Браслет из горного хрусталя"))
    ).scalars().first()
    if product is not None:
        product.images = [_CRYSTAL_BRACELET_COVER] + [u for u in product.images if u != _CRYSTAL_BRACELET_COVER]
    await db.commit()
    try:
        _CRYSTAL_BRACELET_COVER_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _CRYSTAL_BRACELET_COVER_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# У браслета из комплекта с розовым кварцем в названии не был указан камень,
# поэтому он не попадал ни к одному камню в каталоге
_CRYSTAL_SET_BRACELET_MARKER = UPLOAD_ROOT / ".crystal_set_bracelet_title_v1_done"


async def _crystal_set_bracelet_title(db: AsyncSession) -> None:
    if _CRYSTAL_SET_BRACELET_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Комплект из розового кварца и горного хрусталя"))
    ).scalars().first()
    if product is not None:
        product.options = [
            dict(o, title="Трёхрядный браслет из горного хрусталя") if o.get("title") == "Трёхрядный браслет" else o
            for o in product.options
        ]
    await db.commit()
    try:
        _CRYSTAL_SET_BRACELET_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _CRYSTAL_SET_BRACELET_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 30.12.2026: в зелёном многослойном комплекте кианит, а не фианит
_KYANITE_V23_MARKER = UPLOAD_ROOT / ".kyanite_v23_done"


async def _kyanite_v23(db: AsyncSession) -> None:
    if _KYANITE_V23_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(
            Product.name == "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом"
        ))
    ).scalars().first()
    if product is not None:
        product.options = [
            {k: v.replace("фианита", "кианита") if k in ("label", "title") and v else v for k, v in o.items()}
            for o in product.options
        ]
    await db.commit()
    try:
        _KYANITE_V23_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _KYANITE_V23_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Серьги с хрустальными сердцами: кадр без соседних нитей изумруда и аметиста
_CRYSTAL_HEARTS_PHOTO_V24_MARKER = UPLOAD_ROOT / ".crystal_hearts_photo_v24_done"


async def _crystal_hearts_photo_v24(db: AsyncSession) -> None:
    if _CRYSTAL_HEARTS_PHOTO_V24_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Комплект из изумруда и аметиста"))
    ).scalars().first()
    if product is not None:
        old, new = "/products/emerald-amethyst-set-earrings.jpg", "/products/emerald-amethyst-set-earrings-v2.jpg"
        product.options = [dict(o, image=new) if o.get("image") == old else o for o in product.options]
        product.images = [new if u == old else u for u in product.images]
    await db.commit()
    try:
        _CRYSTAL_HEARTS_PHOTO_V24_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _CRYSTAL_HEARTS_PHOTO_V24_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Два колье от владельца (30.12.2026, IMG_5215–5217 и IMG_5321–5325), цена обоих — 150 000 ₸
_NEW_V25_MARKER = UPLOAD_ROOT / ".new_products_v25_done"
_NEW_V25 = [
    {
        "name": "Двухрядное колье из разноцветных бусин",
        "price": 150000,
        "description": "Две нити гладких и гранёных бусин: прозрачные, медовые, персиковые и зелёные оттенки в одной тёплой гамме. Можно носить как самостоятельный акцент. По серьгам-кольцам с фото уточните при заказе.",
        "images": ["/products/two-strand-mix-necklace-1.jpg", "/products/two-strand-mix-necklace-2.jpg", "/products/two-strand-mix-necklace-3.jpg"],
    },
    {
        "name": "Колье с красным сердцем",
        "price": 150000,
        "description": "Крупный красный камень в форме сердца в сверкающей окантовке из мелких камней, на тонкой цепочке.",
        "images": ["/products/red-heart-necklace-1.jpg", "/products/red-heart-necklace-2.jpg", "/products/red-heart-necklace-3.jpg"],
    },
]


async def _add_new_v25(db: AsyncSession) -> None:
    if _NEW_V25_MARKER.exists():
        return
    for data in _NEW_V25:
        if (await db.execute(select(Product.id).where(Product.name == data["name"]))).first() is not None:
            continue
        product = Product(
            name=data["name"], price=data["price"], category="КОЛЬЕ", collection="БАЗОВАЯ",
            description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
        await db.flush()
    await db.commit()
    try:
        _NEW_V25_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEW_V25_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 30.12.2026 (вечер): зелёные нити в многослойном комплекте — фианит, а не кианит
_ZIRCONIA_V26_MARKER = UPLOAD_ROOT / ".zirconia_v26_done"
_GREEN_SET_OLD_NAME = "Многослойный комплект в оттенках зелёного с кианитом, изумрудами, пренитом и нефритом"
_GREEN_SET_NAME = "Многослойный комплект в оттенках зелёного с фианитами, изумрудами, пренитом и нефритом"


async def _zirconia_v26(db: AsyncSession) -> None:
    if _ZIRCONIA_V26_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name.in_([_GREEN_SET_OLD_NAME, _GREEN_SET_NAME])))
    ).scalars().first()
    if product is not None:
        product.name = _GREEN_SET_NAME
        product.material = (product.material or "").replace("Кианит", "Фианит").replace("кианит", "фианит") or None
        product.description = (product.description or "").replace("Кианит", "Фианит").replace("кианит", "фианит") or None
        product.options = [
            {k: v.replace("кианита", "фианита") if k in ("label", "title") and v else v for k, v in o.items()}
            for o in product.options
        ]
    await db.commit()
    try:
        _ZIRCONIA_V26_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _ZIRCONIA_V26_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 30.12.2026: колье-сердце за 350 000 снято с продажи, сотуар продаётся отдельно за 75 000.
# Цена комплекта — сумма изделий (65 000 + 75 000), как у остальных комплектов.
_AMETHYST_SET_V27_MARKER = UPLOAD_ROOT / ".amethyst_set_v27_done"


async def _amethyst_set_v27(db: AsyncSession) -> None:
    if _AMETHYST_SET_V27_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Комплект из аметиста: колье, сотуар и подвеска-сердце"))
    ).scalars().first()
    if product is not None:
        photo = "/products/amethyst-heart-set-{}.jpg".format
        product.name = "Комплект из аметиста: колье и сотуар"
        product.price = 140000
        product.description = (
            "Колье из мелкого гранёного аметиста насыщенного фиолетового оттенка и длинный сотуар-цепь с гранёными "
            "бусинами аметиста. Украшения можно носить вместе, создавая многослойный образ, или по отдельности."
        )
        product.image = photo(2)
        product.images = [photo(i) for i in (2, 3, 4, 7, 8)]
        product.options = [
            {"label": "Комплект", "price": 140000, "image": photo(2)},
            {"label": "Колье-классика", "price": 65000, "image": photo(7), "category": "КОЛЬЕ", "title": "Колье из аметиста — классика"},
            {"label": "Сотуар", "price": 75000, "image": photo(2), "card": photo(4), "category": "СОТУАРЫ", "title": "Сотуар с аметистом на цепочке"},
        ]
    await db.commit()
    try:
        _AMETHYST_SET_V27_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _AMETHYST_SET_V27_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правки владельца от 30.12.2026 (вечер): рубин-сердце 950 000, двухрядное колье 95 000, колье-сердца —
# отдельный раздел, бирюзовый комплект продаётся и по отдельности
_OWNER_V28_MARKER = UPLOAD_ROOT / ".owner_v28_done"


async def _owner_v28(db: AsyncSession) -> None:
    if _OWNER_V28_MARKER.exists():
        return
    by_name = {p.name: p for p in (await db.execute(select(Product))).scalars().all()}
    ruby = by_name.get("Колье с красным сердцем")
    if ruby is not None:
        ruby.name = "Колье с рубином-сердцем"
        ruby.price = 950000
        ruby.material = "Рубин"
        ruby.description = "Крупный рубин в форме сердца в сверкающей окантовке из мелких камней, на тонкой цепочке."
    for product in (ruby, by_name.get("Колье с гранатом-сердцем"), by_name.get("Колье с аметистом-сердцем")):
        if product is not None:
            product.category = "КОЛЬЕ-СЕРДЦА"
    two_strand = by_name.get("Двухрядное колье из разноцветных бусин")
    if two_strand is not None:
        two_strand.price = 95000
    turquoise = by_name.get("Комплект с бирюзой: колье и серьги")
    if turquoise is not None:
        turquoise.price = 480000
        turquoise.options = [
            {"label": "Комплект", "price": 480000, "image": "/products/turquoise-set-1.jpg"},
            {"label": "Колье с подвеской", "price": 280000, "image": "/products/turquoise-set-1.jpg",
             "category": "КОЛЬЕ", "title": "Трёхъярусное колье из бирюзы с кистью"},
            {"label": "Серьги", "price": 200000, "image": "/products/turquoise-set-2.jpg",
             "category": "СЕРЬГИ", "title": "Серьги-кисти из бирюзы"},
        ]
    await db.commit()
    try:
        _OWNER_V28_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V28_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 31.12.2026: серьги-сердца из комплекта с пренитом продаются отдельно за 45 000 ₸
_PREHNITE_EARRINGS_V29_MARKER = UPLOAD_ROOT / ".prehnite_earrings_v29_done"


async def _prehnite_earrings_v29(db: AsyncSession) -> None:
    if _PREHNITE_EARRINGS_V29_MARKER.exists():
        return
    product = (
        await db.execute(select(Product).where(Product.name == "Комплект из пренита с подвеской-сердцем"))
    ).scalars().first()
    if product is not None:
        parts = []
        for o in product.options:
            if o["label"] == "Комплект":
                continue
            if o["label"] == "Серьги":
                o = {k: v for k, v in o.items() if k != "set_only"}
                o["price"] = 45000
            parts.append(o)
        product.options = [{"label": "Комплект", "price": product.price, "image": product.image}, *parts]
    await db.commit()
    try:
        _PREHNITE_EARRINGS_V29_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _PREHNITE_EARRINGS_V29_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Новые изделия от владельца (31.12.2026, IMG_5436–5449), «Два колье» — шпинель, а не циркон,
# скидка 25 % на два колье (раздел «Аутлет» собирается по old_price)
_OWNER_V30_MARKER = UPLOAD_ROOT / ".owner_v30_done"
_NEW_V30 = [
    {
        "name": "Серьги-кольца с каплями бирюзы", "price": 55000, "category": "СЕРЬГИ", "material": "Бирюза",
        "description": "Лёгкие серьги-кольца с гладкими подвесками-каплями из бирюзы яркого голубого оттенка.",
        "images": ["/products/turquoise-drop-earrings-1.jpg", "/products/turquoise-drop-earrings-2.jpg"],
    },
    {
        "name": "Серьги-кольца с гранёной бирюзой", "price": 85000, "category": "СЕРЬГИ", "material": "Бирюза",
        "description": "Серьги-кольца с крупными гранёными подвесками из бирюзы. У каждой подвески свой рисунок камня.",
        "images": ["/products/turquoise-nugget-earrings-1.jpg", "/products/turquoise-nugget-earrings-2.jpg", "/products/turquoise-nugget-earrings-3.jpg"],
    },
    {
        "name": "Серьги-кисти из пренита", "price": 115000, "category": "СЕРЬГИ", "material": "Пренит",
        "description": "Длинные серьги с пышными кистями из пренита: оттенок плавно переходит от почти прозрачного к тёмному серо-зелёному. Шапочки усыпаны мелкими сверкающими камнями.",
        "images": ["/products/prehnite-tassel-earrings-1.jpg", "/products/prehnite-tassel-earrings-2.jpg"],
    },
    {
        "name": "Кольцо с кистью из бирюзы", "price": 150000, "category": "КОЛЬЦА", "material": "Бирюза",
        "description": "Гладкое кольцо с подвижной кистью из гранёной бирюзы под ажурным куполом. Хорошо сочетается с серьгами-кистями из голубой бирюзы. Наличие вашего размера уточните перед заказом.",
        "images": ["/products/turquoise-tassel-ring-1.jpg", "/products/turquoise-tassel-ring-2.jpg"],
    },
    {
        "name": "Серьги-кисти из голубой бирюзы", "price": 200000, "category": "СЕРЬГИ", "material": "Бирюза",
        "description": "Серьги с пышными кистями из гранёной голубой бирюзы под ажурными куполами. Бусины подвижны и красиво рассыпаются при движении.",
        "images": ["/products/sky-turquoise-tassel-earrings-1.jpg", "/products/sky-turquoise-tassel-earrings-2.jpg", "/products/sky-turquoise-tassel-earrings-3.jpg"],
    },
]
_SALE_V30 = {
    "Многорядное колье из лазурита, жемчуга и гематита": (125000, 93750),
    "Двухрядное колье из разноцветных бусин": (95000, 71250),
}


async def _owner_v30(db: AsyncSession) -> None:
    if _OWNER_V30_MARKER.exists():
        return
    by_name = {p.name: p for p in (await db.execute(select(Product))).scalars().all()}
    spinel = by_name.get("Два колье из цирконов")
    if spinel is not None:
        spinel.name = "Два колье из шпинели"
        spinel.material = "Шпинель"
        spinel.description = (spinel.description or "").replace("гранёных цирконов", "гранёной шпинели")
    for name, (old, new) in _SALE_V30.items():
        if name in by_name:
            by_name[name].old_price, by_name[name].price, by_name[name].discount_percent = old, new, 25
    for data in _NEW_V30:
        if data["name"] in by_name:
            continue
        product = Product(
            name=data["name"], price=data["price"], category=data["category"], collection="БАЗОВАЯ",
            material=data["material"], description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
        await db.flush()
    await db.commit()
    try:
        _OWNER_V30_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V30_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Вторая партия от владельца за 31.12.2026 (12:02–12:06). Там, где камень в сообщении не назван,
# название и материал нейтральные — в разделы камней такие изделия не попадают.
_OWNER_V31_MARKER = UPLOAD_ROOT / ".owner_v31_done"
_NEW_V31 = [
    {
        "name": "Серьги с голубыми каплями", "price": 65000, "category": "СЕРЬГИ", "material": "Голубые вставки, мелкие бусины",
        "description": "Лёгкие длинные серьги с ажурным переплетением и тремя подвижными подвесками-каплями яркого голубого оттенка.",
        "images": ["/products/chandelier-blue-drop-earrings-1.jpg", "/products/chandelier-blue-drop-earrings-2.jpg", "/products/chandelier-blue-drop-earrings-3.jpg"],
    },
    {
        "name": "Серьги-соты с белыми бусинами", "price": 75000, "category": "СЕРЬГИ", "material": "Белые бусины",
        "description": "Длинные вечерние серьги: ажурные ромбы из колечек и подвижные нити белых бусин разной длины.",
        "images": ["/products/honeycomb-earrings-1.jpg", "/products/honeycomb-earrings-2.jpg", "/products/honeycomb-earrings-3.jpg"],
    },
    {
        "name": "Серьги с голубым агатом и цепочками", "price": 55000, "category": "СЕРЬГИ", "material": "Агат",
        "description": "Длинные серьги с фактурными квадратами, двумя бусинами из голубого агата и подвижными цепочками.",
        "images": ["/products/agate-blue-chain-earrings-1.jpg", "/products/agate-blue-chain-earrings-2.jpg", "/products/agate-blue-chain-earrings-3.jpg"],
    },
    {
        "name": "Серьги с голубым и чёрным агатом", "price": 65000, "category": "СЕРЬГИ", "material": "Агат",
        "description": "Контрастные серьги: гладкий голубой камень в оправе и удлинённая гранёная капля чёрного цвета.",
        "images": ["/products/agate-blue-black-earrings-1.jpg", "/products/agate-blue-black-earrings-2.jpg"],
    },
    {
        "name": "Серьги-кольца с рубинами", "price": 50000, "category": "СЕРЬГИ", "material": "Рубин",
        "description": "Серьги-кольца с бахромой из тонких цепочек, на концах которых — мелкие рубины.",
        "images": ["/products/ruby-fringe-hoops-1.jpg", "/products/ruby-fringe-hoops-2.jpg"],
    },
    {
        "name": "Серьги-круги с бирюзой", "price": 65000, "category": "СЕРЬГИ", "material": "Бирюза",
        "description": "Крупные серьги-круги из плавно закрученных линий с бирюзой в центре. На камне виден тёмный рисунок прожилок.",
        "images": ["/products/turquoise-orbit-earrings-1.jpg", "/products/turquoise-orbit-earrings-2.jpg"],
    },
    {
        "name": "Серьги-кольца с двойной гранёной бирюзой", "price": 120000, "category": "СЕРЬГИ", "material": "Бирюза",
        "description": "Длинные серьги-кольца: по две крупные гранёные бусины бирюзы с рисунком прожилок на каждой.",
        "images": ["/products/turquoise-double-nugget-earrings-1.jpg", "/products/turquoise-double-nugget-earrings-2.jpg", "/products/turquoise-double-nugget-earrings-3.jpg"],
    },
    {
        "name": "Серьги-узлы с жемчугом, холодный тон", "price": 75000, "category": "СЕРЬГИ", "material": "Жемчуг",
        "description": "Объёмные серьги-узлы холодного светлого тона с подвижной жемчужиной. Есть такие же в тёплом тоне. Цена за одну пару.",
        "images": ["/products/pearl-knot-earrings-cool-1.jpg", "/products/pearl-knot-earrings-cool-2.jpg", "/products/pearl-knot-earrings-cool-3.jpg"],
    },
    {
        "name": "Серьги-узлы с жемчугом, тёплый тон", "price": 75000, "category": "СЕРЬГИ", "material": "Жемчуг",
        "description": "Объёмные серьги-узлы тёплого тона с подвижной жемчужиной. Есть такие же в холодном тоне. Цена за одну пару.",
        "images": ["/products/pearl-knot-earrings-warm-1.jpg", "/products/pearl-knot-earrings-warm-2.jpg", "/products/pearl-knot-earrings-warm-3.jpg"],
    },
    {
        "name": "Браслет из жемчуга", "price": 90000, "category": "БРАСЛЕТЫ", "material": "Жемчуг",
        "description": "Браслет из крупного жемчуга с мягким сиянием. Хорошо сочетается с длинным сотуаром и серьгами-узлами с жемчугом.",
        "images": ["/products/pearl-bracelet-1.jpg", "/products/pearl-bracelet-2.jpg"],
    },
    {
        "name": "Сотуар из жемчуга", "price": 180000, "category": "СОТУАРЫ", "material": "Жемчуг",
        "description": "Длинная нить жемчуга, на фото уложена в два ряда. Хорошо сочетается с браслетом и серьгами из жемчуга.",
        "images": ["/products/pearl-long-sautoir-1.jpg", "/products/pearl-long-sautoir-2.jpg", "/products/pearl-long-sautoir-3.jpg"],
    },
    {
        "name": "Браслет из изумрудных кубиков", "price": 150000, "category": "БРАСЛЕТЫ", "material": "Изумруд",
        "description": "Тонкий браслет из небольших кубиков изумруда: оттенки переходят от светлой мяты к глубокому зелёному.",
        "images": ["/products/emerald-cube-bracelet-1.jpg", "/products/emerald-cube-bracelet-2.jpg"],
    },
    {
        "name": "Серьги-веточки с изумрудом", "price": 120000, "category": "СЕРЬГИ", "material": "Изумруд",
        "description": "Длинные серьги с ажурными веточками и подвижными нитями из кубиков изумруда.",
        "images": ["/products/emerald-branch-earrings-1.jpg", "/products/emerald-branch-earrings-2.jpg"],
    },
    {
        "name": "Сотуар-веточка с изумрудом", "price": 160000, "category": "СОТУАРЫ", "material": "Изумруд, цепочка",
        "description": "Сотуар на тонкой цепочке с кубиками изумруда. Внизу — ажурная веточка и подвеска из изумруда.",
        "images": ["/products/emerald-branch-sautoir-1.jpg", "/products/emerald-branch-sautoir-2.jpg", "/products/emerald-branch-sautoir-3.jpg"],
    },
]


async def _owner_v31(db: AsyncSession) -> None:
    if _OWNER_V31_MARKER.exists():
        return
    by_name = {p.name: p for p in (await db.execute(select(Product))).scalars().all()}
    drops = by_name.get("Серьги-кольца с каплями бирюзы")
    if drops is not None:
        drops.name = "Серьги-кольца с голубыми каплями"
        drops.material = "Голубые вставки"
        drops.description = "Лёгкие серьги-кольца с гладкими подвесками-каплями яркого голубого оттенка."
    for data in _NEW_V31:
        if data["name"] in by_name:
            continue
        product = Product(
            name=data["name"], price=data["price"], category=data["category"], collection="БАЗОВАЯ",
            material=data["material"], description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
        await db.flush()
    await db.commit()
    try:
        _OWNER_V31_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V31_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Третья партия от владельца за 31.12.2026 (12:38–12:39)
_OWNER_V32_MARKER = UPLOAD_ROOT / ".owner_v32_done"
_NEW_V32 = [
    {
        "name": "Серьги-венки с цветами", "price": 45000, "category": "СЕРЬГИ", "material": None,
        "description": "Лёгкие ажурные серьги в виде венков: тонкие переплетённые веточки с мелкими цветами.",
        "images": ["/products/flower-wreath-earrings-1.jpg", "/products/flower-wreath-earrings-2.jpg", "/products/flower-wreath-earrings-3.jpg"],
    },
    {
        "name": "Двухрядное колье из розовых цирконов", "price": 65000, "category": "КОЛЬЕ", "material": "Циркон",
        "description": "Тонкое колье из мелких гранёных цирконов нежного розового оттенка, уложенных в два ряда. Серьги-венки с фото продаются отдельно.",
        "images": ["/products/pink-zircon-necklace-1.jpg", "/products/pink-zircon-necklace-2.jpg"],
    },
    {
        "name": "Колье с нефритом и цирконами", "price": 65000, "category": "КОЛЬЕ", "material": "Нефрит, циркон",
        "description": "Тонкая нить оливковых цирконов с крупными гранёными бусинами нефрита в центре.",
        "images": ["/products/nephrite-zircon-necklace-1.jpg", "/products/nephrite-zircon-necklace-2.jpg", "/products/nephrite-zircon-necklace-3.jpg"],
    },
    {
        "name": "Колье-галстук с аметистом", "price": 85000, "category": "КОЛЬЕ", "material": "Аметист, цепочка",
        "description": "Колье-галстук на фактурной цепочке с гранёными аметистами и светлыми бусинами. Длинный подвижный конец завершает светлая капля.",
        "images": ["/products/amethyst-lariat-necklace-1.jpg", "/products/amethyst-lariat-necklace-2.jpg", "/products/amethyst-lariat-necklace-3.jpg", "/products/amethyst-lariat-necklace-4.jpg"],
    },
    {
        "name": "Колье с агатовой подвеской и цирконами", "price": 110000, "category": "КОЛЬЕ", "material": "Агат, циркон",
        "description": "Нить тёмных гранёных цирконов со сверкающей подвеской: голубой камень и удлинённая чёрная капля. Цена за колье, по серьгам с фото уточните при заказе.",
        "images": ["/products/agate-zircon-pendant-necklace-1.jpg", "/products/agate-zircon-pendant-necklace-2.jpg", "/products/agate-zircon-pendant-necklace-3.jpg"],
    },
]


async def _owner_v32(db: AsyncSession) -> None:
    if _OWNER_V32_MARKER.exists():
        return
    existing = set((await db.execute(select(Product.name))).scalars().all())
    for data in _NEW_V32:
        if data["name"] in existing:
            continue
        product = Product(
            name=data["name"], price=data["price"], category=data["category"], collection="БАЗОВАЯ",
            material=data["material"], description=data["description"], image=data["images"][0], in_stock=True,
        )
        product.images = data["images"]
        db.add(product)
        await db.flush()
    await db.commit()
    try:
        _OWNER_V32_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V32_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Серьги от владельца за 31.12.2026 (12:44, «рубин 50»)
_OWNER_V33_MARKER = UPLOAD_ROOT / ".owner_v33_done"


async def _owner_v33(db: AsyncSession) -> None:
    if _OWNER_V33_MARKER.exists():
        return
    name = "Серьги-кольца с рубиновой каплей"
    if (await db.execute(select(Product.id).where(Product.name == name))).first() is None:
        images = [f"/products/ruby-drop-hoops-{i}.jpg" for i in (1, 2, 3)]
        product = Product(
            name=name, price=50000, category="СЕРЬГИ", collection="БАЗОВАЯ", material="Рубин",
            description="Гладкие серьги-кольца с подвижной каплей рубина. Держатель подвески украшен мелкими сверкающими камнями.",
            image=images[0], in_stock=True,
        )
        product.images = images
        db.add(product)
    await db.commit()
    try:
        _OWNER_V33_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _OWNER_V33_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


# Правка владельца от 31.12.2026 (12:50): колье (85) и серьги (65) из бордового агата продаются
# и отдельно; к комплекту и чёрному сотуару добавлены фото на бюсте
_BORDEAUX_AGATE_V34_MARKER = UPLOAD_ROOT / ".bordeaux_agate_v34_done"


async def _bordeaux_agate_v34(db: AsyncSession) -> None:
    if _BORDEAUX_AGATE_V34_MARKER.exists():
        return
    by_name = {p.name: p for p in (await db.execute(select(Product))).scalars().all()}
    kit = by_name.get("Комплект из бордового агата: колье и серьги")
    if kit is not None:
        kit.options = [
            {"label": "Комплект", "price": kit.price, "image": kit.image},
            {"label": "Колье", "price": 85000, "image": "/products/bordeaux-agate-set-4.jpg",
             "category": "КОЛЬЕ", "title": "Колье из бордового агата"},
            {"label": "Серьги", "price": 65000, "image": "/products/bordeaux-agate-earrings-1.jpg",
             "category": "СЕРЬГИ", "title": "Серьги с чёрными фианитами"},
        ]
        extra = ["/products/bordeaux-agate-set-4.jpg", "/products/bordeaux-agate-earrings-2.jpg"]
        kit.images = [*kit.images, *[i for i in extra if i not in kit.images]]
    sautoir = by_name.get("Сотуар из чёрного агата с кистью")
    if sautoir is not None:
        extra = ["/products/agate-tassel-sautoir-4.jpg", "/products/agate-tassel-sautoir-5.jpg"]
        sautoir.images = [*sautoir.images, *[i for i in extra if i not in sautoir.images]]
    await db.commit()
    try:
        _BORDEAUX_AGATE_V34_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _BORDEAUX_AGATE_V34_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


_URL_REPLACEMENTS = {
    "https://images.unsplash.com/photo-1515562141589-67f0d569b6e5?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&h=700&fit=crop",
    "https://images.unsplash.com/photo-1599459183200-59c3fd3c3c3e?w=600&h=700&fit=crop": "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600&h=700&fit=crop",
}


# 02.01: нефритовый комплект продаётся только целиком — 150 000, без выбора изделий;
# колье и серьги из него отдельными карточками больше не показываются.
_NEPHRITE_V35_MARKER = UPLOAD_ROOT / ".nephrite_set_v35_done"


async def _nephrite_set_v35(db: AsyncSession) -> None:
    if _NEPHRITE_V35_MARKER.exists():
        return
    for product in (await db.execute(select(Product).where(Product.name == "Классический комплект-трансформер с нефритом"))).scalars().all():
        product.price = 150000
        product.options = []
        product.old_price = None
        product.discount_percent = None
    await db.commit()
    try:
        _NEPHRITE_V35_MARKER.parent.mkdir(parents=True, exist_ok=True)
        _NEPHRITE_V35_MARKER.write_text("ok", encoding="utf-8")
    except OSError as exc:
        logger.warning(f"Не удалось сохранить отметку: {exc}")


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
                extra_details=p.get("extra_details"),
                description=p["description"],
                image=p["image"],
                in_stock=True,
            )
            product_obj.images = p.get("images") or [p["image"]]
            product_obj.options = p.get("options") or []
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
    await _cleanup_demo_products(db)
    await _add_new_products(db)
    await _update_product_details(db)
    await _remove_products(db)
    await _fix_photos_v2(db)
    await _apply_owner_details(db, _OWNER_DETAILS_V3, _OWNER_DETAILS_V3_MARKER)
    await _apply_owner_details(db, _OWNER_DETAILS_V4, _OWNER_DETAILS_V4_MARKER)
    await _apply_owner_details(db, _OWNER_DETAILS_V5, _OWNER_DETAILS_V5_MARKER)
    await _apply_owner_details(db, _OWNER_DETAILS_V6, _OWNER_DETAILS_V6_MARKER)
    await _update_option_photos(db, "Сет из гематита и малахита с цепью и кольцом", _LAYERED_PHOTOS_MARKER)
    for name, marker in _DUO_SET_PHOTOS_MARKERS.items():
        await _update_option_photos(db, name, marker)
    for name, marker in _OPTION_PHOTOS_V2_MARKERS.items():
        await _update_option_photos(db, name, marker)
    await _add_set_totals(db)
    await _apply_recrop_v2(db)
    await _apply_recrop_v3(db)
    for name, marker in _FULL_OPTION_PHOTOS_MARKERS.items():
        await _update_option_photos(db, name, marker)
    await _sync_sets_category(db)
    await _remove_metal_words(db)
    await _sync_sautoirs(db)
    await _hide_set_sautoirs(db)
    await _rename_shanyraq(db)
    await _fix_shanyraq_spelling(db)
    await _add_emerald_photos(db)
    await _apply_owner_details(db, _OWNER_DETAILS_V7, _OWNER_DETAILS_V7_MARKER)
    await _apply_owner_details(db, _OWNER_DETAILS_V8, _OWNER_DETAILS_V8_MARKER)
    await _apply_green_set_prices(db)
    await _merge_nephrite_set(db)
    await _add_lavender_photos(db)
    await _add_agate_photos(db)
    await _add_more_photos_v3(db)
    await _apply_owner_details(db, _OWNER_DETAILS_V9, _OWNER_DETAILS_V9_MARKER)
    await _merge_tanzanite_set(db)
    await _add_more_photos_v4(db)
    await _update_tanzanite_photos(db)
    await _add_more_photos_v5(db)
    await _apply_owner_v10(db)
    await _restore_botswana_set(db)
    await _apply_owner_v11(db)
    await _apply_owner_v12(db)
    await _merge_emerald_set(db)
    await _apply_owner_v14(db)
    await _apply_owner_v15(db)
    await _add_new_v16(db)
    await _add_new_v17(db)
    await _apply_owner_v18(db)
    await _agate_photos_v19(db)
    await _add_new_v20(db)
    await _prehnite_price_v21(db)
    await _owner_v22(db)
    await _crystal_bracelet_cover(db)
    await _crystal_set_bracelet_title(db)
    await _kyanite_v23(db)
    await _crystal_hearts_photo_v24(db)
    await _add_new_v25(db)
    await _zirconia_v26(db)
    await _amethyst_set_v27(db)
    await _owner_v28(db)
    await _prehnite_earrings_v29(db)
    await _owner_v30(db)
    await _owner_v31(db)
    await _owner_v32(db)
    await _owner_v33(db)
    await _bordeaux_agate_v34(db)
    await _nephrite_set_v35(db)
