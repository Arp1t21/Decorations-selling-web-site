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
    loadStorefront().then((list) => {
      if (!active) return;
      setProducts(list);
      setLoaded(true);
    });
    return () => {
      active = false;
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
export const setItemsOf = (products) =>
  (products || []).flatMap((p) =>
    (Array.isArray(p.options) ? p.options : [])
      .filter((o) => o.category && o.title)
      .map((o) => ({
        ...p,
        name: o.title,
        price: o.price,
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
