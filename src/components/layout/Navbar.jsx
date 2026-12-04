import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Asterisk, Home, History, MapPin, Monitor, Moon, Search, ShoppingBag, Store, Sun, UserRound } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getStoreStatus, STORE } from '../../config/store.js';
import { playHaptic } from '../../utils/audioHaptics.js';
import './chrome.css';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Catalog' },
  { to: '/orders', label: 'Orders' },
  { to: '/contact', label: 'Visit' }
];

function AccountAvatar({ user, compact = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [user?.uid, user?.photoURL]);
  const name = user?.displayName || user?.email?.split('@')[0] || 'Account';

  return (
    <span className={`fc-account-avatar${compact ? ' fc-account-avatar--compact' : ''}`} aria-hidden="true">
      {user?.photoURL && !imageFailed
        ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />
        : user ? name.charAt(0).toUpperCase() : <UserRound size={compact ? 18 : 17} />}
    </span>
  );
}

export function Navbar({ theme, onCycleTheme, onOpenCart }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [storeStatus, setStoreStatus] = useState(getStoreStatus);
  const headerRef = useRef(null);
  const searchRef = useRef(null);
  const dialogRef = useRef(null);
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const nextTheme = { light: 'dark', dark: 'system', system: 'light' }[theme];

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(headerRef.current.querySelectorAll('[data-header-reveal]'), {
        y: -14,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity'
      });
    }, headerRef);
    return () => media.revert();
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setStoreStatus(getStoreStatus()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const returnFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    const trapFocus = (event) => {
      if (event.key !== 'Tab') return;
      const focusable = dialogRef.current?.querySelectorAll('button, input, a[href], [tabindex="0"]');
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
      <header ref={headerRef} className="fc-header">
        <div className="fc-announcement">
          <div className="fc-shell fc-announcement-inner">
            <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="fc-location"><MapPin size={11} aria-hidden="true" /><span>{STORE.locationLabel}</span><ArrowUpRight size={11} aria-hidden="true" /></a>
            <p className="fc-live-status"><span className={storeStatus.open ? 'fc-status-dot fc-is-open' : 'fc-status-dot'} aria-hidden="true" />{storeStatus.open ? 'The shop is open' : 'The shop is closed'}<span className="fc-hours-inline"> · Today {storeStatus.schedule.label}</span></p>
          </div>
        </div>
        <div className="fc-shell fc-navbar">
          <div data-header-reveal className="fc-brand-wrap">
            <Link to="/" className="fc-brand" aria-label="Boutique La Différence home">
              <span className="fc-brand-mark"><Asterisk aria-hidden="true" /></span>
              <span><span className="fc-brand-name">La Différence<span className="fc-brand-period">.</span></span><span className="fc-brand-caption">Your everyday, reimagined</span></span>
            </Link>
          </div>
          <nav data-header-reveal className="fc-primary-nav" aria-label="Primary navigation">
            {links.map((link) => <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => `fc-nav-link${isActive ? ' fc-active' : ''}`}>{link.label}</NavLink>)}
          </nav>
          <div data-header-reveal className="fc-nav-actions">
            <button type="button" onClick={() => tap(openSearch)} className="fc-icon-button" aria-label="Search the catalog" aria-haspopup="dialog"><Search size={17} aria-hidden="true" /></button>
            <button type="button" onClick={(event) => { const origin = event.currentTarget; tap(() => onCycleTheme(origin)); }} className="fc-icon-button" aria-label={`Current theme: ${theme}. Switch to ${nextTheme} theme`} title={`Theme: ${theme} (switch to ${nextTheme})`}>{theme === 'system' ? <Monitor size={17} aria-hidden="true" /> : theme === 'dark' ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}</button>
            <button type="button" data-basket-target onClick={() => tap(onOpenCart)} className="fc-basket" aria-label={`Open basket with ${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}><ShoppingBag size={16} aria-hidden="true" /><span className="fc-basket-label">Basket</span><span className="fc-basket-count" data-basket-count aria-hidden="true"><span data-basket-count-value>{totalItems}</span></span></button>
            <Link to="/account" className={`fc-account-button${user ? ' fc-account-button--signed-in' : ''}`} aria-label={user ? `Your account, signed in as ${user.displayName || user.email || 'customer'}` : 'Sign in to your account'} title={user ? 'Your account' : 'Sign in'}>
              <AccountAvatar user={user} />
              <span>{user ? 'Account' : 'Sign in'}</span>
            </Link>
          </div>
        </div>
        <nav id="fc-mobile-navigation" className="fc-mobile-nav" aria-label="Mobile navigation">
          <NavLink to="/" end className={({ isActive }) => `fc-mobile-tab${isActive ? ' fc-mobile-tab--active' : ''}`}><Home size={19} aria-hidden="true" /><span>Home</span></NavLink>
          <NavLink to="/products" className={({ isActive }) => `fc-mobile-tab${isActive ? ' fc-mobile-tab--active' : ''}`}><Store size={19} aria-hidden="true" /><span>Shop</span></NavLink>
          <NavLink to="/contact" className={({ isActive }) => `fc-mobile-tab${isActive ? ' fc-mobile-tab--active' : ''}`}><MapPin size={19} aria-hidden="true" /><span>Visit</span></NavLink>
          <NavLink to="/orders" className={({ isActive }) => `fc-mobile-tab${isActive ? ' fc-mobile-tab--active' : ''}`}><History size={19} aria-hidden="true" /><span>Orders</span></NavLink>
          <NavLink to="/account" className={({ isActive }) => `fc-mobile-tab fc-mobile-profile${isActive ? ' fc-mobile-tab--active' : ''}`}><AccountAvatar user={user} compact /><span>{user ? 'Account' : 'Sign in'}</span></NavLink>
        </nav>
      </header>
      <AnimatePresence>
        {searchOpen && <motion.div data-lenis-prevent className="fc-search-overlay" initial={{ opacity: reducedMotion ? 0.65 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} onClick={() => setSearchOpen(false)}>
          <motion.div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="fc-search-title" aria-describedby="fc-search-help" className="fc-search-dialog" initial={reducedMotion ? { opacity: 0.65 } : { opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} onClick={(event) => event.stopPropagation()}>
            <div className="fc-search-heading"><p className="fc-kicker">Find your everyday</p><button type="button" className="fc-search-close" onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={20} aria-hidden="true" /></button></div>
            <h2 id="fc-search-title">What&apos;s on your list?</h2>
            <form onSubmit={submitSearch}>
              <label htmlFor="fc-catalog-search" className="fc-search-label">Search products, brands, or aisles</label>
              <div className="fc-search-field"><Search size={21} aria-hidden="true" /><input id="fc-catalog-search" ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Milk, coffee, something good…" autoComplete="off" /><button type="submit" aria-label="Search catalog"><ArrowUpRight size={22} aria-hidden="true" /></button></div>
              <p id="fc-search-help" className="fc-search-help">Press Enter to explore. <span>Esc to close</span></p>
            </form>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </>
  );
}
