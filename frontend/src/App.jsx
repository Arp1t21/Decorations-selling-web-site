import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import NotificationBanner from './components/NotificationBanner/NotificationBanner';
import CartDrawer from './components/CartDrawer/CartDrawer';
import { useRevealOnScroll } from './utils/reveal';

// Загрузчики страниц: их же вызываем заранее, пока старая страница плавно гаснет,
// чтобы новая появилась сразу целиком, без пустого экрана.
// Уже загруженный модуль отдаём «синхронным» thenable — тогда React не показывает
// заглушку даже на один кадр.
const loaded = new Map();
const cached = (imp) => () => {
  if (loaded.has(imp)) {
    const mod = loaded.get(imp);
    return { then: (resolve) => resolve(mod) };
  }
  return imp().then((mod) => {
    loaded.set(imp, mod);
    return mod;
  });
};

const raw = {
  home: () => import('./pages/HomePage/HomePage'),
  catalog: () => import('./pages/CatalogPage/CatalogPage'),
  product: () => import('./pages/ProductPage/ProductPage'),
  about: () => import('./pages/AboutPage/AboutPage'),
  cart: () => import('./pages/CartPage/CartPage'),
  favorites: () => import('./pages/FavoritesPage/FavoritesPage'),
  adminLogin: () => import('./pages/AdminPage/AdminLoginPage'),
  admin: () => import('./pages/AdminPage/AdminDashboard'),
  auth: () => import('./pages/AuthPage/AuthPage'),
  terms: () => import('./pages/LegalPage/TermsPage'),
  privacy: () => import('./pages/LegalPage/PrivacyPage'),
  delivery: () => import('./pages/LegalPage/DeliveryPage'),
  checkout: () => import('./pages/CheckoutPage/CheckoutPage'),
  notFound: () => import('./pages/NotFoundPage/NotFoundPage'),
};
const load = Object.fromEntries(Object.entries(raw).map(([k, imp]) => [k, cached(imp)]));

const HomePage = lazy(load.home);
const CatalogPage = lazy(load.catalog);
const ProductPage = lazy(load.product);
const AboutPage = lazy(load.about);
const CartPage = lazy(load.cart);
const FavoritesPage = lazy(load.favorites);
const AdminLoginPage = lazy(load.adminLogin);
const AdminDashboard = lazy(load.admin);
const AuthPage = lazy(load.auth);
const TermsPage = lazy(load.terms);
const PrivacyPage = lazy(load.privacy);
const DeliveryPage = lazy(load.delivery);
const CheckoutPage = lazy(load.checkout);
const NotFoundPage = lazy(load.notFound);

function preloadPage(pathname) {
  const p = pathname || '/';
  const loader =
    p === '/' ? load.home
    : p.startsWith('/catalog') ? load.catalog
    : p.startsWith('/product/') || p.startsWith('/jewelry/') ? load.product
    : p === '/about' ? load.about
    : p === '/cart' ? load.cart
    : p === '/favorites' ? load.favorites
    : p === '/admin/login' ? load.adminLogin
    : p.startsWith('/admin') ? load.admin
    : ['/login', '/auth', '/profile'].includes(p) ? load.auth
    : p === '/terms' ? load.terms
    : p === '/privacy' ? load.privacy
    : p === '/delivery' ? load.delivery
    : p === '/checkout' ? load.checkout
    : load.notFound;
  return Promise.resolve(loader()).catch(() => {});
}

// Смена страницы: старая быстро гаснет (EXIT_MS), короткая пауза (HOLD_MS),
// затем новая мягко проявляется. Всего ~0,3 с до новой страницы.
const EXIT_MS = 240;
const HOLD_MS = 40;


// Тонкая полоска загрузки сверху при переходе между страницами — как на обычных сайтах.
// На самом первом открытии сайта не показывается.
function RouteProgress() {
  const { pathname } = useLocation();
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  if (!mounted.current) return null;
  return <div key={pathname} className="route-progress" aria-hidden="true" />;
}

