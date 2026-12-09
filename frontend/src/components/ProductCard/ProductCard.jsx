import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Check, Heart, Pencil, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, formatExpectedDate } from '../../utils/format';
import styles from './ProductCard.module.css';

function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const addedTimerRef = useRef(null);

  useEffect(() => {
    setActiveImgIndex(0);
    setAdded(false);
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, [product.id]);

  const imagesList =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image];

  const safeImgIndex = activeImgIndex < imagesList.length ? activeImgIndex : 0;
  const currentImage = imagesList[safeImgIndex] || product.image;
  const hasMultipleImages = imagesList.length > 1;
  const isOutOfStock = product.in_stock === false;
  const hasDiscount = Boolean(
    (product.old_price && product.old_price > product.price) ||
      (product.discount_percent && product.discount_percent > 0)
  );
  const discountPercent = product.discount_percent
    ? product.discount_percent
    : product.old_price && product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : null;

  const fav = isFavorite(product.id);
  const productUrl = `/product/${product.id}`;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    if (addToCart(product, 1)) {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      setAdded(true);
      addedTimerRef.current = setTimeout(() => setAdded(false), 1600);
    }
  };

  const handleToggleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product);
  };

  const handleAdminEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/product/${product.id}?edit=true`);
  };

  const handlePrevImg = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImgIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const handleNextImg = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImgIndex((prev) => (prev + 1) % imagesList.length);
  };

  return (
    <article className={styles.cardWrapper}>
      <div className={styles.card}>
        <div className={styles.imageContainer}>
          <Link to={productUrl} className={styles.imageLink} aria-label={product.name}>
            <img
              src={currentImage || FALLBACK_JEWELRY_IMAGE}
              alt={product.name}
              className={`${styles.image} ${isOutOfStock ? styles.imageOutOfStock : ''}`}
              loading="lazy"
              onError={handleImageError()}
            />
          </Link>

          {hasDiscount && !isOutOfStock && (
            <div className={styles.discountBadge}>
              <span>-{discountPercent}%</span>
            </div>
          )}

          {isOutOfStock && (
            <div className={styles.outOfStockBadge}>
              <span className={styles.outOfStockTitle}>НЕТ В НАЛИЧИИ</span>
              {product.expected_date && (
                <span className={styles.outOfStockDate}>
                  Ожидается: {formatExpectedDate(product.expected_date)}
                </span>
              )}
            </div>
          )}

          {hasMultipleImages && (
            <div className={styles.sliderControls}>
              <button
                type="button"
                className={`${styles.arrowBtn} ${styles.prevArrow}`}
                onClick={handlePrevImg}
                aria-label="Предыдущее фото"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className={`${styles.arrowBtn} ${styles.nextArrow}`}
                onClick={handleNextImg}
                aria-label="Следующее фото"
              >
                <ChevronRight size={16} />
              </button>

              <div className={styles.dotsWrapper}>
                {imagesList.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`${styles.dot} ${idx === safeImgIndex ? styles.activeDot : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveImgIndex(idx);
                    }}
                    aria-label={`Фото ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`${styles.favoriteBtn} ${fav ? styles.favoriteActive : ''}`}
            title={fav ? 'Удалить из избранного' : 'Добавить в избранное'}
            aria-label="В избранное"
          >
            <Heart
              size={18}
              fill={fav ? '#e53935' : 'none'}
              color={fav ? '#e53935' : '#222'}
            />
          </button>
        </div>

        <Link to={productUrl} className={styles.nameLink}>
          <h3 className={styles.name}>{product.name}</h3>
        </Link>

        <div className={styles.bottomMeta}>
          <div className={styles.collectionAndPrice}>
            <p className={styles.collection}>Коллекция: {product.collection}</p>
            {product.material && (
              <span className={styles.specBadgeTag} title={product.material}>
                {product.material}
              </span>
            )}
            <div className={styles.priceContainer}>
              <span className={`${styles.price} ${hasDiscount ? styles.priceWithDiscount : ''}`}>
                {formatPrice(product.price)}
              </span>
              {hasDiscount && product.old_price && (
                <span className={styles.oldPrice}>{formatPrice(product.old_price)}</span>
              )}
            </div>

            {isOutOfStock && product.expected_date && (
              <div className={styles.expectedNoticeLine}>
                <Clock size={12} className={styles.clockIcon} />
                <span>
                  Появится: <strong>{formatExpectedDate(product.expected_date)}</strong>
                </span>
              </div>
            )}
          </div>

          <div className={styles.cardActionsColumn}>
            <div className={styles.actionBtnWrapper}>
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={isOutOfStock}
                className={`${styles.cartIconBtn} ${added ? styles.cartIconBtnAdded : ''} ${isOutOfStock ? styles.cartIconBtnDisabled : ''}`}
                aria-label="В корзину"
              >
                {added ? <Check size={15} /> : <ShoppingBag size={15} />}
                <span className={styles.btnTooltip}>
                  {added ? 'добавлено' : isOutOfStock ? 'нет в наличии' : 'в корзину'}
                </span>
              </button>
            </div>

            {isAdmin && (
              <div className={styles.actionBtnWrapper}>
                <button
                  type="button"
                  className={styles.editPenBtn}
                  onClick={handleAdminEdit}
                  aria-label="Изменить"
                >
                  <Pencil size={14} />
                  <span className={styles.btnTooltip}>изменить</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
