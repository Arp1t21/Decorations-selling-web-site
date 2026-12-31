// Скидка в формах админки. Поля связаны: цена сейчас, старая цена и процент.
// Процент всегда считается от старой цены (если её ещё нет — от текущей), а не наоборот:
// 95 000 ₸ и 25 % → «было 95 000, стало 71 250». Товар со старой ценой выше текущей
// сам попадает в раздел «Аутлет» (onSale в useStorefront.js) и сам уходит оттуда без скидки.
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const percent = (old, price) => Math.max(1, Math.min(99, Math.round(((old - price) / old) * 100)));

// Изменили одно поле — возвращаем все три (значения полей — строки)
export function changeDiscountField(prev, field, value) {
  const next = { price: prev.price, old_price: prev.old_price, discount_percent: prev.discount_percent, [field]: value };
  const price = num(next.price);
  const old = num(next.old_price);

  if (field === 'discount_percent') {
    const d = num(value);
    if (!d || d <= 0) {
      // скидку убрали — возвращаем прежнюю цену
      if (old) next.price = String(old);
      next.old_price = '';
    } else if (d < 100 && (old || price) > 0) {
      const base = old || price;
      next.old_price = String(base);
      next.price = String(Math.round(base * (1 - d / 100)));
    }
    return next;
  }

  if (next.old_price === '') {
    if (field === 'old_price') next.discount_percent = '';
  } else if (price > 0 && old > 0) {
    if (old > price) next.discount_percent = String(percent(old, price));
    else {
      next.discount_percent = '';
      if (field === 'price') next.old_price = '';
    }
  }
  return next;
}

// Итог для сохранения: { price, old_price, discount_percent } числами или null
export function resolveDiscount({ price, old_price, discount_percent }) {
  const p = Math.round(num(price));
  const old = num(old_price) ? Math.round(num(old_price)) : null;
  const d = num(discount_percent);
  if (old && old > p) return { price: p, old_price: old, discount_percent: percent(old, p) };
  if (!old && d > 0 && d < 100) {
    return { price: Math.round(p * (1 - d / 100)), old_price: p, discount_percent: Math.round(d) };
  }
  return { price: p, old_price: null, discount_percent: null };
}
