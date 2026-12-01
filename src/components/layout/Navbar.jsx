import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Moon, Search, ShoppingBag, Sun, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { playHaptic } from '../../utils/audioHaptics.js';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Catalog' },
  { to: '/orders', label: 'Orders' },
  { to: '/contact', label: 'Visit' }
];

export function Navbar({ darkMode, onToggleDarkMode, onOpenCart }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) window.setTimeout(() => searchRef.current?.focus(), 80);
  }, [searchOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    playHaptic('pop');
    navigate(value ? `/products?search=${encodeURIComponent(value)}` : '/products');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const tap = (callback) => {
    playHaptic('click');
    callback();
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[color:var(--line)] bg-[color:var(--paper-glass)] backdrop-blur-xl">
        <div className="section-shell flex h-16 items-center justify-between gap-3">
          <Link to="/" className="morph-control flex min-w-0 items-center gap-3 rounded-2xl" aria-label="Boutique La Différence home">
            <img src="/logo-mark.svg" alt="" className="h-9 w-9" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-black tracking-[-0.02em] text-[color:var(--ink)] dark:text-[color:var(--paper)]">La Différence</span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[color:var(--ink-muted)] dark:text-[color:var(--paper-muted)]">Zindiro · Kigali</span>
            </span>
          </Link>

          <nav className="hidden items-center rounded-full border border-[color:var(--line)] bg-[color:var(--surface)] p-1 md:flex" aria-label="Primary navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `morph-control rounded-full px-4 py-2 text-xs font-bold ${isActive ? 'bg-[color:var(--ink)] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]' : 'text-[color:var(--ink-muted)] hover:text-[color:var(--ink)] dark:text-[color:var(--paper-muted)] dark:hover:text-[color:var(--paper)]'}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => tap(() => setSearchOpen(true))} className="morph-control icon-control" aria-label="Search the catalog">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => tap(onToggleDarkMode)} className="morph-control icon-control hidden sm:inline-flex" aria-label={darkMode ? 'Use light theme' : 'Use dark theme'}>
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <motion.button
              type="button"
              layout
              whileTap={reducedMotion ? undefined : { scale: 0.9, borderRadius: 18 }}
              onClick={() => tap(onOpenCart)}
              className="morph-control relative inline-flex h-10 items-center gap-2 rounded-full bg-[color:var(--ink)] px-3.5 text-xs font-black text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]"
              aria-label={`Open basket with ${totalItems} items`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Basket</span>
              {totalItems > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--sky)] px-1 text-[10px] text-[color:var(--ink)] dark:bg-[color:var(--ink)] dark:text-[color:var(--paper)]">{totalItems}</span>}
            </motion.button>
            <button type="button" onClick={() => tap(() => setMobileOpen((value) => !value))} className="morph-control icon-control md:hidden" aria-expanded={mobileOpen} aria-label="Open menu">
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="section-shell overflow-hidden md:hidden" aria-label="Mobile navigation">
              <div className="grid grid-cols-4 gap-2 border-t border-[color:var(--line)] py-3">
                {links.map((link) => (
                  <NavLink key={link.to} to={link.to} end={link.end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `morph-control rounded-2xl px-3 py-3 text-center text-xs font-bold ${isActive ? 'bg-[color:var(--ink)] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]' : 'bg-[color:var(--surface)] text-[color:var(--ink)] dark:text-[color:var(--paper)]'}`}>
                    {link.label}
                  </NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {searchOpen && (
          <motion.div className="focus-backdrop fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearchOpen(false)}>
            <motion.form
              onSubmit={submitSearch}
              initial={reducedMotion ? false : { opacity: 0, y: -18, scale: 0.94, borderRadius: 40 }}
              animate={{ opacity: 1, y: 0, scale: 1, borderRadius: 24 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -10, scale: 0.96, borderRadius: 40 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="w-full max-w-xl border border-[color:var(--line)] bg-[color:var(--paper)] p-3 shadow-2xl dark:bg-[color:var(--ink)]"
              onClick={(event) => event.stopPropagation()}
            >
              <label className="floating-field">
                <Search className="field-icon h-4 w-4" />
                <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder=" " className="peer" />
                <span>Search products, brands, or aisles</span>
              </label>
              <div className="mt-3 flex items-center justify-between px-1">
                <p className="text-[10px] text-[color:var(--ink-muted)] dark:text-[color:var(--paper-muted)]">Press Enter to open the catalog</p>
                <button type="submit" className="morph-control rounded-full bg-[color:var(--ink)] px-4 py-2 text-xs font-black text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]">Search</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
