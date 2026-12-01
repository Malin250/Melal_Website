import React, { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './components/layout/Navbar.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { ScrollToTopButton } from './components/ui/ScrollToTopButton.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CartDrawer } from './components/cart/CartDrawer.jsx';
import { CartSummaryBar } from './components/cart/CartSummaryBar.jsx';
import { RouteMetadata } from './components/seo/RouteMetadata.jsx';

// Lazy-loaded routes for performance & code-splitting
const HomePage = lazy(() => import('./pages/HomePage.jsx').then((m) => ({ default: m.HomePage })));
const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx').then((m) => ({ default: m.ProductsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx').then((m) => ({ default: m.ContactPage })));
const OrderHistoryPage = lazy(() => import('./pages/OrderHistoryPage.jsx').then((m) => ({ default: m.OrderHistoryPage })));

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

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 }
};

export default function App() {
  const [darkMode, setDarkMode] = useState(() => window.localStorage.getItem('bld-theme') === 'dark');
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    window.localStorage.setItem('bld-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleToggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  return (
    <CartProvider>
      <div className="storefront-shell min-h-screen transition-colors">
        <RouteMetadata />
        <Navbar darkMode={darkMode} onToggleDarkMode={handleToggleDarkMode} onOpenCart={() => setCartOpen(true)} />
        <ScrollToTopOnRouteChange />
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        <CartSummaryBar onOpenCart={() => setCartOpen(true)} />

        <main className="pb-16 pt-4 md:pt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
              className="section-shell"
            >
              <Suspense fallback={<PageLoadingSkeleton />}>
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<HomePage onOpenCart={() => setCartOpen(true)} />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/orders" element={<OrderHistoryPage onOpenCart={() => setCartOpen(true)} />} />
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
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
        <ScrollToTopButton />
      </div>
    </CartProvider>
  );
}
