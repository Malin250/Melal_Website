import React, { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { ScrollToTopButton } from './components/ui/ScrollToTopButton.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CartDrawer } from './components/cart/CartDrawer.jsx';
import { CartSummaryBar } from './components/cart/CartSummaryBar.jsx';
import { RouteMetadata } from './components/seo/RouteMetadata.jsx';
import { FutureCursor } from './components/effects/FutureCursor.jsx';
import { MotionLayer } from './components/effects/MotionLayer.jsx';
import { BasketMotion, animateThemeChange } from './components/effects/BasketMotion.jsx';
import { isLowPower } from './utils/motion.js';
import { OrderHistoryNotice } from './components/ui/OrderHistoryNotice.jsx';
import './styles/experience.css';

// Lazy-loaded routes for performance & code-splitting
const HomePage = lazy(() => import('./pages/HomePage.jsx').then((m) => ({ default: m.HomePage })));
const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx').then((m) => ({ default: m.ProductsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx').then((m) => ({ default: m.ContactPage })));
const OrderHistoryPage = lazy(() => import('./pages/OrderHistoryPage.jsx').then((m) => ({ default: m.OrderHistoryPage })));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx').then((m) => ({ default: m.AccountPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/LegalPages.jsx').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/LegalPages.jsx').then((m) => ({ default: m.TermsPage })));

function ScrollToTopOnRouteChange() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return null;
}

function PageLoadingSkeleton() {
  return (
    <div className="section-shell space-y-8 py-12 animate-pulse" aria-label="Loading page content">
      <div className="h-64 rounded-3xl bg-[color:var(--surface)] sm:h-96" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-48 rounded-2xl bg-[color:var(--surface)]" />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = window.localStorage.getItem('bld-theme');
      return ['light', 'dark', 'system'].includes(savedTheme) ? savedTheme : 'system';
    } catch (error) {
      console.warn('Theme preference could not be read.', error);
      return 'system';
    }
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isCatalog = location.pathname === '/products';
  const isEditorial = ['/orders', '/about', '/contact', '/account', '/sign-in', '/privacy', '/terms'].includes(location.pathname);
  const darkMode = theme === 'dark' || (theme === 'system' && systemDark);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem('bld-theme', theme);
    } catch (error) {
      console.warn('Theme preference could not be saved.', error);
    }
  }, [theme]);

  useEffect(() => {
    const colorScheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!colorScheme) return undefined;
    const updateSystemTheme = (event) => setSystemDark(event.matches);
    setSystemDark(colorScheme.matches);
    if (colorScheme.addEventListener) {
      colorScheme.addEventListener('change', updateSystemTheme);
      return () => colorScheme.removeEventListener('change', updateSystemTheme);
    }
    colorScheme.addListener(updateSystemTheme);
    return () => colorScheme.removeListener(updateSystemTheme);
  }, []);

  const handleCycleTheme = (origin) => {
    animateThemeChange(origin, () => setTheme((currentTheme) => {
      const themes = ['light', 'dark', 'system'];
      return themes[(themes.indexOf(currentTheme) + 1) % themes.length];
    }));
  };

  return (
    <CartProvider>
      <div className={`storefront-shell min-h-screen transition-colors${isHome ? ' future-shell' : ''}`}>
        <RouteMetadata />
        <MotionLayer blocked={cartOpen} />
        <BasketMotion />
        <FutureCursor enabled={isHome && !cartOpen && !isLowPower()} />
        <Navbar theme={theme} onCycleTheme={handleCycleTheme} onOpenCart={() => setCartOpen(true)} />
        <ScrollToTopOnRouteChange />
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        <CartSummaryBar onOpenCart={() => setCartOpen(true)} />
        <OrderHistoryNotice />

        <main className={isHome ? 'home-main' : isCatalog ? 'catalog-main' : isEditorial ? 'editorial-main' : 'pb-16 pt-4 md:pt-8'}>
            <div
              key={location.pathname}
              className={isHome ? 'home-route' : isCatalog ? 'catalog-route' : isEditorial ? 'editorial-route' : 'section-shell'}
            >
              <Suspense fallback={<PageLoadingSkeleton />}>
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<HomePage onOpenCart={() => setCartOpen(true)} />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/orders" element={<OrderHistoryPage onOpenCart={() => setCartOpen(true)} />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/sign-in" element={<AccountPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route
                    path="*"
                    element={
                      <div className="py-20 text-center">
                        <h1 className="text-2xl font-bold text-[color:var(--text)]">
                          Page not found
                        </h1>
                        <p className="mt-2 text-sm text-[color:var(--text-soft)]">
                          The page you&apos;re looking for doesn&apos;t exist.
                        </p>
                        <Link
                          to="/"
                          className="btn-primary mt-6 inline-flex items-center"
                        >
                          Back to home
                        </Link>
                      </div>
                    }
                  />
                </Routes>
              </Suspense>
            </div>
        </main>

        <Footer />
        <ScrollToTopButton />
      </div>
    </CartProvider>
  );
}
