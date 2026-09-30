import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Check, Heart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import styles from './ProductCard.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [added, setAdded] = useState(false);

  const fav = isFavorite(product.id);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const handleToggleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product);
  };

  return (
    <div className={styles.cardWrapper}>
      <Link to={`/product/${product.id}`} className={styles.card}>
        <div className={styles.imageContainer}>
          <img
            src={product.image}
            alt={product.name}
            className={styles.image}
            loading="lazy"
          />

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

          {/* Кнопка быстрой покупки в корзину */}
          <button 
            type="button" 
            onClick={handleQuickAdd} 
            className={`${styles.quickAddBtn} ${added ? styles.quickAddBtnAdded : ''}`}
            aria-label="В корзину"
          >
            {added ? (
              <>
                <Check size={14} /> Добавлено
              </>
            ) : (
              <>
                <ShoppingBag size={14} /> В корзину
              </>
            )}
          </button>
        </div>
        <h3 className={styles.name}>{product.name}</h3>
        <p className={styles.collection}>Коллекция: {product.collection}</p>
        <p className={styles.price}>{formatPrice(product.price)}</p>
      </Link>
    </div>
  );
}

export default ProductCard;
