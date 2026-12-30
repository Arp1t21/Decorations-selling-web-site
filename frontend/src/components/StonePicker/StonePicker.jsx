import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { stoneImage } from '../../utils/stones';
import styles from './StonePicker.module.css';

const Gem = ({ stone, eager }) => (
  <img src={stoneImage(stone)} alt="" width="400" height="400" loading={eager ? 'eager' : 'lazy'} decoding="async" />
);

const Face = ({ stone }) => (
  <>
    <span className={styles.gem}>
      <Gem stone={stone} />
    </span>
    <span className={styles.name}>{stone.title}</span>
  </>
);

// Выбор украшений по камню: одна строка, первой в ней стоит кнопка «Смотреть все» — раскрывает
// все камни. С onPick камень выбирается на месте (каталог), без него — ссылка в каталог (главная).
const StonePicker = ({ stones, loading, selected = [], onPick }) => {
  const listRef = useRef(null);
  const sectionRef = useRef(null);
  const justPicked = useRef(false);
  const [open, setOpen] = useState(false);
  const chosen = selected.length === 1 ? selected[0] : null;

  // Выбранный камень всегда виден в строке; саму страницу при этом не двигаем
  useEffect(() => {
    const list = listRef.current;
    const el = chosen && list?.querySelector('[aria-pressed="true"]');
    if (el) list.scrollLeft = el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2;
  }, [chosen, loading, open]);

  // Список после выбора стал короче — возвращаем взгляд к выбранному камню, украшения сразу под ним
  useLayoutEffect(() => {
    if (!justPicked.current) return;
    justPicked.current = false;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-header-h')) || 0;
    const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - header - 64; // место для заголовка над строкой
    window.scrollTo({ top: Math.max(0, top) });
  }, [chosen]);

  if (!loading && stones.length === 0) return null;

  const pick = (key) => {
    justPicked.current = open && key !== chosen;
    setOpen(false);
    onPick(key);
  };

  return (
    <div ref={sectionRef}>
      <ul
        ref={listRef}
        className={`${styles.list} ${open ? styles.open : styles.row} ${selected.length > 0 ? styles.hasChoice : ''}`}
        aria-label="Камни"
      >
        {stones.length > 4 && (
          <li className={styles.allCell}>
            <button type="button" className={styles.item} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
              <span className={styles.all} aria-hidden="true">
                {stones.slice(0, 4).map((st) => (
                  <Gem key={st.key} stone={st} eager />
                ))}
              </span>
              <span className={styles.name}>{open ? 'Свернуть' : 'Смотреть все'}</span>
            </button>
          </li>
        )}
        {loading
          ? Array.from({ length: 8 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <span className={styles.item}>
                  <span className={styles.gem} />
                  <span className={styles.name}>&nbsp;</span>
                </span>
              </li>
            ))
          : stones.map((st) => {
              const label = `${st.title}, изделий: ${st.count}`;
              return (
                <li key={st.key} className={selected.includes(st.key) ? styles.on : undefined}>
                  {onPick ? (
                    <button
                      type="button"
                      className={styles.item}
                      aria-pressed={selected.includes(st.key)}
                      aria-label={label}
                      onClick={() => pick(st.key)}
                    >
                      <Face stone={st} />
                    </button>
                  ) : (
                    <Link to={`/catalog?stone=${encodeURIComponent(st.key)}`} className={styles.item} aria-label={label}>
                      <Face stone={st} />
                    </Link>
                  )}
                </li>
              );
            })}
      </ul>
    </div>
  );
};

export default StonePicker;
