// Красивые адреса украшений: /jewelry/kolye-iz-granata-1 вместо /product/1.
// Номер в конце адреса остаётся — по нему сайт находит изделие, даже если название поменяли.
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
  const slug = slugify(product.name);
  const base = `/jewelry/${slug ? `${slug}-` : ''}${product.id}`;
  return option ? `${base}?option=${encodeURIComponent(option)}` : base;
};

// Номер изделия из адреса: «kolye-iz-granata-12» → 12, «12» → 12
export const idFromSlug = (value) => {
  const m = String(value || '').match(/(\d+)$/);
  return m ? m[1] : null;
};
