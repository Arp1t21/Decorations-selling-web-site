import { useEffect, useRef, useState } from 'react';
import { X } from '../../components/Icons/Icons';
import styles from './FilterDrawer.module.css';

const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const parse = (s) => {
  const n = Number(String(s).replace(/\D/g, ''));
  return Number.isFinite(n) && String(s).trim() !== '' ? n : null;
};

const pluralGoods = (n) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} товар`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} товара`;
  return `${n} товаров`;
};

// Боковая панель фильтра, как в референсе: цена с двумя ползунками, коллекции, наличие.
// Фильтры применяются сразу, кнопка внизу показывает, сколько товаров останется.
function FilterDrawer({
  open,
  onClose,
  resultCount,
  bounds,
  priceMin,
  priceMax,
  onPriceChange,
  stones = [],
  selectedStones = [],
  onStoneToggle,
  collections,
  selectedCollections,
  onCollectionToggle,
  inStockOnly,
  onInStockChange,
  onReset,
  canReset,
}) {
  const [lo, hi] = bounds;
  const curMin = priceMin ?? lo;
  const curMax = priceMax ?? hi;
  const [minText, setMinText] = useState(fmt(curMin));
  const [maxText, setMaxText] = useState(fmt(curMax));
  const closeRef = useRef(null);

  useEffect(() => setMinText(fmt(curMin)), [curMin]);
  useEffect(() => setMaxText(fmt(curMax)), [curMax]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const step = hi - lo > 200000 ? 5000 : 1000;
  const span = Math.max(hi - lo, 1);
  const leftPct = ((curMin - lo) / span) * 100;
  const rightPct = ((curMax - lo) / span) * 100;

  const commitMin = () => {
    const v = parse(minText);
    const next = v === null ? lo : Math.min(Math.max(v, lo), curMax);
    onPriceChange(next, curMax);
    setMinText(fmt(next));
  };

  const commitMax = () => {
    const v = parse(maxText);
    const next = v === null ? hi : Math.max(Math.min(v, hi), curMin);
    onPriceChange(curMin, next);
    setMaxText(fmt(next));
  };

  return (
    <div className={`${styles.root} ${open ? styles.open : ''}`} inert={!open}>
      <div className={styles.overlay} onClick={onClose} aria-hidden="true" />
      <aside className={styles.panel} role="dialog" aria-modal="true" aria-label="Фильтр">
        <div className={styles.top}>
          <h2 className={styles.heading}>Фильтр</h2>
          <button
            type="button"
            className={styles.reset}
            onClick={onReset}
            disabled={!canReset}
          >
            сбросить
          </button>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label="Закрыть фильтр"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className={styles.body}>
          {hi > lo && (
            <section className={styles.group}>
              <h3 className={styles.groupTitle}>Цена, ₸</h3>
              <div className={styles.range}>
                <div className={styles.rail} />
                <div
                  className={styles.fill}
                  style={{ left: `${leftPct}%`, right: `${100 - rightPct}%` }}
                />
                <input
                  type="range"
                  className={styles.thumb}
                  min={lo}
                  max={hi}
                  step={step}
                  value={curMin}
                  onChange={(e) => onPriceChange(Math.min(Number(e.target.value), curMax), curMax)}
                  aria-label="Минимальная цена"
                />
                <input
                  type="range"
                  className={styles.thumb}
                  min={lo}
                  max={hi}
                  step={step}
                  value={curMax}
                  onChange={(e) => onPriceChange(curMin, Math.max(Number(e.target.value), curMin))}
                  aria-label="Максимальная цена"
                />
              </div>
              <div className={styles.priceInputs}>
                <label className={styles.priceField}>
                  <span>От</span>
                  <input
                    inputMode="numeric"
                    value={minText}
                    onChange={(e) => setMinText(e.target.value)}
                    onBlur={commitMin}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                </label>
                <label className={styles.priceField}>
                  <span>До</span>
                  <input
                    inputMode="numeric"
                    value={maxText}
                    onChange={(e) => setMaxText(e.target.value)}
                    onBlur={commitMax}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                </label>
              </div>
            </section>
          )}

          {stones.length > 0 && (
            <section className={styles.group}>
              <h3 className={styles.groupTitle}>Камень</h3>
              <ul className={styles.checks}>
                {stones.map((st) => (
                  <li key={st.key}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={selectedStones.includes(st.key)}
                        onChange={() => onStoneToggle(st.key)}
                      />
                      <span className={styles.box} aria-hidden="true" />
                      <span>{st.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {collections.length > 0 && (
            <section className={styles.group}>
              <h3 className={styles.groupTitle}>Коллекция</h3>
              <ul className={styles.checks}>
                {collections.map((col) => (
                  <li key={col}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={selectedCollections.includes(col)}
                        onChange={() => onCollectionToggle(col)}
                      />
                      <span className={styles.box} aria-hidden="true" />
                      <span>{col.charAt(0) + col.slice(1).toLowerCase()}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={styles.group}>
            <h3 className={styles.groupTitle}>Наличие</h3>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => onInStockChange(e.target.checked)}
              />
              <span className={styles.box} aria-hidden="true" />
              <span>Только в наличии</span>
            </label>
          </section>
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.apply} onClick={onClose}>
            {resultCount > 0 ? `Показать ${pluralGoods(resultCount)}` : 'Нет подходящих товаров'}
          </button>
        </div>
      </aside>
    </div>
  );
}

export default FilterDrawer;
