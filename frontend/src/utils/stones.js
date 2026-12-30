// Камни для поиска и фильтра каталога. У каждого — основа слова, чтобы находились все формы
// («бирюза», «с бирюзой», «бирюзовый»). Буква «ё» приравнивается к «е».
export const STONES = [
  { key: 'жемчуг', image: 'pearl', title: 'Жемчуг', stems: ['жемчуг'] },
  { key: 'гранат', image: 'garnet', title: 'Гранат', stems: ['гранат'] },
  { key: 'бирюза', image: 'turquoise', title: 'Бирюза', stems: ['бирюз'] },
  { key: 'шпинель', image: 'spinel', title: 'Чёрная шпинель', stems: ['шпинел'] },
  { key: 'коралл', image: 'coral', title: 'Коралл', stems: ['коралл'] },
  { key: 'танзанит', image: 'tanzanite', title: 'Танзанит', stems: ['танзанит'] },
  { key: 'малахит', image: 'malachite', title: 'Малахит', stems: ['малахит'] },
  { key: 'агат', image: 'agate', title: 'Агат', stems: ['агат'] },
  { key: 'аметист', image: 'amethyst', title: 'Аметист', stems: ['аметист'] },
  { key: 'нефрит', image: 'nephrite', title: 'Нефрит', stems: ['нефрит'] },
  { key: 'пренит', image: 'prehnite', title: 'Пренит', stems: ['пренит'] },
  { key: 'фианит', image: 'zirconia', title: 'Фианит', stems: ['фианит'] },
  { key: 'турквенит', image: 'turquenite', title: 'Турквенит', stems: ['турквенит'] },
  { key: 'кварц', image: 'rose-quartz', title: 'Розовый кварц', stems: ['кварц'] },
  { key: 'хрусталь', image: 'crystal', title: 'Горный хрусталь', stems: ['хрустал'] },
  { key: 'изумруд', image: 'emerald', title: 'Изумруд', stems: ['изумруд'] },
  { key: 'халцедон', image: 'chalcedony', title: 'Халцедон', stems: ['халцедон'] },
  { key: 'авантюрин', image: 'aventurine', title: 'Авантюрин', stems: ['авантюрин'] },
  { key: 'лазурит', image: 'lapis', title: 'Лазурит', stems: ['лазурит'] },
  { key: 'гематит', image: 'hematite', title: 'Гематит', stems: ['гематит'] },
  { key: 'цитрин', image: 'citrine', title: 'Цитрин', stems: ['цитрин'] },
  { key: 'циркон', image: 'zircon', title: 'Циркон', stems: ['циркон'] },
  { key: 'сапфир', image: 'sapphire', title: 'Сапфир', stems: ['сапфир'] },
  { key: 'турмалин', image: 'tourmaline', title: 'Турмалин', stems: ['турмалин'] },
  { key: 'рубин', image: 'ruby', title: 'Рубин', stems: ['рубин'] },
  { key: 'аквамарин', image: 'aquamarine', title: 'Аквамарин', stems: ['аквамарин'] },
];

export const normalizeText = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');

// Текст, по которому определяем камни изделия. У изделия из комплекта состав общий на весь
// комплект, поэтому смотрим только на его собственное название.
const stoneText = (p) => normalizeText(p.setOption ? p.name : `${p.name || ''} ${p.material || ''}`);

export const hasStone = (p, key) => {
  const stone = STONES.find((s) => s.key === key);
  if (!stone) return false;
  const text = stoneText(p);
  return stone.stems.some((st) => text.includes(st));
};

// Изображение огранённого камня для кружка выбора (3D-рендер, свой для каждого камня)
export const stoneImage = (stone) => `/products/gems/${stone.image}.jpg`;

// Камни, которые есть среди изделий, и сколько изделий с каждым; сначала те, где выбор больше
export const stonesWithCounts = (products) =>
  STONES.map((st) => ({ ...st, count: products.filter((p) => hasStone(p, st.key)).length }))
    .filter((st) => st.count > 0)
    .sort((a, b) => b.count - a.count);

// Камень, который человек ввёл в поиск («бирюза», «черная шпинель», «хрусталь»…)
export const stoneFromQuery = (q) => {
  const t = normalizeText(q).trim();
  if (t.length < 3) return null;
  return (
    STONES.find(
      (s) => normalizeText(s.title) === t || s.key === t || s.stems.some((st) => t.startsWith(st) || st.startsWith(t))
    ) || null
  );
};
