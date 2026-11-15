import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  Search,
  ShoppingCart,
  Sun,
  X
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '../../context/CartContext.jsx';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { normalizeSearchText } from '../../utils/productSearch.js';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/products' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' }
];

const DEFAULT_CATEGORIES = [
  'Biscuits, Snacks & Confectionery',
  'Drinks & Beverages',
  'Spreads, Sauces & Pantry',
  'Tea, Coffee & Hot Beverages',
  'Infant & Baby Care',
  'Cereals & Staples',
  'Personal & Hygiene Care'
];

const WHATSAPP_URL = 'https://wa.me/250794018454';

export function Navbar({ darkMode, onToggleDarkMode, onOpenCart }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchProducts, setSearchProducts] = useState([]);
  const [addedSearchProductId, setAddedSearchProductId] = useState(null);
  const [quickAddMessage, setQuickAddMessage] = useState('');
  const [shopCategories, setShopCategories] = useState([]);
  const [catalogSource, setCatalogSource] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState('');
  const { totalItems, addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products, source }) => {
        const categories = Array.from(new Map(
          products
            .filter((product) => product.category)
            .map((product) => [String(product.category).toLowerCase().trim(), product.category])
        ).values());
        if (active) {
          setShopCategories(categories);
          setSearchProducts(products);
          setCatalogSource(source);
        }
      })
      .catch((error) => {
        console.error('Unable to load shop categories.', error);
        if (active) setCategoryLoadError('Some shelves may be unavailable.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => shopCategories.length ? shopCategories : DEFAULT_CATEGORIES,
    [shopCategories]
  );
  const visibleCategories = scrolled ? categories : categories.slice(0, 3);
  const normalizedSearch = normalizeSearchText(search);
  const searchMatches = useMemo(() => {
    const terms = normalizedSearch.split(/\s+/).filter(Boolean);
    if (!terms.length) return [];

    return searchProducts
      .filter((product) => {
        const searchable = normalizeSearchText(
          `${product.name || ''} ${product.company || ''} ${product.category || ''}`
        );
        return terms.every((term) => searchable.includes(term));
      })
      .sort((left, right) => {
        const leftName = normalizeSearchText(left.name);
        const rightName = normalizeSearchText(right.name);
        const leftRank = leftName === normalizedSearch ? 0 : leftName.startsWith(normalizedSearch) ? 1 : 2;
        const rightRank = rightName === normalizedSearch ? 0 : rightName.startsWith(normalizedSearch) ? 1 : 2;
        return leftRank - rightRank;
      });
  }, [normalizedSearch, searchProducts]);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : '/products');
    setSearchOpen(false);
    setOpen(false);
  };

  const handleQuickAdd = (product) => {
    const productId = product.id ?? product.sku ?? product.name;
    addItem({ ...product, id: productId });
    setAddedSearchProductId(productId);
    setQuickAddMessage(`${product.name} added to your basket.`);
  };

  useEffect(() => {
    const closeSearchOnOutsideClick = (event) => {
      if (event.target instanceof Element && !event.target.closest('[data-product-search]')) {
        setSearchOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeSearchOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeSearchOnOutsideClick);
  }, []);

  const cartButton = (
    <button
      type="button"
      onClick={onOpenCart}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce9e3] bg-white text-[#0F5C45] shadow-sm transition hover:-translate-y-0.5 hover:border-[#F28C28] dark:border-slate-700 dark:bg-[#14251e] dark:text-emerald-100"
      aria-label={`Open basket${totalItems ? `, ${totalItems} items` : ''}`}
    >
      <ShoppingCart className="h-4 w-4" />
      {totalItems > 0 && (
        <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#F28C28] px-1 text-[10px] font-bold text-[#15392f]">
          {totalItems > 99 ? '99+' : totalItems}
        </span>
      )}
    </button>
  );

  const searchForm = (
    <div className="relative" data-product-search>
      <form
        onSubmit={handleSearch}
        className="group flex items-center rounded-full border border-[#dce9e3] bg-[#f7faf8] px-3 transition focus-within:border-[#0F5C45] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0F5C45]/10 dark:border-slate-700 dark:bg-[#14251e] dark:focus-within:bg-[#101a16]"
      >
        <Search className="h-4 w-4 flex-shrink-0 text-[#658078] transition group-focus-within:text-[#0F5C45]" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onFocus={() => {
            if (search.trim()) setSearchOpen(true);
          }}
          onChange={(event) => {
            setSearch(event.target.value);
            setAddedSearchProductId(null);
            setQuickAddMessage('');
            setSearchOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSearchOpen(false);
          }}
          placeholder="Find your favourite thing"
          className="h-10 min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#15392f] outline-none placeholder:text-[#899992] dark:text-white dark:placeholder:text-slate-400"
          aria-label="Search products"
          autoComplete="off"
        />
        <button
          type="submit"
          className="rounded-full bg-[#0F5C45] p-2.5 text-white transition hover:bg-[#0B4536] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F28C28]/40"
          aria-label="Search"
        >
          <Search className="h-3.5 w-3.5" />
        </button>
      </form>

      <AnimatePresence initial={false}>
        {searchOpen && search.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.16 }}
            role="region"
            aria-label="Quick shelf search results"
            className="absolute left-0 right-0 top-[calc(100%+0.55rem)] z-[60] max-h-[min(60vh,420px)] overflow-y-auto rounded-2xl border border-[#dce9e3] bg-white p-2 shadow-[0_20px_50px_-25px_rgba(15,61,47,0.42)] dark:border-slate-700 dark:bg-[#101a16]"
          >
            <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-1">
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F5C45] dark:text-emerald-200">
                On your shelves
              </p>
              {!catalogLoading && !categoryLoadError && (
                <span className="text-xs font-medium text-[#68796e] dark:text-slate-400">
                  {searchMatches.length} {searchMatches.length === 1 ? 'match' : 'matches'}
                </span>
              )}
            </div>

            <p className="sr-only" aria-live="polite">{quickAddMessage}</p>

            {catalogLoading ? (
              <p className="px-2 py-4 text-sm text-[#52665f] dark:text-slate-300">Finding your shelf…</p>
            ) : categoryLoadError ? (
              <div className="px-2 py-3">
                <p className="text-sm text-[#52665f] dark:text-slate-300">The shelves are unavailable right now.</p>
                <a
                  href={`${WHATSAPP_URL}?text=${encodeURIComponent(`Hi! Could you help me find ${search.trim()}?`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F5C45] hover:text-[#F28C28] dark:text-emerald-200"
                  onClick={() => setSearchOpen(false)}
                >
                  Ask the shop on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : searchMatches.length ? (
              <ul className="divide-y divide-[#edf2ef] dark:divide-slate-800">
                {searchMatches.slice(0, 4).map((product) => {
                  const productId = product.id ?? product.sku ?? product.name;
                  const wasAdded = addedSearchProductId === productId;
                  const image = product.imageUrl || product.imageFallbackUrl;

                  return (
                    <li key={productId} className="flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-[#f7faf8] dark:hover:bg-slate-900">
                      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f2f5ef] dark:bg-slate-800">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            className="h-full w-full object-contain p-1"
                            onError={(event) => {
                              if (product.imageFallbackUrl && product.imageUrl && event.currentTarget.dataset.fallback !== 'true') {
                                event.currentTarget.dataset.fallback = 'true';
                                event.currentTarget.src = product.imageFallbackUrl;
                              } else {
                                event.currentTarget.style.visibility = 'hidden';
                              }
                            }}
                          />
                        ) : (
                          <ShoppingCart className="h-4 w-4 text-[#7d9183]" aria-hidden="true" />
                        )}
                      </div>

                      <Link
                        to={`/products?search=${encodeURIComponent(product.name || search.trim())}`}
                        onClick={() => setSearchOpen(false)}
                        className="min-w-0 flex-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]"
                      >
                        <span className="block truncate text-sm font-bold text-[#173a30] dark:text-white">{product.name}</span>
                        <span className="block truncate text-xs text-[#68796e] dark:text-slate-400">
                          {[product.company, product.category].filter(Boolean).join(' · ')}
                        </span>
                      </Link>

                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <span className="text-xs font-bold tabular-nums text-[#0F5C45] dark:text-emerald-200">
                          {Number.isFinite(Number(product.price)) ? `RWF ${Number(product.price).toLocaleString()}` : 'Ask for price'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          aria-label={`${wasAdded ? 'Add another' : 'Add'} ${product.name} to basket`}
                          className={`inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F28C28]/35 ${wasAdded ? 'bg-[#e9f3ef] text-[#0F5C45] dark:bg-emerald-900/50 dark:text-emerald-100' : 'bg-[#F28C28] text-[#15392f] hover:bg-[#ff9d3e]'}`}
                        >
                          {wasAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                          {wasAdded ? 'Added' : 'Add'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-2 py-3">
                <p className="text-sm font-semibold text-[#173a30] dark:text-white">No match for “{search.trim()}” yet.</p>
                <p className="mt-1 text-xs leading-5 text-[#68796e] dark:text-slate-400">Ask our local team and we’ll check the shelf for you.</p>
                <a
                  href={`${WHATSAPP_URL}?text=${encodeURIComponent(`Hi! Do you have ${search.trim()}?`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F5C45] hover:text-[#F28C28] dark:text-emerald-200"
                  onClick={() => setSearchOpen(false)}
                >
                  Ask on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {!catalogLoading && !categoryLoadError && searchMatches.length > 0 && (
              <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#edf2ef] px-2 pt-2 dark:border-slate-800">
                <p className="text-[11px] leading-4 text-[#68796e] dark:text-slate-400">
                  {catalogSource === 'snapshot' ? 'Saved list · confirm prices on WhatsApp.' : 'From the shop catalog.'}
                </p>
                <Link
                  to={`/products?search=${encodeURIComponent(search.trim())}`}
                  onClick={() => setSearchOpen(false)}
                  className="inline-flex flex-shrink-0 items-center gap-1 rounded-md text-xs font-bold text-[#0F5C45] hover:text-[#F28C28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] dark:text-emerald-200"
                >
                  See all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <motion.header
      initial={false}
      className={`sticky top-0 z-40 transition-shadow duration-300 ${scrolled ? 'shadow-[0_8px_24px_-18px_rgba(15,61,47,0.42)]' : ''}`}
    >
      <AnimatePresence initial={false}>
        {!scrolled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-[#0F5C45] text-white"
          >
            <div className="section-shell flex min-h-8 items-center justify-between gap-3 py-1">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] sm:text-[10px]">
                Everyday groceries for Zindiro
                {' '}
                <span className="handwritten-note ml-2 hidden text-base font-semibold normal-case tracking-normal text-[#F28C28] sm:inline sm:text-lg">
                  a little chaos, a lot of care
                </span>
              </p>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[9px] font-bold text-white transition hover:text-[#F28C28] sm:text-[10px]"
              >
                <MessageCircle className="h-3 w-3" />
                <span className="hidden sm:inline">WhatsApp the shop</span>
                <span>+250 794 018 454</span>
                <ArrowUpRight className="hidden h-3 w-3 sm:block" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="border-b border-[#e1ebe6] bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-[#101a16]/95">
        <div className="section-shell">
          <div className="flex items-center justify-between gap-3 py-2.5 sm:py-3">
            <Link to="/" className="flex min-w-0 flex-shrink-0 items-center rounded-lg">
              <img
                src={darkMode ? '/logo-dark.svg' : '/logo.svg'}
                alt="Boutique La Différence"
                className="h-10 w-auto max-w-[158px] object-contain sm:h-12 sm:max-w-[195px]"
              />
            </Link>

            <div className="hidden w-full max-w-sm md:block">{searchForm}</div>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `rounded-full px-3 py-2 text-xs font-bold transition ${isActive ? 'bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-900/40 dark:text-emerald-100' : 'text-[#52665f] hover:bg-[#fff3e5] hover:text-[#0B4536] dark:text-slate-300 dark:hover:bg-slate-900'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-2 lg:flex">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F28C28] px-3.5 py-2.5 text-[11px] font-extrabold text-[#15392f] transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce9e3] bg-white text-[#52665f] transition hover:border-[#F28C28] hover:text-[#0F5C45] dark:border-slate-700 dark:bg-[#14251e] dark:text-slate-300"
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              {cartButton}
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              {cartButton}
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce9e3] bg-white text-[#0F5C45] transition hover:border-[#F28C28] dark:border-slate-700 dark:bg-[#14251e] dark:text-white"
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={open}
              >
                {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="pb-2.5 md:hidden">{searchForm}</div>

          <div className="flex items-center gap-2 border-t border-[#edf2ef] py-2 dark:border-slate-800">
            <span className="hidden flex-shrink-0 items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#0F5C45] sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[#F28C28]" />
              The shelves
            </span>
            <nav
              aria-label="Product categories"
              className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <AnimatePresence initial={false}>
                {visibleCategories.map((category, index) => (
                  <motion.div
                    key={category}
                    initial={index > 2 ? { opacity: 0, y: -5 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.18, delay: index > 2 ? (index - 3) * 0.035 : 0 }}
                    className="flex-shrink-0"
                  >
                    <Link
                      to={`/products?category=${encodeURIComponent(category)}`}
                      className="category-shelf-link inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold sm:text-xs"
                    >
                      {category}
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
              {categoryLoadError && (
                <span role="status" className="flex-shrink-0 text-[10px] text-[#9b591d]">
                  {categoryLoadError}
                </span>
              )}
              {catalogSource === 'snapshot' && (
                <span role="status" className="flex-shrink-0 text-xs text-[#9b591d] dark:text-amber-300">
                  Saved catalog · confirm current prices and availability on WhatsApp.
                </span>
              )}
            </nav>
            {!scrolled && categories.length > 3 && (
              <span className="handwritten-note hidden flex-shrink-0 text-base font-bold text-[#d66e10] sm:block">
                more as you wander <ChevronDown className="inline h-3 w-3" />
              </span>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden border-b border-[#e1ebe6] bg-white shadow-lg lg:hidden dark:border-slate-800 dark:bg-[#101a16]"
          >
            <nav className="section-shell grid grid-cols-2 gap-2 py-3" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `rounded-2xl px-4 py-3 text-sm font-semibold transition ${isActive ? 'bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-900/40 dark:text-emerald-100' : 'bg-[#f7faf8] text-[#445c53] dark:bg-slate-900 dark:text-slate-200'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={() => {
                  onToggleDarkMode();
                  setOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#f7faf8] px-4 py-3 text-sm font-semibold text-[#445c53] dark:bg-slate-900 dark:text-slate-200"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {darkMode ? 'Use light theme' : 'Use dark theme'}
              </button>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F28C28] px-4 py-3 text-sm font-bold text-[#15392f]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp the shop
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
