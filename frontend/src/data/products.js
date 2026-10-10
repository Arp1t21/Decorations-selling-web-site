export const categories = [
  'СЕРЬГИ',
  'КАФФЫ',
  'КОЛЬЦА',
  'КОЛЬЕ',
  'БРАСЛЕТЫ',
  'СЕРТИФИКАТЫ',
  'СКИДКИ',
  'НОВИНКИ'
];

export const collections = [
  'АР-ДЕКО',
  'БАРОККО',
  'БАЗОВАЯ',
  'ДИКАЯ ПРИРОДА'
];

export const products = [
  {
    id: 1,
    name: 'Позолоченное колье с шарами БАЗОВАЯ',
    price: 29900,
    old_price: 36000,
    discount_percent: 17,
    category: 'КОЛЬЕ',
    collection: 'БАЗОВАЯ',
    description: 'Изящное длинное колье с подвесными сферами из натурального латунного сплава с гальваническим золочением 24 карата. Ручная сборка.',
    material: 'Латунь, гальваническое золочение 24 карата',
    weight: '32 г',
    length: '55 см (+5 см удлинитель)',
    size: 'Универсальный',
    extra_details: 'Замок: фирменный карабин с позолотой ARU STONE',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 2,
    name: 'Позолоченные серьги с малахитом',
    price: 24500,
    old_price: 28900,
    discount_percent: 15,
    category: 'СЕРЬГИ',
    collection: 'БАЗОВАЯ',
    description: 'Серьги-трансформеры с цепочками и сферами из натурального узорчатого малахита глубокого зеленого цвета. Позолота 18 карат.',
    material: 'Натуральный узорчатый малахит, позолота 18 карат',
    weight: '12 г (пара)',
    length: '6.5 см',
    size: 'Стандартный',
    extra_details: 'Замок: английский, гипоаллергенный сплав',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 3,
    name: 'Позолоченные серьги-пальмы АР-ДЕКО с малахитом',
    price: 36800,
    category: 'СЕРЬГИ',
    collection: 'АР-ДЕКО',
    description: 'Коллекционные геометрические длинные серьги с инкрустацией натуральным малахитом в стиле эпохи ар-деко. Ручная огранка камней.',
    material: 'Природный малахит, ювелирный сплав с позолотой',
    weight: '16 г',
    length: '7 см',
    size: 'Стандартный',
    extra_details: 'Ручная огранка камней, коллекция АР-ДЕКО',
    image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop'
    ],
    in_stock: false,
    expected_date: '2026-10-18',
  },
  {
    id: 4,
    name: 'Браслет из лунного камня и серебра БАЗОВАЯ',
    price: 24500,
    category: 'БРАСЛЕТЫ',
    collection: 'БАЗОВАЯ',
    description: 'Лаконичный браслет ручной работы из переливающегося природного лунного камня с серебряными шармиками.',
    material: 'Природный переливающийся лунный камень, серебро 925 пробы',
    weight: '18 г',
    length: '17–20 см (регулируется)',
    size: '17–20 см',
    extra_details: 'Шармы ручной работы с защитным родированием',
    image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 5,
    name: 'Кафф с жемчугом и фианитами БАРОККО',
    price: 15800,
    old_price: 19800,
    discount_percent: 20,
    category: 'КАФФЫ',
    collection: 'БАРОККО',
    description: 'Изящный ушной кафф без прокола с натуральным барочным культивированным жемчугом и микро-инкрустацией.',
    material: 'Культивированный барочный жемчуг, микро-фианиты',
    weight: '4.2 г',
    length: '2.5 см',
    size: 'Универсальный (без прокола)',
    extra_details: 'Анатомическое крепление, не сдавливает мочку',
    image: 'https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 6,
    name: 'Широкое кольцо с дымчатым кварцем ДИКАЯ ПРИРОДА',
    price: 26000,
    category: 'КОЛЬЦА',
    collection: 'ДИКАЯ ПРИРОДА',
    description: 'Фактурное кольцо из ювелирного сплава с крупным натуральным кристаллом раухтопаза необработанной природной формы.',
    image: 'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 7,
    name: 'Колье-чокер из барочного жемчуга БАРОККО',
    price: 42000,
    category: 'КОЛЬЕ',
    collection: 'БАРОККО',
    description: 'Эксклюзивное колье из крупного барочного жемчуга неправильной формы с позолоченным замком-тоглом.',
    image: 'https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 8,
    name: 'Браслет манжета с черным ониксом АР-ДЕКО',
    price: 31500,
    category: 'БРАСЛЕТЫ',
    collection: 'АР-ДЕКО',
    description: 'Строгий графичный браслет с пластинами из полированного черного оникса и золотистыми контурами.',
    image: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop'
    ],
    in_stock: false,
    expected_date: '2026-10-25',
  },
  {
    id: 9,
    name: 'Кольцо с розовым мадагаскарским кварцем БАЗОВАЯ',
    price: 18500,
    category: 'КОЛЬЦА',
    collection: 'БАЗОВАЯ',
    description: 'Нежный кабошон прозрачно-розового кварца в минималистичной позолоченной оправе ручной полировки.',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1608042314453-ae338d80c427?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 10,
    name: 'Кафф с цепочкой и зеленым турмалином АР-ДЕКО',
    price: 22400,
    category: 'КАФФЫ',
    collection: 'АР-ДЕКО',
    description: 'Асимметричный кафф с ниспадающей тонкой цепочкой и каплей натурального турмалина.',
    image: 'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 11,
    name: 'Многорядный браслет из бирюзы ДИКАЯ ПРИРОДА',
    price: 29800,
    category: 'БРАСЛЕТЫ',
    collection: 'ДИКАЯ ПРИРОДА',
    description: 'Аутентичный браслет из натуральной аризонской бирюзы и чеканных латунных бусин ручной ковки.',
    image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 12,
    name: 'Кольцо-печатка с сердоликом АР-ДЕКО',
    price: 23500,
    category: 'КОЛЬЦА',
    collection: 'АР-ДЕКО',
    description: 'Винтажная печатка с теплым янтарно-оранжевым сердоликом ручной огранки и геометрической гравировкой.',
    image: 'https://images.unsplash.com/photo-1608042314453-ae338d80c427?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1608042314453-ae338d80c427?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 13,
    name: 'Подарочный сертификат на 25 000 ₸',
    price: 25000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    description: 'Электронный или дизайнерский подарочный сертификат в фирменном конверте с сургучной печатью Aru Stone.',
    image: 'https://images.unsplash.com/photo-1515562141589-67f0d569b6e5?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1515562141589-67f0d569b6e5?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 14,
    name: 'Серьги-капли с аметистом СКИДКИ',
    price: 17200,
    category: 'СКИДКИ',
    collection: 'БАРОККО',
    description: 'Специальная цена на серьги из фиолетового природного аметиста в стиле барокко.',
    image: 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  },
  {
    id: 15,
    name: 'Колье-галстук с тигровым глазом НОВИНКИ',
    price: 33000,
    category: 'НОВИНКИ',
    collection: 'ДИКАЯ ПРИРОДА',
    description: 'Новинка сезона — трансформируемое колье-галстук с переливающимися камнями тигрового глаза.',
    image: 'https://images.unsplash.com/photo-1599459183200-59c3fd3c3c3e?w=600&h=700&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1599459183200-59c3fd3c3c3e?w=600&h=700&fit=crop',
      'https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&h=700&fit=crop'
    ],
    in_stock: true,
  }
];

export default products;
