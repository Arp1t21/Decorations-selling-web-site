import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Pencil } from 'lucide-react';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, formatProductPrice, formatExpectedDate } from '../../utils/format';
import { startHeroFlight } from '../../utils/heroFlight';
import styles from './CatalogCard.module.css';

// Для собственных фото товаров (папка /products/) рядом лежит облегчённая копия
// «-card.jpg»: в каталоге грузим её, а 4K-оригинал — только на странице товара
const cardSrc = (src) =>
  typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-card.jpg') : src;

// Карточка каталога в стиле галереи: крупное фото 3:4, название и цена.
// На компьютере при наведении проявляется второе фото, на телефоне фото листаются свайпом
// (нативная прокрутка со «щелчком», без собственных обработчиков жестов).
function CatalogCard({ product, variant }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);

  const images = (
    Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image]
  ).filter(Boolean);
  const gallery = images.length > 0 ? images.slice(0, 5) : [FALLBACK_JEWELRY_IMAGE];
  const multiple = gallery.length > 1;

  const isOutOfStock = product.in_stock === false;
  const hasDiscount = Boolean(product.old_price && product.old_price > product.price);
  const fav = isFavorite(product.id);
  const url = product.setOption
    ? `/product/${product.id}?option=${encodeURIComponent(product.setOption)}`
    : `/product/${product.id}`;

  const onTrackScroll = (e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== slide) setSlide(i);
  };

  const onFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product);
  };

  const onEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`${url}?edit=true`);
  };

  return (
    <article
      data-reveal-card=""
      className={`${styles.card} ${multiple ? styles.hasSecond : ''} ${
        variant === 'feature' ? styles.feature : ''
      } ${product.category === 'СЕРТИФИКАТЫ' ? styles.certificate : ''}`}
    >
      <Link
        to={url}
        className={`${styles.media} reveal-media`}
        aria-label={product.name}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          const imgs = e.currentTarget.querySelectorAll('img');
          startHeroFlight(imgs[Math.min(slide, imgs.length - 1)] || imgs[0]);
        }}
      >
        <div className={styles.track} onScroll={multiple ? onTrackScroll : undefined}>
          {gallery.map((src, i) => (
            <div className={styles.slide} key={`${src}-${i}`}>
              <img
                src={cardSrc(src)}
                alt={i === 0 ? product.name : ''}
                className={`${styles.image} ${isOutOfStock ? styles.imageMuted : ''}`}
                loading="lazy"
                decoding="async"
                draggable="false"
                onError={handleImageError()}
              />
            </div>
          ))}
        </div>

        {multiple && (
          <div className={styles.bars} aria-hidden="true">
            {gallery.map((_, i) => (
              <span key={i} className={i === slide ? styles.barActive : styles.bar} />
            ))}
          </div>
        )}

        {hasDiscount && !isOutOfStock && (
          <span className={styles.tag}>
            −{Math.round(((product.old_price - product.price) / product.old_price) * 100)}%
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={onFavorite}
        className={`${styles.iconBtn} ${styles.favBtn} ${fav ? styles.favOn : ''}`}
        aria-label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
        aria-pressed={fav}
      >
        <Heart size={19} strokeWidth={1.25} fill={fav ? 'currentColor' : 'none'} />
      </button>

      {isAdmin && (
        <button
          type="button"
          onClick={onEdit}
          className={`${styles.iconBtn} ${styles.editBtn}`}
          aria-label="Изменить товар"
        >
          <Pencil size={16} strokeWidth={1.25} />
        </button>
      )}

      <Link to={url} className={styles.info}>
        <h3 className={styles.name}>{product.name}</h3>
        {product.setName && (
          <p className={styles.fromSet}>{product.setOnly ? 'Только в комплекте' : 'Из комплекта'}</p>
        )}
        <div className={styles.priceRow}>
          <span className={`${styles.price} ${hasDiscount ? styles.priceSale : ''}`}>
            {formatProductPrice(product)}
          </span>
          {hasDiscount && <span className={styles.oldPrice}>{formatPrice(product.old_price)}</span>}
        </div>
        {isOutOfStock && (
          <p className={styles.stock}>
            Нет в наличии
            {product.expected_date ? ` · ожидается ${formatExpectedDate(product.expected_date)}` : ''}
          </p>
        )}
      </Link>
    </article>
  );
}

export default CatalogCard;
