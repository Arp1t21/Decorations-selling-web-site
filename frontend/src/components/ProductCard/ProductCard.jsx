import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Check, Heart, Pencil, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import styles from './ProductCard.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const formatExpectedDate = (dateStr) => {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-');
    const months = [
      'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
      'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];
    const monthName = months[parseInt(m, 10) - 1] || m;
    return `${parseInt(d, 10)} ${monthName} ${y} г.`;
  }
  return dateStr;
};

function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [activeImgIndex, setActiveImgIndex] = useState(0);

  // Список всех фотографий товара (до 10 штук)
  const imagesList = Array.isArray(product.images) && product.images.length > 0 
    ? product.images 
    : [product.image];

  const currentImage = imagesList[activeImgIndex] || product.image;
  const hasMultipleImages = imagesList.length > 1;
  const isOutOfStock = product.in_stock === false;
  const hasDiscount = Boolean((product.old_price && product.old_price > product.price) || (product.discount_percent && product.discount_percent > 0));
  const discountPercent = product.discount_percent 
    ? product.discount_percent 
    : (product.old_price && product.price ? Math.round(((product.old_price - product.price) / product.old_price) * 100) : null);

  const fav = isFavorite(product.id);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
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

  // Перелистывание фотографий на карточке до захода на страницу товара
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
    <div className={styles.cardWrapper}>
      <Link to={`/product/${product.id}`} className={styles.card}>
        <div className={styles.imageContainer}>
          <img
            src={currentImage || FALLBACK_JEWELRY_IMAGE}
            alt={product.name}
            className={`${styles.image} ${isOutOfStock ? styles.imageOutOfStock : ''}`}
            loading="lazy"
            onError={handleImageError()}
          />

          {/* Лейбл скидки */}
          {hasDiscount && !isOutOfStock && (
            <div className={styles.discountBadge}>
              <span>-{discountPercent}%</span>
            </div>
          )}

          {/* Лейбл, если товара нет в наличии с ожидаемой датой поступления */}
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

          {/* Стрелки перелистывания фотографий (до захода на товар) */}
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

              {/* Точки-индикаторы текущего фото */}
              <div className={styles.dotsWrapper}>
                {imagesList.map((_, idx) => (
                  <span
                    key={idx}
                    className={`${styles.dot} ${idx === activeImgIndex ? styles.activeDot : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveImgIndex(idx);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Кнопка добавления в избранное */}
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`${styles.favoriteBtn} ${fav ? styles.favoriteActive : ''}`}
            title={fav ? 'Удалить из избранного' : 'Добавить в избранное'}
            aria-label="В избранное"
          >
            <Heart size={18} fill={fav ? '#e53935' : 'none'} color={fav ? '#e53935' : '#222'} />
          </button>

        </div>

        <h3 className={styles.name}>{product.name}</h3>

        {/* Название коллекции, ценник и колонка действий справа (Корзина сверху, Изменить снизу) */}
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

            {/* Лейбл с датой появления в наличии под ценой */}
            {isOutOfStock && product.expected_date && (
              <div className={styles.expectedNoticeLine}>
                <Clock size={12} className={styles.clockIcon} />
                <span>Появится: <strong>{formatExpectedDate(product.expected_date)}</strong></span>
              </div>
            )}
          </div>

          {/* Правая колонка действий: Сверху кнопка «В корзину», снизу «Изменить» для админа */}
          <div className={styles.cardActionsColumn}>
            {/* Кнопка «В корзину» с подсказкой при наведении */}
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
                  {added ? 'добавлено' : (isOutOfStock ? 'нет в наличии' : 'в корзину')}
                </span>
              </button>
            </div>

            {/* Кнопка «Изменить» для администратора (расположена снизу кнопки корзины) */}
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
      </Link>
    </div>
  );
}

export default ProductCard;
