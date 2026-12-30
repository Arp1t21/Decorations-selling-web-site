import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { stoneImage } from '../../utils/stones';
import styles from './StonePicker.module.css';

const Face = ({ stone }) => (
  <>
    <span className={styles.photo}>
      <img src={stoneImage(stone)} alt="" width="400" height="400" loading="lazy" decoding="async" />
    </span>
    <span className={styles.name}>{stone.title}</span>
    <span className={styles.count} aria-label={`изделий: ${stone.count}`}>{stone.count}</span>
  </>
);

// Выбор украшений по камню.
// strip — выбор в каталоге: пока ничего не выбрано, видны все камни; после выбора список
// сворачивается в одну строку, «Все камни» снова раскрывает его целиком;
// wall — все камни ссылками на главной.
const StonePicker = ({ stones, loading, selected = [], onPick, layout = 'strip' }) => {
  const listRef = useRef(null);
  const sectionRef = useRef(null);
  const justPicked = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const open = selected.length === 0 || expanded;
  const wall = layout === 'wall';
  const chosen = selected.length === 1 ? selected[0] : null;

  // Пришли по ссылке с уже выбранным камнем — показываем его в строке, саму страницу не двигаем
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
    const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - header - 12;
    window.scrollTo({ top: Math.max(0, top) });
  }, [chosen]);

  if (!loading && stones.length === 0) return null;

  const items = loading
    ? Array.from({ length: 25 }, (_, i) => (
        <li key={i} aria-hidden="true">
          <span className={styles.item}>
            <span className={styles.photo} />
            <span className={styles.name}>&nbsp;</span>
          </span>
        </li>
      ))
    : stones.map((st) => (
        <li key={st.key} className={selected.includes(st.key) ? styles.on : undefined}>
          {wall ? (
            <Link to={`/catalog?stone=${encodeURIComponent(st.key)}`} className={styles.item}>
              <Face stone={st} />
            </Link>
          ) : (
            <button
              type="button"
              className={styles.item}
              aria-pressed={selected.includes(st.key)}
              onClick={() => {
                // Список сворачивается, чтобы под ним сразу были видны украшения
                setExpanded(false);
                justPicked.current = st.key !== chosen;
                onPick(st.key);
              }}
            >
              <Face stone={st} />
            </button>
          )}
        </li>
      ));

  if (wall) return <ul className={`${styles.list} ${styles.wall}`}>{items}</ul>;

  return (
    <section ref={sectionRef} className={styles.strip} aria-labelledby="stone-picker-title">
      <div className={styles.head}>
        <h2 id="stone-picker-title" className={styles.title}>Выберите камень</h2>
        <div className={styles.actions}>
          {selected.length > 0 && (
            <button type="button" className={styles.action} onClick={() => onPick(null)}>
              Сбросить
            </button>
          )}
          {selected.length > 0 && (
            <button
              type="button"
              className={styles.action}
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? 'Свернуть' : 'Все камни'}
            </button>
          )}
        </div>
      </div>
      <ul ref={listRef} className={`${styles.list} ${open ? styles.open : styles.row}`}>
        {items}
      </ul>
    </section>
  );
};

export default StonePicker;
