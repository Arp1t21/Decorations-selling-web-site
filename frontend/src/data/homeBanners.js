// Баннеры главной страницы.
//
// Сейчас здесь временные фото с Unsplash (бесплатная лицензия, можно использовать
// в магазине без указания автора). Чтобы поставить свои снимки:
//   1. положите файлы в frontend/public/home/ (например hero.jpg, hero-mobile.jpg);
//   2. замените ссылки ниже на '/home/hero.jpg' и т. п.
// `image` — для компьютера, `imageMobile` — вертикальный кадр для телефона.

const unsplash = (id, w, h) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&crop=faces&q=80&auto=format`;

export const heroBanner = {
  image: unsplash('1645002124132-5e49a5fa26a0', 2000, 1200),
  imageMobile: unsplash('1645002124132-5e49a5fa26a0', 900, 1600),
  alt: 'Девушка в серьгах Aru Stone',
  to: '/catalog',
  cta: 'Смотреть каталог',
};

export const featureBanner = {
  title: 'Новинки',
  to: '/catalog?category=НОВИНКИ',
  image: unsplash('1791926199168-a944761095dd', 2000, 1200),
  imageMobile: unsplash('1791926199168-a944761095dd', 900, 1600),
  alt: 'Жемчужные нити и кольца на руках',
};

export const categoryTiles = [
  {
    title: 'Серьги',
    to: '/catalog?category=СЕРЬГИ',
    image: unsplash('1694199756130-b32c87b98dff', 1100, 1400),
    alt: 'Серьга с жемчужиной',
  },
  {
    title: 'Кольца',
    to: '/catalog?category=КОЛЬЦА',
    image: unsplash('1759865771237-279ba67c2b6e', 1100, 1400),
    alt: 'Кольца на руках',
  },
  {
    title: 'Колье',
    to: '/catalog?category=КОЛЬЕ',
    image: unsplash('1791926199384-7b1b605a9eda', 1100, 1400),
    alt: 'Жемчужное колье',
  },
  {
    title: 'Браслеты',
    to: '/catalog?category=БРАСЛЕТЫ',
    image: unsplash('1616971275659-e080e8a341d7', 1100, 1400),
    alt: 'Браслеты на запястье',
  },
];

export const closingBanner = {
  title: 'Подарочные сертификаты',
  to: '/catalog?category=СЕРТИФИКАТЫ',
  image: unsplash('1645002124765-966921c28464', 2000, 1200),
  imageMobile: unsplash('1645002124765-966921c28464', 900, 1600),
  alt: 'Девушка в украшениях Aru Stone',
};
