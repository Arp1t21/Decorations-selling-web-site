import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import aruStoneLogo from '../../assets/AruStone.png';
import styles from './Header.module.css';

function Header() {
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const { user, isAuthenticated } = useAuth();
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

          {/* Строго по центру: Логотип ARU STONE */}
          <div className={styles.centerLogoWrapper}>
            <Link to="/" className={styles.logoLink} aria-label="ARU STONE Главная">
              <img src={aruStoneLogo} alt="ARU STONE" className={styles.logoImg} />
            </Link>
          </div>

          {/* Правая сторона навигации: «О НАС», «КОРЗИНА» и «ВХОД / АККАУНТ» правее всех */}
          <div className={styles.rightGroup}>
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

            {/* Иконка входа / профиля — расположена правее всех */}
            <Link 
              to="/login" 
              className={styles.actionBtnText} 
              aria-label={isAuthenticated ? "Личный кабинет" : "Вход в аккаунт"}
              title={isAuthenticated ? `Личный кабинет (${user?.username})` : "Вход / Регистрация"}
            >
              {isAuthenticated && user?.avatar_url ? (
                <img src={user.avatar_url} alt="" className={styles.tinyHeaderAvatar} />
              ) : (
                <User size={17} />
              )}
              <span>{isAuthenticated ? (user?.username || 'ПРОФИЛЬ') : 'ВОЙТИ'}</span>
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
