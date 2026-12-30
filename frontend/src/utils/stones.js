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
  // accentOnly: в составе это обычно мелкая вставка (комплект из агата с фианитами — это агат),
  // поэтому состав не учитываем: см. hasStone
  { key: 'фианит', image: 'zirconia', title: 'Фианит', stems: ['фианит'], accentOnly: true },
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
  if (stone.accentOnly) {
    // Камень назван в самом изделии («Сотуар из фианита», «Серьги с чёрными фианитами»)
    // или в комплекте есть изделие, собранное из него
    const named = (s) => stone.stems.some((st) => normalizeText(s).includes(st));
    const madeOf = (s) => stone.stems.some((st) => normalizeText(s).includes(`из ${st}`));
    return named(p.name) || (Array.isArray(p.options) ? p.options : []).some((o) => o.category && madeOf(o.title));
  }
  const text = stoneText(p);
  return stone.stems.some((st) => text.includes(st));
};

// Изображение огранённого камня для кружка выбора (3D-рендер, свой для каждого камня)
export const stoneImage = (stone) => `/products/gem/${stone.image}.jpg`;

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