function PageFallback() {
  return (
    <div style={{ minHeight: '70vh' }} aria-busy="true" />
  );
}

// Позиции прокрутки по записям истории: «Назад» возвращает туда, где человек был.
const SCROLL_KEY = 'aru-scroll-positions';
function readScrollPositions() {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function saveScrollPosition(key, y) {
  try {
    const all = readScrollPositions();
    all[key] = Math.round(y);
    const keys = Object.keys(all);
    if (keys.length > 60) delete all[keys[0]];
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(all));
  } catch {
    /* приватный режим — без сохранения */
  }
}
// Страница (особенно каталог) дорисовывается после загрузки товаров — ждём, пока высоты хватит
function restoreScroll(y) {
  const started = performance.now();
  const tick = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= y - 2 || performance.now() - started > 2500) {
      window.scrollTo(0, Math.min(y, Math.max(0, max)));
      return;
    }
    window.scrollTo(0, Math.max(0, max));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

function AppLayout() {
  const location = useLocation();
  const navigationType = useNavigationType();

  // Когда браузер свободен, заранее подгружаем код основных страниц — переходы без ожидания
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
    const id = idle(() => {
      ['/catalog', '/product/0', '/cart', '/checkout', '/'].forEach((p) => preloadPage(p));
    });
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  const isAdminRoute = location.pathname.startsWith('/admin');
  useRevealOnScroll();

  // Плавная смена страниц: старая гаснет, затем показывается новая.
  // Смена только параметров (фильтры каталога, ?edit) страницу не перелистывает.
  const [shown, setShown] = useState(location);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (location.pathname === shown.pathname) {
      if (location !== shown) {
        // Другой раздел каталога (или другой товар по ссылке) — наверх; «Назад» — на прежнее место.
        // Фильтры, сортировка и поиск внутри раздела прокрутку не трогают.
        const section = (loc) => new URLSearchParams(loc.search).get('category') || '';
        const sectionChanged = section(location) !== section(shown);
        saveScrollPosition(shown.key, window.scrollY);
        setShown(location);
        if (navigationType === 'POP') {
          const saved = readScrollPositions()[location.key];
          if (saved > 0) restoreScroll(saved);
          else if (sectionChanged) window.scrollTo(0, 0);
        } else if (sectionChanged) {
          window.scrollTo(0, 0);
        }
      }
      setLeaving(false);
      return undefined;
    }
    const swap = () => {
      setShown(location);
      setLeaving(false);
      const saved = navigationType === 'POP' ? readScrollPositions()[location.key] : undefined;
      if (saved > 0) restoreScroll(saved);
      else window.scrollTo(0, 0);
    };
    saveScrollPosition(shown.key, window.scrollY);
    setLeaving(true);
    let done = false;
    const minDelay = new Promise((r) => setTimeout(r, EXIT_MS + HOLD_MS));
    // Ждём, пока старая страница погаснет и код новой загрузится (не дольше 0,9 с)
    const ready = Promise.race([preloadPage(location.pathname), new Promise((r) => setTimeout(r, 900))]);
    Promise.all([minDelay, ready]).then(() => {
      if (!done) swap();
    });
    return () => {
      done = true;
    };
  }, [location, shown, navigationType]);

  return (
    <div className="app">
      <RouteProgress />
      <NotificationBanner />
      {!isAdminRoute && <Header />}
      <main className="main-content">
        {/* Старая страница плавно гаснет, новая мягко проявляется и чуть поднимается */}
        <div
          key={shown.pathname}
          className={`page-enter ${shown.pathname === '/' ? 'page-enter-fade' : ''} ${
            leaving ? 'page-leave' : ''
          }`}
          aria-busy={leaving || undefined}
        >
        <Suspense fallback={<PageFallback />}>
          <Routes location={shown}>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/jewelry/:id" element={<ProductPage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/profile" element={<AuthPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/delivery" element={<DeliveryPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </div>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CartDrawer />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <AppLayout />
          </BrowserRouter>
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
