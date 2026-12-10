import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronRight,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { categories as allCategories } from '../../data/products';
import aruStoneLogo from '../../assets/AruStone.png';
import styles from './Header.module.css';

const DRAWER_CATEGORIES = allCategories.filter((cat) => cat !== 'Все');

function Header() {
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const headerRef = useRef(null);
  const isHome = location.pathname === '/';
  // На главной шапка прозрачная, пока под ней первый экран с фото
  const [overHero, setOverHero] = useState(isHome);

  // Высота шапки в CSS-переменной: под неё прилипает панель каталога,
  // а первый экран главной заходит под прозрачную шапку
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const set = () =>
      document.documentElement.style.setProperty('--site-header-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!isHome) {
      setOverHero(false);
      return undefined;
    }
    const onScroll = () => {
      const headerH = headerRef.current?.offsetHeight || 0;
      setOverHero(window.scrollY < window.innerHeight - headerH - 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHome]);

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
      <header
        ref={headerRef}
        className={`${styles.header} ${overHero && !mobileMenuOpen ? styles.headerOverlay : ''}`}
      >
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

              <Link to="/favorites" className={styles.actionBtnText} aria-label="Избранные товары">
                <Heart size={16} />
                <span>ИЗБРАННОЕ</span>
                {favoritesCount > 0 && (
                  <span className={styles.badge}>{favoritesCount}</span>
                )}
              </Link>
            </nav>

            <div className={styles.centerLogoWrapper}>
              <Link to="/" className={styles.logoLink} aria-label="Aru Stone Главная">
                <img src={aruStoneLogo} alt="Aru Stone" className={styles.logoImg} />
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
                <img src={aruStoneLogo} alt="Aru Stone" className={styles.drawerLogoImg} />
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
              <Link to="/about" className={styles.drawerSecondaryLink}>О бренде Aru Stone</Link>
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
                <a href="tel:+77759999152" className={styles.drawerContactItem}>
                  <Phone size={15} />
                  <span>+7 (775) 999-91-52</span>
                </a>
                <a href="https://www.instagram.com/aru_stone/" target="_blank" rel="noopener noreferrer" className={styles.drawerContactItem}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                  </svg>
                  <span>@aru_stone</span>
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
