// Камни для поиска и фильтра каталога. У каждого — основа слова, чтобы находились все формы
// («бирюза», «с бирюзой», «бирюзовый»). Буква «ё» приравнивается к «е».
export const STONES = [
  { key: 'жемчуг', title: 'Жемчуг', stems: ['жемчуг'] },
  { key: 'гранат', title: 'Гранат', stems: ['гранат'] },
  { key: 'бирюза', title: 'Бирюза', stems: ['бирюз'] },
  { key: 'шпинель', title: 'Чёрная шпинель', stems: ['шпинел'] },
  { key: 'коралл', title: 'Коралл', stems: ['коралл'] },
  { key: 'танзанит', title: 'Танзанит', stems: ['танзанит'] },
  { key: 'малахит', title: 'Малахит', stems: ['малахит'] },
  { key: 'агат', title: 'Агат', stems: ['агат'] },
  { key: 'аметист', title: 'Аметист', stems: ['аметист'] },
  { key: 'нефрит', title: 'Нефрит', stems: ['нефрит'] },
  { key: 'пренит', title: 'Пренит', stems: ['пренит'] },
  { key: 'фианит', title: 'Фианит', stems: ['фианит'] },
  { key: 'турквенит', title: 'Турквенит', stems: ['турквенит'] },
  { key: 'кварц', title: 'Розовый кварц', stems: ['кварц'] },
  { key: 'хрусталь', title: 'Горный хрусталь', stems: ['хрустал'] },
  { key: 'изумруд', title: 'Изумруд', stems: ['изумруд'] },
  { key: 'халцедон', title: 'Халцедон', stems: ['халцедон'] },
  { key: 'авантюрин', title: 'Авантюрин', stems: ['авантюрин'] },
  { key: 'лазурит', title: 'Лазурит', stems: ['лазурит'] },
  { key: 'гематит', title: 'Гематит', stems: ['гематит'] },
  { key: 'цитрин', title: 'Цитрин', stems: ['цитрин'] },
  { key: 'циркон', title: 'Циркон', stems: ['циркон'] },
  { key: 'сапфир', title: 'Сапфир', stems: ['сапфир'] },
  { key: 'турмалин', title: 'Турмалин', stems: ['турмалин'] },
  { key: 'рубин', title: 'Рубин', stems: ['рубин'] },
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
