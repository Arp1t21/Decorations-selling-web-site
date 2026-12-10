export const categories = [
  'НОВИНКИ',
  'СЕРЬГИ',
  'КОЛЬЦА',
  'КОЛЬЕ',
  'БРАСЛЕТЫ',
  'СЕРТИФИКАТЫ'
];

// Разделы, убранные с витрины. Товары остаются в базе, но покупателям не показываются.
export const hiddenCategories = ['КАФФЫ'];

export const collections = [
  'АР-ДЕКО',
  'БАРОККО',
  'БАЗОВАЯ',
  'ДИКАЯ ПРИРОДА'
];

export const products = [
  {
    id: 1,
    name: 'Колье из граната',
    price: 50000,
    category: 'КОЛЬЕ',
    collection: 'БАЗОВАЯ',
    material: 'Натуральный гранат, позолоченные бусины',
    description: 'Колье из натурального граната с огранкой и позолоченными бусинами. Глубокий винный цвет камня красиво играет на свету. Ручная сборка.',
    image: '/products/garnet-necklace-1.jpg',
    images: [
      '/products/garnet-necklace-1.jpg',
      '/products/garnet-necklace-2.jpg',
    ],
    in_stock: true,
  },
  {
    id: 2,
    name: 'Колье из изумруда',
    price: 60000,
    category: 'КОЛЬЕ',
    collection: 'БАЗОВАЯ',
    material: 'Натуральный изумруд, позолоченные бусины',
    description: 'Колье из натурального изумруда: гранёные бусины-кубики насыщенного зелёного цвета с позолоченными бусинами в центре. Ручная сборка.',
    image: '/products/emerald-necklace-1.jpg',
    images: [
      '/products/emerald-necklace-1.jpg',
      '/products/emerald-necklace-2.jpg',
    ],
    in_stock: true,
  },
  {
    id: 13,
    name: 'Подарочный сертификат на 25 000 ₸',
    price: 25000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 25 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-25000.jpg',
    images: ['/certificates/certificate-25000.jpg'],
    in_stock: true,
  },
  {
    id: 101,
    name: 'Подарочный сертификат на 50 000 ₸',
    price: 50000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 50 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-50000.jpg',
    images: ['/certificates/certificate-50000.jpg'],
    in_stock: true,
  },
  {
    id: 102,
    name: 'Подарочный сертификат на 75 000 ₸',
    price: 75000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 75 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-75000.jpg',
    images: ['/certificates/certificate-75000.jpg'],
    in_stock: true,
  },
  {
    id: 103,
    name: 'Подарочный сертификат на 100 000 ₸',
    price: 100000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 100 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-100000.jpg',
    images: ['/certificates/certificate-100000.jpg'],
    in_stock: true,
  },
  {
    id: 104,
    name: 'Подарочный сертификат на 150 000 ₸',
    price: 150000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 150 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-150000.jpg',
    images: ['/certificates/certificate-150000.jpg'],
    in_stock: true,
  },
  {
    id: 105,
    name: 'Подарочный сертификат на 200 000 ₸',
    price: 200000,
    category: 'СЕРТИФИКАТЫ',
    collection: 'БАЗОВАЯ',
    material: 'Дизайнерский картон, фирменный конверт',
    description: 'Подарочный сертификат Aru Stone номиналом 200 000 ₸ в фирменном конверте. Можно обменять на любые украшения из коллекции.',
    image: '/certificates/certificate-200000.jpg',
    images: ['/certificates/certificate-200000.jpg'],
    in_stock: true,
  },
];

export default products;
