import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { productSrcSet } from '../../utils/useStorefront';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import styles from './ProductGallery.module.css';

// Средний размер для экрана товара: у собственных фото есть копия -lg (1500 px)
const lgSrc = (src) =>
  typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-lg.jpg') : src;

// Галерея товара.
// Компьютер: одно крупное фото во весь экран и лента миниатюр слева — фото меняются
// плавной сменой, без прокрутки страницы; при наведении — лупа, по клику — полный экран.
// Телефон: лента со «щелчком» на каждом кадре и тонкими индикаторами.
// Нажатие открывает полноэкранный просмотр в полном разрешении.
// focusSrc — фото выбранного варианта («Серьги», «Подвеска»…): оно встаёт первым.
function ProductGallery({ images, name, outOfStock = false, contain = false, focusSrc = null }) {
  const imagesKey = (images || []).join('|');
  const gallery = useMemo(() => {
    const list = (images || []).filter(Boolean);
    const base = list.length > 0 ? list : [FALLBACK_JEWELRY_IMAGE];
    if (!focusSrc) return base;
    return [focusSrc, ...base.filter((src) => src !== focusSrc)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey, focusSrc]);
  const rootRef = useRef(null);
  const firstFocus = useRef(focusSrc);
  const [swapped, setSwapped] = useState(false);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null); // индекс фото в полноэкранном просмотре
  const trackRef = useRef(null);
  // Компьютер: выбранное фото и лупа под курсором
  const [current, setCurrent] = useState(0);
  const [lens, setLens] = useState(null); // {x, y} в процентах, null — лупа выключена
  const thumbsRef = useRef(null);
  const count = gallery.length;
  const go = useCallback((d) => setCurrent((c) => (c + d + count) % count), [count]);

  useEffect(() => {
    if (current >= count) setCurrent(0);
  }, [count, current]);

  // активная миниатюра всегда в поле видимости
  useEffect(() => {
    const el = thumbsRef.current?.children[current];
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [current]);

  const onStageKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'Enter') {
      setZoom(current);
    }
  };

  const onStageMove = (e) => {
    if (contain) return;
    // над стрелками лупа не нужна — их должно быть видно
    if (e.target.closest && e.target.closest('button')) {
      if (lens) setLens(null);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    setLens({
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    });
  };

  const onScroll = (e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  };

  const close = useCallback(() => setZoom(null), []);
  const step = useCallback(
    (d) => setZoom((z) => (z === null ? z : (z + d + gallery.length) % gallery.length)),
    [gallery.length]
  );

  // Выбрали другой вариант — показываем его фото: лента в начало, страница к фото, если оно ушло из вида
  useEffect(() => {
    if (focusSrc === firstFocus.current) return;
    firstFocus.current = focusSrc;
    setSwapped(true);
    setActive(0);
    setCurrent(0);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const track = trackRef.current;
    if (track && track.scrollLeft > 0) track.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
    const frame = track?.firstElementChild;
    // на компьютере лента скрыта (фото и так на виду) — прокручиваем только на телефоне
    if (frame && track.offsetParent !== null) {
      const r = frame.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.45) {
        window.scrollTo({ top: window.scrollY + r.top - 72, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
  }, [focusSrc]);

  useEffect(() => {
    if (zoom === null) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [zoom, close, step]);

  return (
    <div className={`${styles.gallery} ${contain ? styles.contain : ''}`} ref={rootRef}>
      {/* Компьютер: миниатюры + крупное фото */}
      <div className={styles.desk}>
        {count > 1 && (
          <div
            className={styles.thumbs}
            ref={thumbsRef}
            role="tablist"
            aria-label="Фото изделия"
            style={{ '--n': count }}
          >
            {gallery.map((src, i) => (
              <button
                key={`t-${src}-${i}`}
                type="button"
                role="tab"
                aria-selected={i === current}
                aria-label={`Фото ${i + 1}`}
                className={`${styles.thumb} ${i === current ? styles.thumbActive : ''}`}
                onClick={() => setCurrent(i)}
              >
                <img
                  src={typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-card.jpg') : src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                  onError={handleImageError()}
                />
              </button>
            ))}
          </div>
        )}

        <div
          className={`${styles.stage} ${lens ? styles.stageZoom : ''}`}
          tabIndex={0}
          role="group"
          aria-roledescription="галерея"
          aria-label={`${name}: фото ${current + 1} из ${count}`}
          onKeyDown={onStageKey}
          onMouseMove={onStageMove}
          onMouseLeave={() => setLens(null)}
          onClick={() => setZoom(current)}
        >
          {gallery.map((src, i) => (
            <img
              key={`s-${src}-${i}`}
              src={lgSrc(src)}
              srcSet={productSrcSet(src)}
              sizes="(max-width: 900px) 100vw, 50vw"
              alt={i === 0 ? name : `${name} — фото ${i + 1}`}
              data-hero-target={i === current ? '' : undefined}
              className={`${styles.stageImage} ${i === current ? styles.stageImageOn : ''} ${
                outOfStock ? styles.muted : ''
              }`}
              style={
                i === current && lens
                  ? { transformOrigin: `${lens.x}% ${lens.y}%` }
                  : undefined
              }
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              draggable="false"
              aria-hidden={i !== current}
              onError={handleImageError()}
            />
          ))}

          {count > 1 && (
            <>
              <button
                type="button"
                className={`${styles.stageArrow} ${styles.stagePrev}`}
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                aria-label="Предыдущее фото"
              >
                <ChevronLeft size={22} strokeWidth={1} />
              </button>
              <button
                type="button"
                className={`${styles.stageArrow} ${styles.stageNext}`}
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                aria-label="Следующее фото"
              >
                <ChevronRight size={22} strokeWidth={1} />
              </button>
              <span className={styles.stageCount} aria-hidden="true">
                {String(current + 1).padStart(2, '0')} <i>/</i> {String(count).padStart(2, '0')}
              </span>
            </>
          )}
        </div>
      </div>

      <div className={styles.track} ref={trackRef} onScroll={gallery.length > 1 ? onScroll : undefined}>
        {gallery.map((src, i) => (
          <button
            key={i === 0 ? `lead-${src}` : `${src}-${i}`}
            type="button"
            className={styles.frame}
            onClick={() => setZoom(i)}
            aria-label={`Открыть фото ${i + 1} крупно`}
          >
            <img
              src={lgSrc(src)}
              srcSet={productSrcSet(src)}
              sizes="(max-width: 900px) 100vw, 56vw"
              alt={i === 0 ? name : `${name} — фото ${i + 1}`}
              data-hero-target={i === 0 ? '' : undefined}
              className={`${styles.image} ${outOfStock ? styles.muted : ''} ${
                i === 0 && swapped ? styles.swapIn : ''
              }`}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              draggable="false"
              onError={handleImageError()}
            />
          </button>
        ))}
      </div>

      {gallery.length > 1 && (
        <div className={styles.dots} aria-hidden="true">
          {gallery.map((_, i) => (
            <span key={i} className={i === active ? styles.dotActive : styles.dot} />
          ))}
        </div>
      )}

      {outOfStock && <span className={styles.badge}>Нет в наличии</span>}

      {zoom !== null && (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={`${name} — просмотр`}>
          <button type="button" className={styles.lbClose} onClick={close} aria-label="Закрыть">
            <X size={22} strokeWidth={1.25} />
          </button>
          <div className={styles.lbStage} onClick={close}>
            <img
              key={zoom}
              src={gallery[zoom]}
              alt={name}
              className={styles.lbImage}
              onClick={(e) => e.stopPropagation()}
              onError={handleImageError()}
            />
          </div>
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                className={`${styles.lbArrow} ${styles.lbPrev}`}
                onClick={() => step(-1)}
                aria-label="Предыдущее фото"
              >
                <ChevronLeft size={26} strokeWidth={1} />
              </button>
              <button
                type="button"
                className={`${styles.lbArrow} ${styles.lbNext}`}
                onClick={() => step(1)}
                aria-label="Следующее фото"
              >
                <ChevronRight size={26} strokeWidth={1} />
              </button>
              <span className={styles.lbCount}>
                {zoom + 1} / {gallery.length}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default ProductGallery;
