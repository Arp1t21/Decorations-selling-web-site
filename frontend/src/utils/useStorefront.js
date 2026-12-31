import { useEffect, useState } from 'react';
import { fetchProducts } from '../services/api';

// Общий список товаров витрины для шапки и главной: один запрос на минуту,
// чтобы меню и главная не дёргали сервер при каждом переходе.
let cache = null;
let cacheAt = 0;
let inflight = null;
const TTL = 60_000;

function loadStorefront() {
  if (cache && Date.now() - cacheAt < TTL) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetchProducts({}, { fallbackOnError: true, storefront: true })
      .then((list) => {
        cache = Array.isArray(list) ? list : [];
        cacheAt = Date.now();
        return cache;
      })
      .catch(() => cache || [])
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function useStorefrontProducts() {
  const [products, setProducts] = useState(cache || []);
  const [loaded, setLoaded] = useState(Boolean(cache));

  useEffect(() => {
    let active = true;
    const load = () =>
      loadStorefront().then((list) => {
        if (!active) return;
        setProducts(list);
        setLoaded(true);
      });
    const reload = () => {
      cacheAt = 0;
      load();
    };
    load();
    window.addEventListener('aru-products-changed', reload);
    return () => {
      active = false;
      window.removeEventListener('aru-products-changed', reload);
    };
  }, []);

  return { products, loaded };
}

// Название раздела для показа: «КОЛЬЕ» → «Колье»
export const categoryTitle = (cat) => (cat ? cat.charAt(0) + cat.slice(1).toLowerCase() : '');

// Облегчённая копия фото для карточек (лежит рядом с оригиналом)
export const cardSrc = (src) =>
  typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-card.jpg') : src;

// Набор размеров для <img srcset>: 900, 1500 и 3000 px по ширине.
// Работает для собственных фото магазина (папка /products/); для остальных — undefined.
export const productSrcSet = (src) => {
  if (typeof src !== 'string' || !/^\/products\/[^/]+\.jpg$/.test(src)) return undefined;
  const base = src.replace(/\.jpg$/, '');
  return `${base}-card.jpg 900w, ${base}-lg.jpg 1500w, ${src} 3000w`;
};

// Изделия из комплектов: каждое (колье, серьги, подвеска…) показывается ещё и в своём разделе.
// Карточка ведёт на страницу комплекта с уже выбранным изделием (?option=…).
// Если раздел указан у самого «Комплекта», это одна общая карточка на несколько его изделий:
// цена — «от» самого недорогого из них (своих карточек у них нет).
const sharedPrice = (options) => {
  const prices = options.filter((o) => o.label !== 'Комплект' && !o.category && !o.set_only).map((o) => Number(o.price));
  return prices.length > 0 ? Math.min(...prices) : null;
};

export const setItemsOf = (products) =>
  (products || []).flatMap((p) =>
    (Array.isArray(p.options) ? p.options : [])
      .filter((o) => o.category && o.title)
      .map((o) => ({ o, from: o.label === 'Комплект' ? sharedPrice(p.options) : null }))
      .map(({ o, from }) => ({
        ...p,
        name: o.title,
        // изделие, которое продаётся только в комплекте, показывает цену всего комплекта
        price: o.set_only ? p.price : from ?? o.price,
        priceFrom: from !== null,
        setOnly: Boolean(o.set_only),
        old_price: null,
        discount_percent: null,
        category: o.category,
        image: o.card || o.image || p.image,
        // в карточке — своё фото изделия, при наведении — изделие целиком
        images: Array.from(new Set([o.card, o.image || p.image].filter(Boolean))),
        options: [],
        setOption: o.label,
        setName: p.name,
        listKey: `${p.id}::${o.label}`,
      }))
  );

// Товары для разделов каталога: свои изделия раздела + изделия из комплектов этого раздела
export const withSetItems = (products) => [...(products || []), ...setItemsOf(products)];

// «Аутлет»: всё, у чего есть старая цена выше новой. Раздел собирается сам — отдельной категории
// у товара нет, он остаётся и в своём обычном разделе.
export const onSale = (products) =>
  (products || []).filter((p) => p.old_price && p.old_price > p.price && p.category !== 'СЕРТИФИКАТЫ');

// «Новинки»: последние добавленные украшения (сертификаты не считаем)
export const NEW_ARRIVALS_COUNT = 25;
export const newArrivals = (products, count = NEW_ARRIVALS_COUNT) =>
  [...(products || [])]
    .filter((p) => p.category !== 'СЕРТИФИКАТЫ')
    .sort((a, b) => b.id - a.id)
    .slice(0, count);

// Камни для подбора «С этим носят»: украшения из того же камня, но другого вида
const STONES = [
  'гранат', 'изумруд', 'шпинел', 'бирюз', 'аметист', 'коралл', 'жемчуг', 'хрустал', 'кварц',
  'агат', 'нефрит', 'пренит', 'малахит', 'гематит', 'турквенит', 'рубин', 'сапфир', 'авантюрин',
  'сиренев', 'шаңырақ',
];
const stonesOf = (p) => {
  // у изделия из комплекта состав общий на весь комплект — смотрим только на его название
  const text = (p.setOption ? p.name || '' : `${p.name || ''} ${p.material || ''}`).toLowerCase();
  return STONES.filter((s) => text.includes(s));
};

const GROUPS = { КОЛЬЕ: 'neck', 'КОЛЬЕ-СЕРДЦА': 'neck', СОТУАРЫ: 'neck', ПОДВЕСКИ: 'neck' };
const groupOf = (cat) => GROUPS[cat] || cat;

export const wearWith = (product, products, limit = 4) => {
  if (!product || product.category === 'СЕРТИФИКАТЫ') return [];
  const mine = stonesOf(product);
  if (mine.length === 0) return [];
  return withSetItems(products)
    .filter((p) => p.id !== product.id && p.category !== 'СЕРТИФИКАТЫ' && p.in_stock !== false)
    // другой вид украшения: к колье — серьги и браслет, к серьгам — колье и т.д.
    .filter((p) => groupOf(p.category) !== groupOf(product.category))
    .map((p) => ({
      p,
      score: stonesOf(p).filter((s) => mine.includes(s)).length * 2 + (p.category === 'КОМПЛЕКТЫ' ? 0 : 1),
    }))
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score || b.p.id - a.p.id)
    .reduce((acc, x) => (acc.some((y) => y.name === x.p.name) ? acc : [...acc, x.p]), [])
    .slice(0, limit);
};
