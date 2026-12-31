// Камни для поиска и фильтра каталога. У каждого — основа слова, чтобы находились все формы
// («бирюза», «с бирюзой», «бирюзовый»). Буква «ё» приравнивается к «е».
export const STONES = [
  { key: 'жемчуг', image: 'pearl', title: 'Жемчуг', stems: ['жемчуг', 'жемчуж'] },
  { key: 'гранат', image: 'garnet', title: 'Гранат', stems: ['гранат'] },
  { key: 'бирюза', image: 'turquoise', title: 'Бирюза', stems: ['бирюз'] },
  { key: 'шпинель', image: 'spinel', title: 'Шпинель', stems: ['шпинел'] },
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

// Изделия, в которых главных камней два и больше (или главный — не тот, что назван первым).
// Составлено по фотографиям: сюда попадает только камень, которого в изделии действительно много.
const MAIN_STONES = {
  'Комплект из розового кварца и горного хрусталя': ['кварц', 'хрусталь'],
  'Комплект из изумруда и аметиста': ['изумруд', 'аметист'],
  'Многослойный комплект в оттенках зелёного с фианитами, изумрудами, пренитом и нефритом': ['фианит', 'пренит', 'нефрит'],
  // продаются только с комплектом из пренита и сняты вместе с ним
  'Серьги-сердца с чёрными фианитами': ['пренит'],
  'Подвеска-сердце с чёрными фианитами': ['пренит'],
  // чёрный гранёный камень с россыпью фианитов: ни к одному разделу камней не относим
  'Серьги с чёрными фианитами': [],
  'Сотуар с жемчугом и бирюзой': ['жемчуг', 'бирюза'],
  'Серьги-конго с халцедоном, авантюрином и бирюзой': ['халцедон', 'авантюрин'],
  'Серьги-пусеты с аметистом и сердцами из горного хрусталя': ['хрусталь', 'аметист'],
  'Колье с агатовой подвеской и цирконами': ['агат', 'циркон'],
  'Колье с нефритом и цирконами': ['нефрит', 'циркон'],
  'Браслет из гематита с лазуритом': ['гематит', 'лазурит'],
  'Колье из малахита и гематита с цепью': ['гематит'],
  // цепочка с тремя маленькими вставками, на фото — соседние нити фианита
  'Сотуар-цепь с изумрудом': [],
};

// Камень упомянут в названии изделия — так ищет строка поиска
export const mentionsStone = (p, key) => {
  const stone = STONES.find((s) => s.key === key);
  const text = normalizeText(p.name);
  return Boolean(stone) && stone.stems.some((st) => text.includes(st));
};

// Главные камни изделия — по ним оно попадает в разделы камней. Правило: главный камень назван
// в названии первым («Браслет из агата с лазуритом» — это агат), остальные — акценты.
export const mainStones = (p) => {
  if (MAIN_STONES[p.name]) return MAIN_STONES[p.name];
  const text = normalizeText(p.name);
  const first = STONES.map((s) => ({
    key: s.key,
    at: Math.min(...s.stems.map((st) => text.indexOf(st)).filter((i) => i >= 0)),
  }))
    .filter((s) => Number.isFinite(s.at))
    .sort((a, b) => a.at - b.at)[0];
  return first ? [first.key] : [];
};

export const hasStone = (p, key) => mainStones(p).includes(key);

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
