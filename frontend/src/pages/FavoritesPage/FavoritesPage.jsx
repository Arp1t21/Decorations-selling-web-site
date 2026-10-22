import { Link } from 'react-router-dom';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import styles from './FavoritesPage.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const FavoritesPage = () => {
  const { favorites, removeFromFavorites } = useFavorites();
  const { addToCart } = useCart();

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
          {favorites.length} {favorites.length === 1 ? 'изделие' : favorites.length < 5 ? 'изделия' : 'изделий'}
        </span>
      </div>

      <div className={styles.grid}>
        {favorites.map((product) => (
          <div key={product.id} className={styles.itemCard}>
            <Link to={`/product/${product.id}`} className={styles.imageLink}>
              <img 
                src={product.image || FALLBACK_JEWELRY_IMAGE} 
                alt={product.name} 
                className={styles.image} 
                onError={handleImageError()}
              />
            </Link>

            <div className={styles.details}>
              <span className={styles.collection}>Коллекция {product.collection}</span>
              <Link to={`/product/${product.id}`} className={styles.nameLink}>
                <h3 className={styles.name}>{product.name}</h3>
              </Link>
              <div className={styles.price}>{formatPrice(product.price)}</div>

              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.cartBtn}
                  onClick={() => addToCart(product)}
                >
                  <ShoppingBag size={15} /> В корзину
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
        ))}
      </div>
    </div>
  );
};

export default FavoritesPage;
