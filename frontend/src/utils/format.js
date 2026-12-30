export function formatPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num)) return '0 ₸';
  return `${Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function formatExpectedDate(dateStr) {
  if (!dateStr) return 'скоро';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-');
    return `${day}.${month}.${year}`;
  }
  return dateStr;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export const ORDER_STATUS_META = {
  pending: { label: 'Ожидает подтверждения', tone: 'pending' },
  paid: { label: 'Оплачен', tone: 'paid' },
  shipped: { label: 'Отправлен', tone: 'shipped' },
  cancelled: { label: 'Отменён', tone: 'cancelled' },
};

export function getOrderStatusLabel(status) {
  return ORDER_STATUS_META[status]?.label || status || '—';
}

// Цена для карточек каталога: у комплекта — цена комплекта, у других товаров с вариантами — «от» самой низкой
export function formatProductPrice(product) {
  if (product?.priceFrom) return `от ${formatPrice(product.price)}`;
  const options = (Array.isArray(product?.options) ? product.options : []).filter((o) => !o.set_only);
  // У комплекта показываем цену за весь комплект
  const set = options.find((o) => o.label === 'Комплект');
  if (set) return formatPrice(set.price);
  if (options.length > 1) {
    const min = Math.min(...options.map((o) => Number(o.price)).filter(Number.isFinite));
    if (Number.isFinite(min)) return `от ${formatPrice(min)}`;
  }
  return formatPrice(product?.price);
}

// Описание изделия → абзацы: каждая строка и каждое предложение с новой строки,
// пункты списка («• …») — отдельными строками со своим знаком.
export const descriptionParagraphs = (text) =>
  String(text || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      if (/^[•·\-–—]\s*/.test(line)) return [{ bullet: true, text: line.replace(/^[•·\-–—]\s*/, '') }];
      return line
        .split(/(?<=[.!?…])\s+(?=[«"A-ZА-ЯЁ])/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => ({ bullet: false, text: t }));
    });

// Изделие «в единственном экземпляре» — купить можно только одно (владелец пишет это в описании)
export const isOneOfAKind = (product) => /единственн\S*\s+экземпляр/i.test(String(product?.description || ''));
export const maxQuantity = (product) => (isOneOfAKind(product) ? 1 : 100);

// «1 изделие», «3 изделия», «12 изделий»
export const pluralGoods = (n) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} изделие`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} изделия`;
  return `${n} изделий`;
};
