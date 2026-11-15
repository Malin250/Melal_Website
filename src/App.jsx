import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './components/layout/Navbar.jsx';
import { MobileBottomNav } from './components/layout/MobileBottomNav.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { ScrollToTopButton } from './components/ui/ScrollToTopButton.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CartDrawer } from './components/cart/CartDrawer.jsx';
import { CartSummaryBar } from './components/cart/CartSummaryBar.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ProductsPage } from './pages/ProductsPage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';

function ScrollToTopOnRouteChange() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return null;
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
      <Navbar darkMode={darkMode} onToggleDarkMode={handleToggleDarkMode} onOpenCart={() => setCartOpen(true)} />
      <ScrollToTopOnRouteChange />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <CartSummaryBar onOpenCart={() => setCartOpen(true)} />

      <main className="pb-28 pt-4 md:pb-16 md:pt-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            className="section-shell"
          >
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<HomePage onOpenCart={() => setCartOpen(true)} />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route
                path="*"
                element={
                  <div className="py-20 text-center">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Page not found
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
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
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <MobileBottomNav onOpenCart={() => setCartOpen(true)} />
      <ScrollToTopButton />
    </div>
    </CartProvider>
  );
}

