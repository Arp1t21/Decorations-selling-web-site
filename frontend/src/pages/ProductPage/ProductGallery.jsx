import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { productSrcSet } from '../../utils/useStorefront';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import styles from './ProductGallery.module.css';

// Средний размер для экрана товара: у собственных фото есть копия -lg (1500 px)
const lgSrc = (src) =>
  typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-lg.jpg') : src;

// Галерея товара.
// Компьютер: все фото крупно друг под другом (как в каталогах ювелирных домов).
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
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const track = trackRef.current;
    if (track && track.scrollLeft > 0) track.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
    const frame = track?.firstElementChild;
    if (frame) {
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
