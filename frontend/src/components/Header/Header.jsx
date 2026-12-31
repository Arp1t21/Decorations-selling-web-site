import { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ShoppingBag, Heart, User, ShieldCheck, Search } from '../Icons/Icons';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { categories as allCategories } from '../../data/products';
import { useStorefrontProducts, categoryTitle, cardSrc, withSetItems, newArrivals, onSale } from '../../utils/useStorefront';
import aruStoneLogo from '../../assets/aru-stone-logo.svg';
import styles from './Header.module.css';

const PHONE = '+7 (775) 999-91-52';
const PHONE_HREF = 'tel:+77759999152';
const INSTAGRAM = 'https://www.instagram.com/aru_stone/';

// Порядок видов в меню — два столбика: сначала то, что носят на шее, затем остальное
const KIND_ORDER = ['КОЛЬЕ', 'КОЛЬЕ-СЕРДЦА', 'СОТУАРЫ', 'ПОДВЕСКИ', 'СЕРЬГИ', 'БРАСЛЕТЫ', 'КОЛЬЦА'];
const kindRank = (c) => (KIND_ORDER.includes(c) ? KIND_ORDER.indexOf(c) : KIND_ORDER.length);
// Обложка плитки «Комплекты»: снята на том же фоне, что и соседние
const SETS_COVER = 'Комплект из граната — коллекция «Шаңырақ»';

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
  const drawerRef = useRef(null);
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

  // Мобильное меню раскрывается из-под шапки: запоминаем, где её нижний край сейчас
  const placeMenu = () => {
    const bottom = headerRef.current?.getBoundingClientRect().bottom ?? 64;
    // прямо на элементе: переменная на всей странице пересчитала бы стили каждого элемента
    if (drawerRef.current) drawerRef.current.style.top = `${Math.round(bottom)}px`;
  };
  const toggleMenu = () => {
    placeMenu();
    setMenuOpen((v) => !v);
  };
  // Палец только коснулся кнопки — меню уже отрисовывается за краем, и к началу движения
  // браузеру остаётся лишь сдвигать готовый слой. Не открыли или закрыли — слой убираем.
  const [menuWarm, setMenuWarm] = useState(false);
  const warmMenu = () => {
    placeMenu();
    setDrawerSeen(true);
    setMenuWarm(true);
  };
  useEffect(() => {
    if (menuOpen || !menuWarm) return undefined;
    const t = setTimeout(() => setMenuWarm(false), 1200);
    return () => clearTimeout(t);
  }, [menuOpen, menuWarm]);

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
    // Повернули телефон или растянули окно — шторка остаётся ровно под шапкой
    const onResize = () => (window.innerWidth > 1023 ? setMenuOpen(false) : placeMenu());
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const cartCount = getCartCount();
  const favoritesCount = getFavoritesCount();
  const accountPath = isAuthenticated ? '/profile' : '/login';

  // Разделы меню: «Коллекции» (новинки, комплекты), «Украшения» (по видам) и подарок.
  // Для каждого — число изделий и фото, которое показывается рядом при наведении.
  const menu = useMemo(() => {
    const all = withSetItems(products).filter((p) => p.category !== 'СЕРТИФИКАТЫ');
    const fresh = newArrivals(products);
    const sale = onSale(products);
    const best = (list) =>
      [...list].sort((a, b) => (b.images?.length || 0) - (a.images?.length || 0) || b.id - a.id)[0];
    const entry = (key, title, href, list, pick = best(list)) => ({
      key,
      title,
      href,
      count: list.length,
      image: pick ? cardSrc((pick.images && pick.images[0]) || pick.image) : null,
    });
    const kinds = allCategories
      .filter((c) => !['НОВИНКИ', 'КОМПЛЕКТЫ', 'СЕРТИФИКАТЫ'].includes(c))
      .sort((a, b) => kindRank(a) - kindRank(b))
      .map((c) => entry(c, categoryTitle(c), `/catalog?category=${encodeURIComponent(c)}`, all.filter((p) => p.category === c)))
      .filter((e) => e.count > 0);
    const sets = all.filter((p) => p.category === 'КОМПЛЕКТЫ' && !p.setOption);
    const certs = products.filter((p) => p.category === 'СЕРТИФИКАТЫ');
    const collections = [
      // для новинок — отдельное изделие, чтобы фото не повторяло плитку «Комплекты»
      fresh.length && entry('НОВИНКИ', 'Новинки', `/catalog?category=${encodeURIComponent('НОВИНКИ')}`, fresh, best(fresh.filter((p) => p.category !== 'КОМПЛЕКТЫ')) || best(fresh)),
      sets.length && entry('КОМПЛЕКТЫ', 'Комплекты', `/catalog?category=${encodeURIComponent('КОМПЛЕКТЫ')}`, sets, sets.find((p) => p.name === SETS_COVER) || best(sets)),
      sale.length && entry('АУТЛЕТ', 'Аутлет', `/catalog?category=${encodeURIComponent('АУТЛЕТ')}`, sale),
      entry('ВСЕ', 'Вся коллекция', '/catalog', products.filter((p) => p.category !== 'СЕРТИФИКАТЫ')),
    ].filter(Boolean);
    const gift = certs.length
      ? entry('СЕРТИФИКАТЫ', 'Подарочные сертификаты', `/catalog?category=${encodeURIComponent('СЕРТИФИКАТЫ')}`, certs, certs[0])
      : null;
    const list = gift ? [...kinds, { ...gift, title: 'Сертификаты' }] : kinds;
    const byKey = Object.fromEntries([...collections, ...kinds, ...(gift ? [gift] : [])].map((e) => [e.key, e]));
    return { collections, list, byKey };
  }, [products]);

  // Раздел, фото которого сейчас показано в выпадающем меню
  const [previewKey, setPreviewKey] = useState('НОВИНКИ');
  const [megaSeen, setMegaSeen] = useState(false); // фото грузим только после первого открытия
  const [drawerSeen, setDrawerSeen] = useState(false);
  useEffect(() => {
    if (menuOpen) setDrawerSeen(true);
  }, [menuOpen]);
  // Фото для плиток мобильного меню подгружаем заранее, когда страница уже открылась
  useEffect(() => {
    const t = setTimeout(() => setDrawerSeen(true), 2500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (megaOpen) setMegaSeen(true);
    else setPreviewKey(menu.collections[0]?.key || 'ВСЕ');
  }, [megaOpen, menu]);
  const preview = menu.byKey[previewKey] || menu.collections[0];
  const previewList = Object.values(menu.byKey).filter((e) => e.image);

  const tab = megaOpen ? 0 : -1;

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
<p>Бесплатная доставка по Астане от 50 000 ₸</p>
      </div>

      <header
        ref={headerRef}
        className={`${styles.header} ${scrolled ? styles.scrolled : ''} ${megaOpen ? styles.megaActive : ''} ${menuOpen ? styles.menuActive : ''}`}
        onMouseLeave={closeMegaSoon}
      >
        <div className={styles.bar}>
          <nav className={styles.left} aria-label="Основное меню">
            <button
              type="button"
              className={styles.burger}
              onPointerDown={warmMenu}
              onClick={toggleMenu}
              aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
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
                to={`/catalog?category=${encodeURIComponent('НОВИНКИ')}`}
                className={styles.navLink}
                onMouseEnter={closeMegaSoon}
              >
                Новинки
              </Link>
              {menu.byKey['АУТЛЕТ'] && (
                <Link to={menu.byKey['АУТЛЕТ'].href} className={styles.navLink} onMouseEnter={closeMegaSoon}>
                  Аутлет
                </Link>
              )}
              <Link
                to={`/catalog?category=${encodeURIComponent('СЕРТИФИКАТЫ')}`}
                className={`${styles.navLink} ${styles.navMid}`}
                onMouseEnter={closeMegaSoon}
              >
                Сертификаты
              </Link>
              <Link to="/about" className={`${styles.navLink} ${styles.navWide}`} onMouseEnter={closeMegaSoon}>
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
                <ShieldCheck size={22} strokeWidth={1.15} />
              </Link>
            )}
            <Link to="/catalog?search=1" className={styles.iconLink} aria-label="Поиск" title="Поиск">
              <Search size={22} strokeWidth={1.15} />
            </Link>
            <Link
              to="/favorites"
              className={`${styles.iconLink} ${styles.desktopOnly}`}
              aria-label={`Избранное${favoritesCount ? `: ${favoritesCount}` : ''}`}
            >
              <Heart size={22} strokeWidth={1.15} />
              {favoritesCount > 0 && <span className={styles.dot}>{favoritesCount}</span>}
            </Link>
            <Link
              to={accountPath}
              className={`${styles.iconLink} ${styles.desktopOnly}`}
              aria-label={isAuthenticated ? 'Личный кабинет' : 'Войти'}
              title={isAuthenticated ? `Личный кабинет (${user?.username})` : 'Вход и регистрация'}
            >
              <User size={22} strokeWidth={1.15} />
            </Link>
            <button
              type="button"
              className={styles.bag}
              onClick={() => {
                setMenuOpen(false);
                openCart();
              }}
              aria-label={`Корзина${cartCount ? `: ${cartCount}` : ''}`}
            >
              <ShoppingBag size={22} strokeWidth={1.15} className={styles.bagIcon} />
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
          <div className={styles.megaPanel}>
            <div className={styles.megaInner} onClick={(e) => e.target.closest('a') && setMegaOpen(false)}>
              <div className={styles.megaNav}>
                <div className={styles.megaGroups}>
                  <div>
                    <span className={styles.megaHead}>Коллекции</span>
                    <ul className={styles.megaList}>
                      {menu.collections.map((e) => (
                        <li key={e.key}>
                          <Link to={e.href} tabIndex={tab} onMouseEnter={() => setPreviewKey(e.key)} onFocus={() => setPreviewKey(e.key)}>
                            {e.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className={styles.megaHead}>Украшения</span>
                    <ul className={`${styles.megaList} ${styles.megaTwo}`} style={{ '--rows': Math.ceil(menu.list.length / 2) }}>
                      {menu.list.map((e) => (
                        <li key={e.key}>
                          <Link to={e.href} tabIndex={tab} onMouseEnter={() => setPreviewKey(e.key)} onFocus={() => setPreviewKey(e.key)}>
                            {e.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <ul className={styles.megaService}>
                  <li><Link to="/delivery" tabIndex={tab}>Доставка и оплата</Link></li>
                  <li><Link to="/about" tabIndex={tab}>О бренде</Link></li>
                  <li><a href={PHONE_HREF} tabIndex={tab}>{PHONE}</a></li>
                  <li><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" tabIndex={tab}>Instagram</a></li>
                </ul>
              </div>

              {preview && (
                <Link to={preview.href} className={styles.megaPreview} tabIndex={-1} aria-hidden="true">
                  <span className={styles.megaPreviewImg}>
                    {previewList
                      .filter((e) => megaSeen || (drawerSeen && e.key === preview.key))
                      .map((e) => (
                        <img
                          key={e.key}
                          src={e.image}
                          alt=""
                          className={e.key === preview.key ? styles.megaPreviewOn : ''}
                          decoding="async"
                        />
                      ))}
                  </span>
                  <span className={styles.megaPreviewCaption}>
                    <span className={styles.megaPreviewTitle}>{preview.title}</span>
                    <span className={styles.megaPreviewMeta}>
                      Смотреть
                      <ArrowRight size={13} strokeWidth={1.25} />
                    </span>
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Лёгкое затемнение страницы под выпадающим меню на компьютере */}
      <div className={`${styles.scrim} ${megaOpen ? styles.scrimOn : ''}`} aria-hidden="true" />

      {/* Мобильное меню: шторка под шапкой */}
      <div
        className={`${styles.drawer} ${menuWarm ? styles.drawerWarm : ''} ${menuOpen ? styles.drawerOpen : ''}`}
        ref={drawerRef}
        inert={!menuOpen}
      >
        <div className={styles.drawerPanel}>
          <div className={styles.drawerInner}>
            <nav
              className={styles.drawerNav}
              aria-label="Меню"
              // закрываем и тогда, когда нажали на уже открытый раздел (адрес не меняется)
              onClick={(e) => e.target.closest('a') && setMenuOpen(false)}
            >
              <div className={styles.drawerTiles}>
                {menu.collections
                  .filter((e) => e.key !== 'ВСЕ')
                  .map((e) => (
                    <Link key={e.key} to={e.href} className={styles.drawerTile}>
                      <span className={styles.drawerTileImg}>
                        {drawerSeen && e.image && <img src={e.image} alt="" decoding="async" />}
                      </span>
                      <span className={styles.drawerTileTitle}>{e.title}</span>
                    </Link>
                  ))}
              </div>

              <div className={styles.drawerKinds}>
                <div className={styles.drawerKindsHead}>
                  <span>Украшения</span>
                  <Link to="/catalog">Смотреть все</Link>
                </div>
                <ul className={styles.drawerList} style={{ '--rows': Math.ceil(menu.list.length / 2) }}>
                  {menu.list.map((e) => (
                    <li key={e.key}>
                      <Link to={e.href}>{e.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.drawerSmall}>
                <Link to="/favorites">
                  Избранное{favoritesCount > 0 ? ` (${favoritesCount})` : ''}
                </Link>
                <Link to="/about">О бренде</Link>
                <Link to={accountPath}>{isAuthenticated ? 'Личный кабинет' : 'Войти'}</Link>
                <Link to="/delivery">Доставка и оплата</Link>
                {isAdmin && <Link to="/admin">Панель администратора</Link>}
              </div>
            </nav>

            <div className={styles.drawerFoot}>
              <a href={PHONE_HREF}>{PHONE}</a>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">@aru_stone</a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Header;
