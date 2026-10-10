import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Heart, User, Menu, X, ChevronRight, Sparkles, Phone, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import aruStoneLogo from '../../assets/AruStone.png';
import styles from './Header.module.css';

const MOBILE_CATEGORIES = [
  'СЕРЬГИ',
  'КАФФЫ',
  'КОЛЬЦА',
  'КОЛЬЕ',
  'БРАСЛЕТЫ',
];

function Header() {
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = getCartCount();
  const favoritesCount = getFavoritesCount();

  // Закрывать меню при переходе по ссылке
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Блокировать скролл страницы при открытом меню
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerContainer}>
          <div className={styles.singleRow}>
            {/* Кнопка мобильного меню (видна только на телефонах и планшетах) */}
            <button
              type="button"
              className={styles.mobileMenuToggle}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Открыть главное меню"
            >
              <Menu size={22} />
            </button>

            {/* Левая сторона навигации (Desktop): Каталог, Скидки и Избранное */}
            <nav className={styles.leftGroup}>
              <Link to="/catalog" className={styles.navLink}>КАТАЛОГ</Link>
              <Link to="/catalog?category=СКИДКИ" className={styles.navLink}>
                СКИДКИ
              </Link>
              
              {/* Кнопка «ИЗБРАННОЕ» на десктопе */}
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

            {/* Правая сторона навигации */}
            <div className={styles.rightGroup}>
              {/* Ссылка «О НАС» (Desktop) */}
              <Link to="/about" className={styles.navLink}>О НАС</Link>

              {/* Избранное (мобильная иконка на мобильных экранах) */}
              <Link to="/favorites" className={`${styles.actionBtnText} ${styles.mobileActionBtn}`} aria-label="Избранное">
                <Heart size={18} />
                {favoritesCount > 0 && (
                  <span className={styles.badge}>{favoritesCount}</span>
                )}
              </Link>

              {/* Корзина */}
              <Link to="/cart" className={styles.actionBtnText} aria-label="Корзина покупателя">
                <ShoppingBag size={18} />
                <span className={styles.actionLabel}>КОРЗИНА</span>
                {cartCount > 0 && (
                  <span className={styles.badge}>{cartCount}</span>
                )}
              </Link>

              {/* Вход / Личный кабинет */}
              <Link 
                to="/login" 
                className={styles.actionBtnText} 
                aria-label={isAuthenticated ? "Личный кабинет" : "Вход в аккаунт"}
                title={isAuthenticated ? `Личный кабинет (${user?.username})` : "Вход / Регистрация"}
              >
                {isAuthenticated && user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" className={styles.tinyHeaderAvatar} />
                ) : (
                  <User size={18} />
                )}
                <span className={styles.actionLabel}>{isAuthenticated ? (user?.username || 'ПРОФИЛЬ') : 'ВОЙТИ'}</span>
              </Link>
            </div>
          </div>

          {/* Разделительная полоса */}
          <div className={styles.headerDivider}></div>
        </div>
      </header>

      {/* Выдвижная боковая шторка мобильного меню */}
      {mobileMenuOpen && (
        <div className={styles.drawerOverlay} onClick={() => setMobileMenuOpen(false)}>
          <div className={styles.drawerContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <div className={styles.drawerLogoWrapper}>
                <img src={aruStoneLogo} alt="ARU STONE" className={styles.drawerLogoImg} />
              </div>
              <button
                type="button"
                className={styles.drawerCloseBtn}
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Закрыть меню"
              >
                <X size={22} />
              </button>
            </div>

            <nav className={styles.drawerNav}>
              {/* Главный каталог */}
              <Link to="/catalog" className={styles.drawerMainLink}>
                <span>Все украшения</span>
                <ChevronRight size={18} />
              </Link>

              {/* Скидки */}
              <Link to="/catalog?category=СКИДКИ" className={`${styles.drawerMainLink} ${styles.drawerDiscountLink}`}>
                <span className={styles.discountLabelWrap}>
                  <Sparkles size={16} />
                  Скидки & Распродажа
                </span>
                <span className={styles.discountBadge}>SALE</span>
              </Link>

              {/* Категории украшений */}
              <div className={styles.drawerSectionTitle}>Категории</div>
              <div className={styles.drawerCategoriesList}>
                {MOBILE_CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    to={`/catalog?category=${encodeURIComponent(cat)}`}
                    className={styles.drawerCategoryLink}
                  >
                    <span>{cat}</span>
                    <ChevronRight size={15} />
                  </Link>
                ))}
              </div>

              {/* Информационные разделы */}
              <div className={styles.drawerSectionTitle}>Информация</div>
              <Link to="/about" className={styles.drawerSecondaryLink}>О бренде ARU STONE</Link>
              <Link to="/delivery" className={styles.drawerSecondaryLink}>Доставка и оплата</Link>
              <Link to="/terms" className={styles.drawerSecondaryLink}>Условия обслуживания</Link>
              <Link to="/privacy" className={styles.drawerSecondaryLink}>Политика конфиденциальности</Link>

              {/* Авторизация / Профиль в меню */}
              <div className={styles.drawerAccountBox}>
                <Link to="/login" className={styles.drawerAccountBtn}>
                  <User size={18} />
                  <span>{isAuthenticated ? `Кабинет (${user?.username})` : 'Войти в личный кабинет'}</span>
                </Link>
                {user?.is_admin && (
                  <Link to="/admin" className={styles.drawerAdminBtn}>
                    <ShieldCheck size={16} />
                    <span>Панель администратора</span>
                  </Link>
                )}
              </div>

              {/* Контакты магазина */}
              <div className={styles.drawerContacts}>
                <a href="tel:+77001234567" className={styles.drawerContactItem}>
                  <Phone size={15} />
                  <span>+7 (700) 123-45-67</span>
                </a>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

export default Header;
