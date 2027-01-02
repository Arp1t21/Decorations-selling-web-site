// Красивые адреса украшений: /jewelry/kolye-iz-granata вместо /product/1.
// Тот же перевод в латиницу есть на сервере (backend/slugs.py) — менять вместе.
const MAP = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '',
  ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', ә: 'a', ғ: 'g', қ: 'k', ң: 'n', ө: 'o', ұ: 'u', ү: 'u', һ: 'h', і: 'i',
};

export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/ье/g, 'ye')
    .split('')
    .map((ch) => (ch in MAP ? MAP[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 8)
    .join('-');

export const productPath = (product, option) => {
  if (!product) return '/catalog';
  // у изделия из комплекта slug — от самого комплекта, а выбранное изделие передаётся в ?option=
  const slug = product.slug || slugify(product.name) || String(product.id);
  const base = `/jewelry/${slug}`;
  return option ? `${base}?option=${encodeURIComponent(option)}` : base;
};

// Подходит ли изделие к адресу: по названию или по номеру (старые ссылки /product/12, «название-12»)
export const matchesKey = (product, key) => {
  if (!product || !key) return false;
  const k = String(key).toLowerCase();
  if (/^\d+$/.test(k)) return String(product.id) === k;
  const slug = product.slug || slugify(product.name);
  if (slug === k) return true;
  const m = k.match(/-(\d+)$/);
  return Boolean(m) && String(product.id) === m[1];
};
