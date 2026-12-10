import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import NotificationBanner from './components/NotificationBanner/NotificationBanner';
import CartDrawer from './components/CartDrawer/CartDrawer';
import { useRevealOnScroll } from './utils/reveal';

const HomePage = lazy(() => import('./pages/HomePage/HomePage'));
const CatalogPage = lazy(() => import('./pages/CatalogPage/CatalogPage'));
const ProductPage = lazy(() => import('./pages/ProductPage/ProductPage'));
const AboutPage = lazy(() => import('./pages/AboutPage/AboutPage'));
const CartPage = lazy(() => import('./pages/CartPage/CartPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage/FavoritesPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminPage/AdminLoginPage'));
const AdminDashboard = lazy(() => import('./pages/AdminPage/AdminDashboard'));
const AuthPage = lazy(() => import('./pages/AuthPage/AuthPage'));
const TermsPage = lazy(() => import('./pages/LegalPage/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/LegalPage/PrivacyPage'));
const DeliveryPage = lazy(() => import('./pages/LegalPage/DeliveryPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage/NotFoundPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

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

function AppLayout() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  useRevealOnScroll();

  return (
    <div className="app">
      <ScrollToTop />
      <RouteProgress />
      <NotificationBanner />
      {!isAdminRoute && <Header />}
      <main className="main-content">
        {/* Новая страница мягко проявляется и чуть поднимается снизу */}
        <div
          key={location.pathname}
          className={`page-enter ${location.pathname === '/' ? 'page-enter-fade' : ''}`}
        >
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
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
