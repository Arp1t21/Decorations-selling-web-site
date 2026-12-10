import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Heart, User, X, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { categories as allCategories } from '../../data/products';
import { useStorefrontProducts, categoryTitle, cardSrc } from '../../utils/useStorefront';
import aruStoneLogo from '../../assets/aru-stone-logo.svg';
import styles from './Header.module.css';

const PHONE = '+7 (775) 999-91-52';
const PHONE_HREF = 'tel:+77759999152';
const INSTAGRAM = 'https://www.instagram.com/aru_stone/';

function Header() {
  const { getCartCount, openCart } = useCart();
  const { getFavoritesCount } = useFavorites();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { products } = useStorefrontProducts();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false); // мобильное меню
  const [megaOpen, setMegaOpen] = useState(false); // выпадающее меню «Украшения» на компьютере
  const [scrolled, setScrolled] = useState(false);
  // На главной крупный логотип стоит на первом экране — в шапке он появляется после прокрутки
  const isHome = location.pathname === '/';
  const [pastHero, setPastHero] = useState(!isHome);
  const headerRef = useRef(null);
  const closeTimer = useRef(null);

  // Высота шапки в CSS-переменной: под неё прилипает панель каталога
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
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setPastHero(!isHome || window.scrollY > window.innerHeight * 0.32);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  useEffect(() => {
    setMenuOpen(false);
    setMegaOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const cartCount = getCartCount();
  const favoritesCount = getFavoritesCount();
  const accountPath = isAuthenticated ? '/profile' : '/login';

  // В меню показываем только разделы, где есть украшения
  const jewelry = products.filter((p) => p.category !== 'СЕРТИФИКАТЫ');
  const present = new Set(products.map((p) => p.category));
  const menuCategories = allCategories.filter(
    (c) => c !== 'НОВИНКИ' && c !== 'СЕРТИФИКАТЫ' && present.has(c)
  );
  const featured = jewelry.slice(0, 2);

  const openMega = () => {
    clearTimeout(closeTimer.current);
    setMegaOpen(true);
  };
  const closeMegaSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(false), 140);
  };

  return (
    <>
      <div className={styles.announce}>
        <p>
          Бесплатная доставка по Астане от 50 000 ₸
          <span className={styles.announceExtra}> · По Казахстану — СДЭК и Рика</span>
        </p>
      </div>

      <header
        ref={headerRef}
        className={`${styles.header} ${scrolled ? styles.scrolled : ''} ${megaOpen ? styles.megaActive : ''}`}
        onMouseLeave={closeMegaSoon}
      >
        <div className={styles.bar}>
          <nav className={styles.left} aria-label="Основное меню">
            <button
              type="button"
              className={styles.burger}
              onClick={() => setMenuOpen(true)}
              aria-label="Открыть меню"
              aria-expanded={menuOpen}
            >
              <span />
              <span />
            </button>

            <div className={styles.desktopNav}>
              <Link
                to="/catalog"
                className={`${styles.navLink} ${megaOpen ? styles.navLinkActive : ''}`}
                onMouseEnter={openMega}
                onFocus={openMega}
                aria-expanded={megaOpen}
                aria-haspopup="true"
              >
                Украшения
              </Link>
              <Link
                to="/catalog?category=СЕРТИФИКАТЫ"
                className={styles.navLink}
                onMouseEnter={closeMegaSoon}
              >
                Сертификаты
              </Link>
              <Link to="/about" className={styles.navLink} onMouseEnter={closeMegaSoon}>
                О бренде
              </Link>
            </div>
          </nav>

          <Link
            to="/"
            className={`${styles.logo} ${pastHero || menuOpen ? '' : styles.logoHidden}`}
            aria-label="Aru Stone — на главную"
          >
            <img src={aruStoneLogo} alt="Aru Stone" width="1235" height="209" />
          </Link>

          <div className={styles.right}>
            {isAdmin && (
              <Link to="/admin" className={`${styles.iconLink} ${styles.desktopOnly}`} title="Панель администратора">
                <ShieldCheck size={19} strokeWidth={1.25} />
              </Link>
            )}
            <Link
              to="/favorites"
              className={`${styles.iconLink} ${styles.desktopOnly}`}
              aria-label={`Избранное${favoritesCount ? `: ${favoritesCount}` : ''}`}
            >
              <Heart size={19} strokeWidth={1.25} />
              {favoritesCount > 0 && <span className={styles.dot}>{favoritesCount}</span>}
            </Link>
            <Link
              to={accountPath}
              className={`${styles.iconLink} ${styles.desktopOnly}`}
              aria-label={isAuthenticated ? 'Личный кабинет' : 'Войти'}
              title={isAuthenticated ? `Личный кабинет (${user?.username})` : 'Вход и регистрация'}
            >
              <User size={19} strokeWidth={1.25} />
            </Link>
            <button
              type="button"
              className={styles.bag}
              onClick={openCart}
              aria-label={`Корзина${cartCount ? `: ${cartCount}` : ''}`}
            >
              <ShoppingBag size={19} strokeWidth={1.25} className={styles.bagIcon} />
              <span className={styles.bagLabel}>Корзина</span>
              <span className={styles.bagCount}>{cartCount > 0 ? cartCount : ''}</span>
            </button>
          </div>
        </div>

        {/* Выпадающее меню «Украшения» */}
        <div
          className={`${styles.mega} ${megaOpen ? styles.megaOpen : ''}`}
          onMouseEnter={openMega}
          onMouseLeave={closeMegaSoon}
          aria-hidden={!megaOpen}
        >
          <div className={styles.megaInner}>
            <div className={styles.megaCol}>
              <span className="eyebrow">Украшения</span>
              <ul className={styles.megaList}>
                <li>
                  <Link to="/catalog" tabIndex={megaOpen ? 0 : -1}>Вся коллекция</Link>
                </li>
                {menuCategories.map((cat) => (
                  <li key={cat}>
                    <Link to={`/catalog?category=${encodeURIComponent(cat)}`} tabIndex={megaOpen ? 0 : -1}>
                      {categoryTitle(cat)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/catalog?category=СЕРТИФИКАТЫ" tabIndex={megaOpen ? 0 : -1}>
                    Подарочные сертификаты
                  </Link>
                </li>
              </ul>
            </div>

            <div className={styles.megaCol}>
              <span className="eyebrow">Сервис</span>
              <ul className={styles.megaListSmall}>
                <li><Link to="/delivery" tabIndex={megaOpen ? 0 : -1}>Доставка и оплата</Link></li>
                <li><Link to="/about" tabIndex={megaOpen ? 0 : -1}>О бренде</Link></li>
                <li><a href={PHONE_HREF} tabIndex={megaOpen ? 0 : -1}>{PHONE}</a></li>
                <li><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" tabIndex={megaOpen ? 0 : -1}>Instagram</a></li>
              </ul>
            </div>

            <div className={styles.megaFeatured}>
              {featured.map((p) => (
                <Link key={p.id} to={`/product/${p.id}`} className={styles.megaCard} tabIndex={megaOpen ? 0 : -1}>
                  <span className={styles.megaImg}>
                    <img src={cardSrc((p.images && p.images[0]) || p.image)} alt="" loading="lazy" />
                  </span>
                  <span className={styles.megaName}>{p.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Мобильное меню на весь экран */}
      <div className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ''}`} aria-hidden={!menuOpen}>
        <div className={styles.drawerHead}>
          <img src={aruStoneLogo} alt="Aru Stone" className={styles.drawerLogo} />
          <button
            type="button"
            className={styles.drawerClose}
            onClick={() => setMenuOpen(false)}
            aria-label="Закрыть меню"
          >
            <X size={22} strokeWidth={1.25} />
          </button>
        </div>

        <nav className={styles.drawerNav} aria-label="Меню">
          <Link to="/catalog" className={styles.drawerBig} style={{ '--i': 0 }}>Вся коллекция</Link>
          {menuCategories.map((cat, i) => (
            <Link
              key={cat}
              to={`/catalog?category=${encodeURIComponent(cat)}`}
              className={styles.drawerBig}
              style={{ '--i': i + 1 }}
            >
              {categoryTitle(cat)}
            </Link>
          ))}
          <Link
            to="/catalog?category=СЕРТИФИКАТЫ"
            className={styles.drawerBig}
            style={{ '--i': menuCategories.length + 1 }}
          >
            Сертификаты
          </Link>

          <div className={styles.drawerSmall} style={{ '--i': menuCategories.length + 2 }}>
            <Link to="/favorites">
              Избранное{favoritesCount > 0 ? ` (${favoritesCount})` : ''}
            </Link>
            <Link to={accountPath}>{isAuthenticated ? 'Личный кабинет' : 'Войти'}</Link>
            {isAdmin && <Link to="/admin">Панель администратора</Link>}
            <Link to="/about">О бренде</Link>
            <Link to="/delivery">Доставка и оплата</Link>
          </div>
        </nav>

        <div className={styles.drawerFoot}>
          <a href={PHONE_HREF}>{PHONE}</a>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">@aru_stone</a>
        </div>
      </div>
    </>
  );
}

export default Header;
