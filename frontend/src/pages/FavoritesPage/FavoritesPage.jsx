import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { fetchProducts } from '../../services/api';
import { Trash2, Check } from 'lucide-react';
import { Heart, ShoppingBag } from '../../components/Icons/Icons';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatProductPrice } from '../../utils/format';
import styles from './FavoritesPage.module.css';
import { productPath } from '../../utils/productUrl';

function pluralizeItems(count) {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'изделий';
  if (mod10 === 1) return 'изделие';
  if (mod10 >= 2 && mod10 <= 4) return 'изделия';
  return 'изделий';
}

const FavoritesPage = () => {
  const { favorites, removeFromFavorites, syncFavoritesWithProducts } = useFavorites();
  const { addToCart } = useCart();
  const [addedId, setAddedId] = useState(null);
  const addedTimerRef = useRef(null);

  useEffect(() => {
    fetchProducts()
      .then((list) => syncFavoritesWithProducts(list))
      .catch(() => {});
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, [syncFavoritesWithProducts]);

  const handleAddFavoriteToCart = (product) => {
    if (product.in_stock === false) return;
    if (addToCart(product, 1, Array.isArray(product.options) && product.options.length ? product.options[0] : null)) {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      setAddedId(product.id);
      addedTimerRef.current = setTimeout(() => {
        setAddedId((prev) => (prev === product.id ? null : prev));
      }, 1500);
    }
  };

  if (favorites.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyState}>
          <Heart size={56} className={styles.emptyIcon} />
          <h2 className={styles.emptyTitle}>В списке избранного пока ничего нет</h2>
          <p className={styles.emptySubtitle}>
            Сохраняйте понравившиеся украшения, чтобы вернуться к ним позже
          </p>
          <Link to="/catalog" className={styles.catalogBtn}>
            Перейти в каталог
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Избранные украшения</h1>
        <span className={styles.countBadge}>
          {favorites.length} {pluralizeItems(favorites.length)}
        </span>
      </div>

      <div className={styles.grid}>
        {favorites.map((product) => {
          const isOutOfStock = product.in_stock === false;
          const isJustAdded = addedId === product.id;

          return (
            <div key={product.id} className={styles.itemCard}>
              <Link to={productPath(product)} className={styles.imageLink}>
                <img
              loading="lazy"
              decoding="async"
                  src={product.image || FALLBACK_JEWELRY_IMAGE}
                  alt={product.name}
                  className={styles.image}
                  onError={handleImageError()}
                />
              </Link>

              <div className={styles.details}>
                <span className={styles.collection}>Коллекция {product.collection}</span>
                <Link to={productPath(product)} className={styles.nameLink}>
                  <h3 className={styles.name}>{product.name}</h3>
                </Link>
                <div className={styles.price}>{formatProductPrice(product)}</div>

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.cartBtn}
                    disabled={isOutOfStock}
                    onClick={() => handleAddFavoriteToCart(product)}
                  >
                    {isOutOfStock ? (
                      'Нет в наличии'
                    ) : isJustAdded ? (
                      <>
                        <Check size={15} /> Добавлено
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={15} /> В корзину
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => removeFromFavorites(product.id)}
                    title="Удалить из избранного"
                    aria-label="Удалить"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FavoritesPage;
