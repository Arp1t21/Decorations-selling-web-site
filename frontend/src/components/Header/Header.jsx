import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronRight,
  Sparkles,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { categories as allCategories } from '../../data/products';
import aruStoneLogo from '../../assets/AruStone.png';
import styles from './Header.module.css';

const DRAWER_CATEGORIES = allCategories.filter(
  (cat) => cat !== 'Все' && cat !== 'СКИДКИ'
);

function Header() {
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setAvatarBroken(false);
  }, [user?.avatar_url]);

  const cartCount = getCartCount();
  const favoritesCount = getFavoritesCount();
  const accountPath = isAuthenticated ? '/profile' : '/login';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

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
            <button
              type="button"
              className={styles.mobileMenuToggle}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Открыть главное меню"
            >
              <Menu size={22} />
            </button>

            <nav className={styles.leftGroup}>
              <Link to="/catalog" className={styles.navLink}>КАТАЛОГ</Link>
              <Link to="/catalog?category=СКИДКИ" className={styles.navLink}>
                СКИДКИ
              </Link>

              <Link to="/favorites" className={styles.actionBtnText} aria-label="Избранные товары">
                <Heart size={16} />
                <span>ИЗБРАННОЕ</span>
                {favoritesCount > 0 && (
                  <span className={styles.badge}>{favoritesCount}</span>
                )}
              </Link>
            </nav>

            <div className={styles.centerLogoWrapper}>
              <Link to="/" className={styles.logoLink} aria-label="ARU STONE Главная">
                <img src={aruStoneLogo} alt="ARU STONE" className={styles.logoImg} />
              </Link>
            </div>

            <div className={styles.rightGroup}>
              <Link to="/about" className={styles.navLink}>О НАС</Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className={`${styles.actionBtnText} ${styles.desktopOnly}`}
                  title="Студия управления магазином"
                >
                  <ShieldCheck size={16} />
                  <span>АДМИН</span>
                </Link>
              )}

              <Link
                to="/favorites"
                className={`${styles.actionBtnText} ${styles.mobileActionBtn}`}
                aria-label="Избранное"
              >
                <Heart size={18} />
                {favoritesCount > 0 && (
                  <span className={styles.badge}>{favoritesCount}</span>
                )}
              </Link>

              <Link to="/cart" className={styles.actionBtnText} aria-label="Корзина покупателя">
                <ShoppingBag size={18} />
                <span className={styles.actionLabel}>КОРЗИНА</span>
                {cartCount > 0 && (
                  <span className={styles.badge}>{cartCount}</span>
                )}
              </Link>

              <Link
                to={accountPath}
                className={styles.actionBtnText}
                aria-label={isAuthenticated ? 'Личный кабинет' : 'Вход в аккаунт'}
                title={isAuthenticated ? `Личный кабинет (${user?.username})` : 'Вход / Регистрация'}
              >
                {isAuthenticated && user?.avatar_url && !avatarBroken ? (
                  <img
                    src={user.avatar_url}
                    alt=""
                    className={styles.tinyHeaderAvatar}
                    onError={() => setAvatarBroken(true)}
                  />
                ) : (
                  <User size={18} />
                )}
                <span className={styles.actionLabel}>
                  {isAuthenticated ? (user?.username || 'ПРОФИЛЬ') : 'ВОЙТИ'}
                </span>
              </Link>
            </div>
          </div>

          <div className={styles.headerDivider}></div>
        </div>
      </header>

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
              <Link to="/catalog" className={styles.drawerMainLink}>
                <span>Все украшения</span>
                <ChevronRight size={18} />
              </Link>

              <Link
                to="/catalog?category=СКИДКИ"
                className={`${styles.drawerMainLink} ${styles.drawerDiscountLink}`}
              >
                <span className={styles.discountLabelWrap}>
                  <Sparkles size={16} />
                  Скидки и акции
                </span>
                <span className={styles.discountBadge}>SALE</span>
              </Link>

              <div className={styles.drawerSectionTitle}>Категории</div>
              <div className={styles.drawerCategoriesList}>
                {DRAWER_CATEGORIES.map((cat) => (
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

              <div className={styles.drawerSectionTitle}>Информация</div>
              <Link to="/about" className={styles.drawerSecondaryLink}>О бренде ARU STONE</Link>
              <Link to="/delivery" className={styles.drawerSecondaryLink}>Доставка и оплата</Link>
              <Link to="/terms" className={styles.drawerSecondaryLink}>Условия обслуживания</Link>
              <Link to="/privacy" className={styles.drawerSecondaryLink}>Политика конфиденциальности</Link>

              <div className={styles.drawerAccountBox}>
                <Link to={accountPath} className={styles.drawerAccountBtn}>
                  <User size={18} />
                  <span>
                    {isAuthenticated ? `Кабинет (${user?.username})` : 'Войти в личный кабинет'}
                  </span>
                </Link>
                {isAdmin && (
                  <Link to="/admin" className={styles.drawerAdminBtn}>
                    <ShieldCheck size={16} />
                    <span>Панель администратора</span>
                  </Link>
                )}
              </div>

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
