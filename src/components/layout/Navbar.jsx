import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { ArrowUpRight, Home, LayoutGrid, Menu, ChevronDown, Receipt, Search, ShoppingBag, User, UserRound, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { STORE } from '../../config/store.js';
import { playHaptic } from '../../utils/audioHaptics.js';
import './chrome.css';
import './navigation.css';
import { CategoryNavigation } from './CategoryNavigation.jsx';
import { SearchPaletteResults } from '../products/SearchSuggestions.jsx';
import { loadProductCatalog } from '../../utils/productCatalog.js';

const groups = [
  { label: 'Groceries', match: /biscuits|spreads|tea|cereals|dairy/i },
  { label: 'Drinks', match: /drinks/i },
  { label: 'Personal Care', match: /personal|baby/i },
  { label: 'Home Essentials', match: /laundry|dishwashing|household &|clothing/i }
];
const searchAisles = [...groups, { label: 'Snacks', match: /snacks/i }];

const mobileQuery = '(max-width: 960px)';
const tabIcon = { size: 20, strokeWidth: 1.75, 'aria-hidden': true };
const tabClass = ({ isActive }) => `fc-mobile-tab${isActive ? ' fc-mobile-tab--active' : ''}`;

export function Navbar({ cartOpen, onOpenCart }) {
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadProductCatalog().then(({ products }) => { if (active) setCatalog(products); })
      .catch(() => { if (active) setCatalog([]); })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const headerRef = useRef(null);
  const searchRef = useRef(null);
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const [mobile, setMobile] = useState(() => window.matchMedia(mobileQuery).matches);
  const badgeRef = useRef(null);
  const previousCount = useRef(totalItems);
  const basketLabel = `Open basket with ${totalItems} ${totalItems === 1 ? 'item' : 'items'}`;

  useEffect(() => {
    const query = window.matchMedia(mobileQuery);
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (mobile && totalItems > previousCount.current) {
      playHaptic('click');
      if (!reducedMotion) badgeRef.current?.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
        { duration: 240, easing: 'ease-out' }
      );
    }
    previousCount.current = totalItems;
  }, [mobile, reducedMotion, totalItems]);

  useEffect(() => {
    setMenuOpen(false);
    headerRef.current?.querySelectorAll('details[open]').forEach(el => { el.open = false; });
  }, [location]);
  useEffect(() => {
    const close = event => {
      if (!headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
        headerRef.current?.querySelectorAll('details[open]').forEach(el => { el.open = false; });
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!cartOpen) setSearchOpen(true);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
        headerRef.current?.querySelectorAll('details[open]').forEach(el => { el.open = false; el.querySelector('summary').focus(); });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cartOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      return undefined;
    }
    const returnFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    const trapFocus = (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const targets = [searchRef.current, ...dialogRef.current.querySelectorAll('a[href]')];
        const index = targets.indexOf(document.activeElement);
        if (index < 0 || targets.length === 1) return;
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        targets[(index + step + targets.length) % targets.length].focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll('button:not(:disabled), input, a[href], [tabindex="0"]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trapFocus);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', trapFocus);
      document.body.style.overflow = previousOverflow;
      if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
    };
  }, [searchOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    playHaptic('pop');
    navigate(value ? `/products?search=${encodeURIComponent(value)}` : '/products');
    setSearchOpen(false);
  };

  const tap = (callback) => {
    playHaptic('click');
    callback();
  };

  const openSearch = () => {
    setSearchOpen(true);
  };

  return (
    <>
      <a className="shop-skip" href="#main-content">Skip to content</a>
      <header ref={headerRef} className={`shop-header${isHome ? ' shop-header--home' : ''}`}>
        <div className="shop-utility"><span>{STORE.locationLabel}</span><Link to="/contact">Contact & pickup <ChevronDown size={12} aria-hidden="true" /></Link></div>
        <div className="shop-navbar">
          <button className="shop-menu-toggle shop-icon" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="shop-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          <Link to="/" className="shop-brand" aria-label="Boutique La Différence home"><strong>La Différence<span>.</span></strong><small>Your everyday essentials</small></Link>
          <nav className="shop-desktop-nav" aria-label="Primary navigation">
            <Link to="/products">Shop All</Link>
            {groups.map(group => <details key={group.label} className="shop-nav-group" onToggle={event => { if (event.currentTarget.open) headerRef.current.querySelectorAll('.shop-nav-group[open]').forEach(el => { if (el !== event.currentTarget) el.open = false; }); }}>
              <summary>{group.label}</summary>
              <div className="shop-dropdown">{[...new Set(catalog.map(p => p.category))].filter(category => group.match.test(category)).map(category => <Link key={category} to={`/products?category=${encodeURIComponent(category)}`}>{category}</Link>)}<Link to="/products">Browse all products <ArrowUpRight size={15} /></Link></div>
            </details>)}
            <Link to="/about">Our Story</Link><Link to="/contact">Support</Link>
          </nav>
          <div className="shop-nav-actions">
            <button type="button" className="shop-icon" onClick={() => tap(openSearch)} aria-label="Search the catalog" aria-haspopup="dialog"><Search size={20} aria-hidden="true" /></button>
            {!mobile && <button type="button" data-basket-target className="shop-icon shop-cart" onClick={() => tap(onOpenCart)} aria-label={basketLabel}><ShoppingBag size={20} aria-hidden="true" />{totalItems > 0 && <span data-basket-count><span data-basket-count-value>{totalItems}</span></span>}</button>}
            <Link className="shop-icon shop-account" to="/account" aria-label={user ? 'Your account' : 'Sign in to your account'}><UserRound size={20} aria-hidden="true" /></Link>
          </div>
        </div>
        <div id="shop-mobile-menu" className="shop-mobile-menu" hidden={!menuOpen}>
          <Link to="/products">Shop All Products</Link><CategoryNavigation /><Link to="/orders">Your Orders</Link><Link to="/contact">Support & Pickup</Link><Link to="/account">Your Account</Link>
        </div>
      </header>
      {/* A filtered ancestor would anchor this fixed bar to the header. */}
      {mobile && <nav id="fc-mobile-navigation" className="fc-mobile-nav" aria-label="Mobile navigation" hidden={menuOpen || cartOpen || searchOpen}>
        <NavLink to="/" end className={tabClass}><Home {...tabIcon} /><span>Shop</span></NavLink>
        <NavLink to="/products" className={tabClass}><LayoutGrid {...tabIcon} /><span>Products</span></NavLink>
        <button type="button" data-basket-target className="fc-mobile-tab" onClick={() => tap(onOpenCart)} aria-label={basketLabel}>
          <ShoppingBag {...tabIcon} />
          {totalItems > 0 && <span className="fc-mobile-count" ref={badgeRef} aria-hidden="true">{totalItems}</span>}
          <span>Basket</span>
        </button>
        <NavLink to="/orders" className={tabClass}><Receipt {...tabIcon} /><span>Orders</span></NavLink>
        <NavLink to="/account" className={tabClass}><User {...tabIcon} /><span>{user ? 'Account' : 'Sign in'}</span></NavLink>
        <span className="sr-only" role="status">{totalItems} {totalItems === 1 ? 'item' : 'items'} in basket</span>
      </nav>}
      <AnimatePresence>
        {searchOpen && <motion.div data-lenis-prevent className="fc-search-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.15 }} onClick={() => setSearchOpen(false)}>
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Search the catalog" className="fc-search-dialog" onClick={(event) => event.stopPropagation()}>
            <form className="fc-search-heading" onSubmit={submitSearch}>
              <div className="fc-search-field">
                <Search size={20} aria-hidden="true" />
                <input id="fc-catalog-search" ref={searchRef} type="search" aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search groceries, drinks, soap, brands..." autoComplete="off" enterKeyHint="search" />
                {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); searchRef.current.focus(); }}><X size={18} aria-hidden="true" /></button>}
              </div>
              <button type="button" className="fc-search-close" onClick={() => setSearchOpen(false)} aria-label="Close search">Close</button>
            </form>
            <SearchPaletteResults products={catalog} loading={catalogLoading} aisles={searchAisles} query={query} onSelect={() => setSearchOpen(false)} />
          </div>
        </motion.div>}
      </AnimatePresence>
    </>
  );
}
