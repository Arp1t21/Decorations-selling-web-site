import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, Send } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import styles from './Header.module.css';

function Header() {
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const cartCount = getCartCount();
  const favoritesCount = getFavoritesCount();

  return (
    <header className={styles.header}>
      <div className={styles.headerContainer}>
        <div className={styles.singleRow}>
          {/* Левая сторона навигации: Каталог, Скидки и Избранное */}
          <nav className={styles.leftGroup}>
            <Link to="/catalog" className={styles.navLink}>КАТАЛОГ</Link>
            <Link to="/catalog?category=СКИДКИ" className={styles.navLink}>СКИДКИ</Link>
            
            {/* Кнопка «ИЗБРАННОЕ» на левой стороне */}
            <Link to="/favorites" className={styles.actionBtnText} aria-label="Избранные товары">
              <Heart size={16} />
              <span>ИЗБРАННОЕ</span>
              {favoritesCount > 0 && (
                <span className={styles.badge}>{favoritesCount}</span>
              )}
            </Link>
          </nav>

          {/* Строго по центру: ARU STONE */}
          <div className={styles.centerLogoWrapper}>
            <Link to="/" className={styles.logo}>
              ARU STONE
            </Link>
          </div>

          {/* Правая сторона навигации: Телефон, Telegram, «О НАС» и «КОРЗИНА» */}
          <div className={styles.rightGroup}>
            <a href="tel:+77001234567" className={styles.phone}>
              +7 (700) 123-45-67
            </a>

            <a 
              href="https://t.me" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={styles.tgLink}
              aria-label="Telegram"
              title="Написать в Telegram"
            >
              <Send size={13} />
            </a>

            {/* «О НАС» на правой стороне */}
            <Link to="/about" className={styles.navLink}>О НАС</Link>

            {/* Кнопка «КОРЗИНА» на правой стороне */}
            <Link to="/cart" className={styles.actionBtnText} aria-label="Корзина покупателя">
              <ShoppingBag size={16} />
              <span>КОРЗИНА</span>
              {cartCount > 0 && (
                <span className={styles.badge}>{cartCount}</span>
              )}
            </Link>
          </div>
        </div>

        {/* Разделительная полоса */}
        <div className={styles.headerDivider}></div>
      </div>
    </header>
  );
}

export default Header;
