import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  Maximize2,
  Menu,
  MessageCircle,
  Moon,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Store,
  Sun,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '../../context/CartContext.jsx';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { normalizeSearchText } from '../../utils/productSearch.js';
import { isSoundEnabled, toggleSound, playHaptic } from '../../utils/audioHaptics.js';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'The Shelves', to: '/products', hasCanopy: true },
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

const CATEGORY_META = {
  'biscuits, snacks & confectionery': { icon: '🍪', badge: 'Crunchy' },
  'drinks & beverages': { icon: '🧃', badge: 'Chilled' },
  'spreads, sauces & pantry': { icon: '🍯', badge: 'Kitchen' },
  'tea, coffee & hot beverages': { icon: '☕', badge: 'Rwandan' },
  'infant & baby care': { icon: '👶', badge: 'Gentle' },
  'cereals & staples': { icon: '🌾', badge: 'Daily' },
  'personal & hygiene care': { icon: '🧼', badge: 'Care' }
};

const WHATSAPP_URL = 'https://wa.me/250794018454';

export function Navbar({ darkMode, onToggleDarkMode, onOpenCart }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [canopyOpen, setCanopyOpen] = useState(false);
  const [hoveredTab, setHoveredTab] = useState(null);
  
  // Search state
  const [search, setSearch] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchProducts, setSearchProducts] = useState([]);
  const [addedSearchProductId, setAddedSearchProductId] = useState(null);
  const [quickAddMessage, setQuickAddMessage] = useState('');
  const [shopCategories, setShopCategories] = useState([]);
  const [catalogSource, setCatalogSource] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState('');
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  const { totalItems, totalPrice, addItem } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const searchInputRef = useRef(null);
  const canopyTimerRef = useRef(null);
  const navContainerRef = useRef(null);
  const tabRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ width: 0, left: 0, opacity: 0 });

  // Scroll listener for Dynamic Island & Progress (throttled with rAF)
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const top = window.scrollY;
          const docHeight = document.documentElement.scrollHeight - window.innerHeight;
          const progress = docHeight > 0 ? Math.min(100, Math.round((top / docHeight) * 100)) : 0;
          setScrollProgress(progress);
          setScrolled(top > 130);
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close drawers on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchModalOpen(false);
    setCanopyOpen(false);
    setHoveredTab(null);
    setPillStyle((prev) => ({ ...prev, opacity: 0 }));
  }, [location.pathname]);

  // Load product inventory
  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products, source }) => {
        const categories = Array.from(
          new Map(
            products
              .filter((p) => p.category)
              .map((p) => [String(p.category).toLowerCase().trim(), p.category])
          ).values()
        );
        if (active) {
          setShopCategories(categories);
          setSearchProducts(products);
          setCatalogSource(source);
        }
      })
      .catch((err) => {
        console.error('Unable to load shop catalog.', err);
        if (active) setCategoryLoadError('Some shelves are currently resting.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => (shopCategories.length ? shopCategories : DEFAULT_CATEGORIES),
    [shopCategories]
  );

  // Spotlight search matches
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
      .sort((a, b) => {
        const aName = normalizeSearchText(a.name);
        const bName = normalizeSearchText(b.name);
        const aRank = aName === normalizedSearch ? 0 : aName.startsWith(normalizedSearch) ? 1 : 2;
        const bRank = bName === normalizedSearch ? 0 : bName.startsWith(normalizedSearch) ? 1 : 2;
        return aRank - bRank;
      });
  }, [normalizedSearch, searchProducts]);

  // Featured spotlight product for the Canopy
  const featuredPick = useMemo(() => {
    if (!searchProducts.length) return null;
    return searchProducts.find((p) => p.imageUrl && Number(p.price) > 0) || searchProducts[0];
  }, [searchProducts]);

  // Quick Add handler
  const handleQuickAdd = (product) => {
    const productId = product.id ?? product.sku ?? product.name;
    addItem({ ...product, id: productId });
    playHaptic('pop');
    setAddedSearchProductId(productId);
    setQuickAddMessage(`${product.name} added to your basket.`);
    setTimeout(() => setAddedSearchProductId(null), 1800);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = search.trim();
    playHaptic('pop');
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : '/products');
    setSearchModalOpen(false);
  };

  // Keyboard shortcut listener (⌘K or / opens search, Esc closes)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        playHaptic('pop');
        setSearchModalOpen((prev) => !prev);
      }
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        playHaptic('pop');
        setSearchModalOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setCanopyOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto focus search input when modal opens
  useEffect(() => {
    if (searchModalOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  }, [searchModalOpen]);

  // Gliding Spring Pill calculation
  const handleTabEnter = (to, hasCanopy) => {
    clearTimeout(canopyTimerRef.current);
    playHaptic('click');
    setHoveredTab(to);
    if (hasCanopy) {
      setCanopyOpen(true);
    } else {
      setCanopyOpen(false);
    }

    const tabEl = tabRefs.current[to];
    const parentEl = navContainerRef.current;
    if (tabEl && parentEl) {
      const tabRect = tabEl.getBoundingClientRect();
      const parentRect = parentEl.getBoundingClientRect();
      setPillStyle({
        width: tabRect.width,
        left: tabRect.left - parentRect.left,
        opacity: 1
      });
    }
  };

  const handleNavLeave = () => {
    canopyTimerRef.current = setTimeout(() => {
      setCanopyOpen(false);
      setHoveredTab(null);
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }, 220);
  };

  return (
    <>
      {/* =================================================================== */}
      {/* 1. TOP ANNOUNCEMENT & ZINDIRO LOCAL BEACON RIBBON                   */}
      {/* =================================================================== */}
      <AnimatePresence>
        {!scrolled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-b border-[#0B4536]/30 bg-gradient-to-r from-[#0B4536] via-[#0F5C45] to-[#146b52] text-white selection:bg-[#F28C28]/40"
          >
            <div className="section-shell flex min-h-[34px] items-center justify-between gap-4 py-1.5 text-[11px]">
              
              {/* Local Market Status Beacon */}
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400"></span>
                </span>
                <span className="font-extrabold uppercase tracking-[0.14em] text-emerald-100">
                  Open in Zindiro
                </span>
                <span className="hidden text-emerald-300/80 sm:inline">&bull;</span>
                <span className="hidden font-medium text-emerald-200 sm:inline">
                  Everyday pantry essentials &bull; 30m neighborhood delivery
                </span>
              </div>

              {/* Direct Concierge WhatsApp Hotline */}
              <div className="flex items-center gap-3">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-bold text-white transition hover:bg-[#F28C28] hover:text-[#15392f]"
                  title="Chat directly with our shopkeepers in Zindiro"
                >
                  <MessageCircle className="h-3 w-3 text-emerald-300 group-hover:text-[#15392f]" />
                  <span>WhatsApp Hotline</span>
                  <span className="font-mono text-[10px] text-emerald-200 group-hover:text-[#15392f]">+250 794 018 454</span>
                  <ArrowUpRight className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                </a>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================== */}
      {/* 2. THE ARTISAN CANOPY NAVBAR (DESKTOP & MAIN VIEW)                  */}
      {/* =================================================================== */}
      <motion.header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled && !islandExpanded
            ? '-translate-y-8 pointer-events-none opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="border-b border-[#0F5C45]/10 bg-white/90 backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-[#0c1612]/92 shadow-[0_12px_32px_-20px_rgba(15,92,69,0.12)]">
          <div className="section-shell">
            <div className="flex items-center justify-between gap-3 py-2.5 sm:py-3 relative">
              
              {/* CLUSTER 1: IDENTITY & STORE EMBLEM */}
              <div className="flex items-center gap-3">
                <Link
                  to="/"
                  className="group flex min-w-0 flex-shrink-0 items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]"
                  aria-label="Boutique La Différence Home"
                >
                  <img
                    src={darkMode ? '/logo-dark.svg' : '/logo.svg'}
                    alt="Boutique La Différence"
                    className="h-10 w-auto max-w-[155px] object-contain sm:h-11 sm:max-w-[185px] transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </Link>

                {/* Local Branch Chip */}
                <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#E9F3EF]/60 border border-[#0F5C45]/15 text-[#0F5C45] dark:bg-emerald-950/40 dark:border-emerald-800/40 dark:text-emerald-200 text-[10px] font-bold">
                  <MapPin className="w-3 h-3 text-[#F28C28]" />
                  <span>Zindiro &bull; Kigali</span>
                </div>
              </div>

              {/* CLUSTER 2: KINETIC SEGMENTED NAVIGATOR (DESKTOP) */}
              <nav
                ref={navContainerRef}
                onMouseLeave={handleNavLeave}
                className="hidden lg:flex items-center relative rounded-full p-1 bg-[#F4F8F6] border border-[#0F5C45]/12 dark:bg-[#13241c] dark:border-white/10"
                aria-label="Main navigation"
              >
                {/* Gliding Spring Pill */}
                <div
                  style={{
                    width: `${pillStyle.width}px`,
                    transform: `translateX(${pillStyle.left}px)`,
                    opacity: pillStyle.opacity
                  }}
                  className="absolute top-1 bottom-1 left-0 rounded-full bg-white dark:bg-[#1c3328] shadow-sm border border-[#0F5C45]/10 dark:border-emerald-500/20 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />

                {navItems.map((item) => (
                  <div
                    key={item.to}
                    ref={(el) => (tabRefs.current[item.to] = el)}
                    onMouseEnter={() => handleTabEnter(item.to, item.hasCanopy)}
                    className="relative"
                  >
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          isActive
                            ? 'text-[#0F5C45] dark:text-emerald-300'
                            : 'text-[#4e645c] hover:text-[#0B4536] dark:text-slate-300 dark:hover:text-white'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      {item.hasCanopy && (
                        <ChevronDown
                          className={`w-3 h-3 text-[#F28C28] transition-transform duration-200 ${
                            canopyOpen ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </NavLink>
                  </div>
                ))}
              </nav>

              {/* CLUSTER 3: ARTISAN UTILITY & FAST ACTION FORGE */}
              <div className="flex items-center gap-2">
                
                {/* Fast Search Spotlight Trigger */}
                <button
                  type="button"
                  onClick={() => setSearchModalOpen(true)}
                  className="flex items-center gap-2 rounded-full border border-[#0F5C45]/15 bg-[#f7faf8] px-3.5 py-2 text-xs font-medium text-[#4e645c] shadow-sm transition hover:border-[#0F5C45] hover:bg-white hover:text-[#0B4536] dark:border-white/10 dark:bg-[#14251e] dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:bg-[#172b22] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]"
                  title="Search products (⌘K or /)"
                >
                  <Search className="h-3.5 w-3.5 text-[#0F5C45] group-hover:scale-110 transition-transform dark:text-emerald-400" />
                  <span className="hidden sm:inline">Find essentials...</span>
                  <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md bg-[#0F5C45]/10 px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#0F5C45] dark:bg-white/10 dark:text-emerald-300">
                    ⌘K
                  </kbd>
                </button>

                {/* Audio Haptic Feedback Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = toggleSound();
                    setSoundOn(next);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0F5C45]/15 bg-white text-[#4e645c] shadow-sm transition hover:border-[#F28C28] hover:text-[#0F5C45] dark:border-white/10 dark:bg-[#14251e] dark:text-slate-300 dark:hover:text-[#F28C28]"
                  aria-label={soundOn ? 'Mute tactile clicks' : 'Enable tactile clicks'}
                  title={soundOn ? 'Mute micro-haptics' : 'Enable micro-haptics'}
                >
                  {soundOn ? <Volume2 className="h-4 w-4 text-[#F28C28]" /> : <VolumeX className="h-4 w-4 opacity-50" />}
                </button>

                {/* Dark / Light Mode Switcher */}
                <button
                  type="button"
                  onClick={() => {
                    playHaptic('pop');
                    onToggleDarkMode();
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0F5C45]/15 bg-white text-[#4e645c] shadow-sm transition hover:border-[#F28C28] hover:text-[#0F5C45] dark:border-white/10 dark:bg-[#14251e] dark:text-slate-300 dark:hover:text-amber-300"
                  aria-label="Toggle visual theme"
                  title="Toggle theme"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                {/* WhatsApp Quick Order Button */}
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[#F28C28] px-3.5 py-2 text-xs font-bold text-[#15392f] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#ff9d3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C45]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>

                {/* The Tactile Basket (Cart) Button */}
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="relative inline-flex items-center gap-2 rounded-full border border-[#0F5C45]/20 bg-gradient-to-b from-white to-[#f4f8f6] px-3 py-2 text-xs font-extrabold text-[#0F5C45] shadow-sm transition hover:-translate-y-0.5 hover:border-[#0F5C45] hover:shadow-md dark:border-white/15 dark:from-[#172b22] dark:to-[#12211a] dark:text-emerald-200"
                  aria-label={`Open shopping basket${totalItems ? `, ${totalItems} items` : ''}`}
                >
                  <ShoppingCart className="h-4 w-4 text-[#0F5C45] dark:text-emerald-400" />
                  <span className="hidden sm:inline">Basket</span>
                  
                  {totalItems > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-[#F28C28] px-1.5 py-0.2 text-[10px] font-black text-[#15392f]">
                      <span>{totalItems > 99 ? '99+' : totalItems}</span>
                      {totalPrice > 0 && (
                        <span className="hidden xl:inline border-l border-[#15392f]/30 pl-1 font-mono">
                          {totalPrice.toLocaleString()} RWF
                        </span>
                      )}
                    </span>
                  )}
                </button>

                {/* Mobile Menu Hamburger */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0F5C45]/20 bg-white text-[#0F5C45] shadow-sm transition hover:border-[#F28C28] lg:hidden dark:border-white/10 dark:bg-[#14251e] dark:text-white"
                  aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>

              </div>

            </div>

            {/* HORIZONTAL SHELVES MICRO-STRIP */}
            <div className="flex items-center gap-2 border-t border-[#0F5C45]/8 py-2 dark:border-white/8">
              <span className="hidden flex-shrink-0 items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-[#0F5C45] sm:inline-flex dark:text-emerald-300">
                <Store className="h-3 w-3 text-[#F28C28]" />
                Fresh Shelves
              </span>

              <nav
                aria-label="Category shelves"
                className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {categories.map((category) => {
                  const meta = CATEGORY_META[category.toLowerCase().trim()] || { icon: '📦', badge: 'Shelf' };
                  return (
                    <Link
                      key={category}
                      to={`/products?category=${encodeURIComponent(category)}`}
                      className="category-shelf-link inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <span>{meta.icon}</span>
                      <span>{category}</span>
                    </Link>
                  );
                })}
              </nav>

              <Link
                to="/products"
                className="hidden xl:inline-flex items-center gap-1 text-[10px] font-bold text-[#0F5C45] hover:text-[#F28C28] dark:text-emerald-300 whitespace-nowrap"
              >
                All {searchProducts.length || 212}+ Products <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

          </div>
        </div>

        {/* ================================================================= */}
        {/* MORPHING SHELF CANOPY (HOVERING OVER "THE SHELVES")               */}
        {/* ================================================================= */}
        <AnimatePresence>
          {canopyOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => clearTimeout(canopyTimerRef.current)}
              onMouseLeave={handleNavLeave}
              className="absolute inset-x-0 top-full max-w-5xl mx-auto px-4 pt-2 hidden lg:block"
            >
              <div className="rounded-3xl border border-[#0F5C45]/15 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#0c1612]/95">
                
                {/* Header row */}
                <div className="flex items-center justify-between pb-4 border-b border-[#0F5C45]/10 dark:border-white/10 mb-5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-xl bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-950 dark:text-emerald-300">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300">
                        Explore Boutique Shelves
                      </h4>
                      <p className="text-[11px] text-[#53645f] dark:text-slate-400">
                        Carefully stocked grocery and household essentials in Zindiro, Kigali
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/products"
                    onClick={() => setCanopyOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C45] hover:text-[#F28C28] dark:text-emerald-300 transition-colors"
                  >
                    <span>Wander complete catalog</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Bento Grid Layout */}
                <div className="grid grid-cols-12 gap-5">
                  
                  {/* Category Aisles (8 cols) */}
                  <div className="col-span-8 grid grid-cols-2 gap-3">
                    {categories.slice(0, 6).map((cat) => {
                      const meta = CATEGORY_META[cat.toLowerCase().trim()] || { icon: '🛍️', badge: 'Fresh' };
                      return (
                        <Link
                          key={cat}
                          to={`/products?category=${encodeURIComponent(cat)}`}
                          onClick={() => setCanopyOpen(false)}
                          className="group flex items-start gap-3 p-3 rounded-2xl bg-[#F7FAF8] hover:bg-[#E9F3EF] border border-[#0F5C45]/8 hover:border-[#0F5C45]/25 transition-all dark:bg-[#13241c] dark:hover:bg-[#193226] dark:border-white/5"
                        >
                          <span className="text-2xl p-2 rounded-xl bg-white shadow-sm dark:bg-slate-800">
                            {meta.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#15392f] group-hover:text-[#0F5C45] transition-colors dark:text-white truncate">
                                {cat}
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold text-[#F28C28] uppercase tracking-wide">
                              {meta.badge} Shelf
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Featured Spotlight Card (4 cols) */}
                  <div className="col-span-4 rounded-2xl bg-gradient-to-br from-[#E9F3EF] to-[#f4f9f6] p-4 border border-[#0F5C45]/15 dark:from-[#13241c] dark:to-[#0f1d16] dark:border-emerald-800/30 flex flex-col justify-between">
                    <div>
                      <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#F28C28] bg-white px-2 py-0.5 rounded-full shadow-sm dark:bg-slate-800">
                        <Sparkles className="w-3 h-3" /> Pick of the Week
                      </div>

                      {featuredPick ? (
                        <div className="mt-3">
                          <h5 className="text-xs font-bold text-[#15392f] dark:text-white line-clamp-1">
                            {featuredPick.name}
                          </h5>
                          <p className="text-[11px] text-[#53645f] dark:text-slate-400 line-clamp-1 mt-0.5">
                            {[featuredPick.company, featuredPick.category].filter(Boolean).join(' · ')}
                          </p>
                          <div className="mt-2 text-sm font-black text-[#0F5C45] dark:text-emerald-300 font-mono">
                            {Number(featuredPick.price) > 0 ? `RWF ${Number(featuredPick.price).toLocaleString()}` : 'Ask for price'}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 text-xs text-slate-500">Fresh daily arrivals directly in Zindiro.</p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#0F5C45]/10 dark:border-white/10 flex items-center justify-between">
                      {featuredPick && (
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(featuredPick)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F5C45] text-white py-2 text-xs font-bold transition hover:bg-[#0B4536]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Basket</span>
                        </button>
                      )}
                    </div>
                  </div>

                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* =================================================================== */}
      {/* 3. SCROLL-AWARE MARKET DYNAMIC ISLAND (COLLAPSED FLOATING HUD)       */}
      {/* =================================================================== */}
      <aside
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
          scrolled && !islandExpanded
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-95 pointer-events-none'
        }`}
      >
        <div className="rounded-full py-1.5 px-3.5 flex items-center gap-3 bg-white/95 dark:bg-[#0c1612]/95 backdrop-blur-2xl border border-[#0F5C45]/20 dark:border-white/15 shadow-[0_16px_40px_-15px_rgba(15,92,69,0.35)]">
          
          {/* Radial Scroll Progress */}
          <div className="relative w-6 h-6 flex items-center justify-center">
            <svg className="w-6 h-6 -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-[#0F5C45] dark:text-emerald-400 transition-all duration-100"
                strokeDasharray={`${scrollProgress}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-[8px] font-mono font-bold text-[#0F5C45] dark:text-emerald-300">
              {scrollProgress}
            </span>
          </div>

          {/* Store Brand Monogram */}
          <Link to="/" className="flex items-center gap-1.5 text-xs font-black text-[#0F5C45] dark:text-emerald-200">
            <span className="p-1 rounded-md bg-[#0F5C45] text-white text-[10px] font-black">BLD</span>
            <span className="hidden sm:inline">Zindiro</span>
          </Link>

          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4f8f6] dark:bg-slate-800/80 text-xs text-[#53645f] dark:text-slate-300 hover:text-[#0F5C45] transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Find item</span>
          </button>

          {/* Live Basket Button */}
          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-full bg-[#0F5C45] px-3 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-[#0B4536]"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-300" />
            <span>{totalItems}</span>
            {totalPrice > 0 && (
              <span className="hidden sm:inline border-l border-white/20 pl-1 font-mono text-[10px]">
                {totalPrice.toLocaleString()} RWF
              </span>
            )}
          </button>

          {/* Quick HUD Actions */}
          <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2">
            <button
              type="button"
              onClick={() => {
                setIslandExpanded(true);
                setTimeout(() => setIslandExpanded(false), 3500);
              }}
              className="p-1 rounded-full text-slate-400 hover:text-[#0F5C45] dark:hover:text-white"
              title="Expand full navigation"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="p-1 rounded-full text-slate-400 hover:text-[#0F5C45] dark:hover:text-white"
              title="Back to top"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </aside>

      {/* =================================================================== */}
      {/* 4. FAST SPOTLIGHT SEARCH MODAL (⌘K / Click)                         */}
      {/* =================================================================== */}
      <AnimatePresence>
        {searchModalOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSearchModalOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#101a16] border border-[#0F5C45]/20 dark:border-white/15 shadow-2xl overflow-hidden"
              data-product-search
            >
              {/* Search Form Header */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center px-4 py-3.5 border-b border-[#0F5C45]/10 dark:border-white/10 gap-3"
              >
                <Search className="w-5 h-5 text-[#0F5C45] dark:text-emerald-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 400+ groceries, snacks, drinks, hygiene..."
                  className="w-full bg-transparent text-sm text-[#15392f] dark:text-white placeholder:text-slate-400 focus:outline-none"
                  autoComplete="off"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-block font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  ESC
                </kbd>
              </form>

              {/* Quick Results / Suggestions */}
              <div className="max-h-[min(65vh,440px)] overflow-y-auto p-3">
                {search.trim() ? (
                  <div>
                    <div className="flex items-center justify-between px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300">
                      <span>Shelf Results</span>
                      <span>{searchMatches.length} matches</span>
                    </div>

                    {searchMatches.length ? (
                      <ul className="space-y-1.5">
                        {searchMatches.slice(0, 5).map((product) => {
                          const productId = product.id ?? product.sku ?? product.name;
                          const wasAdded = addedSearchProductId === productId;
                          const img = product.imageUrl || product.imageFallbackUrl;

                          return (
                            <li
                              key={productId}
                              className="flex items-center gap-3 p-2 rounded-2xl hover:bg-[#F7FAF8] dark:hover:bg-slate-900 transition-colors border border-transparent hover:border-[#0F5C45]/10"
                            >
                              <div className="h-12 w-12 rounded-xl bg-[#f2f5ef] dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                                {img ? (
                                  <img
                                    src={img}
                                    alt=""
                                    className="h-full w-full object-contain p-1"
                                    onError={(e) => {
                                      if (product.imageFallbackUrl && e.currentTarget.dataset.fallback !== 'true') {
                                        e.currentTarget.dataset.fallback = 'true';
                                        e.currentTarget.src = product.imageFallbackUrl;
                                      } else {
                                        e.currentTarget.style.visibility = 'hidden';
                                      }
                                    }}
                                  />
                                ) : (
                                  <Package className="h-5 w-5 text-slate-400" />
                                )}
                              </div>

                              <Link
                                to={`/products?search=${encodeURIComponent(product.name || search.trim())}`}
                                onClick={() => setSearchModalOpen(false)}
                                className="min-w-0 flex-1"
                              >
                                <span className="block truncate text-sm font-bold text-[#15392f] dark:text-white">
                                  {product.name}
                                </span>
                                <span className="block truncate text-xs text-[#53645f] dark:text-slate-400">
                                  {[product.company, product.category].filter(Boolean).join(' · ')}
                                </span>
                              </Link>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span className="text-xs font-mono font-bold text-[#0F5C45] dark:text-emerald-300">
                                  {Number(product.price) > 0 ? `RWF ${Number(product.price).toLocaleString()}` : 'Ask price'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdd(product)}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                                    wasAdded
                                      ? 'bg-emerald-100 text-[#0F5C45] dark:bg-emerald-950 dark:text-emerald-200'
                                      : 'bg-[#F28C28] text-[#15392f] hover:bg-[#ff9d3e]'
                                  }`}
                                >
                                  {wasAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                                  <span>{wasAdded ? 'Added' : 'Add'}</span>
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <div className="p-6 text-center">
                        <p className="text-sm font-bold text-[#15392f] dark:text-white">
                          No direct match for “{search.trim()}”
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Our shopkeepers in Zindiro can check physical shelves right now:
                        </p>
                        <a
                          href={`${WHATSAPP_URL}?text=${encodeURIComponent(`Hi! Do you have ${search.trim()} at the shop?`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C45] bg-[#E9F3EF] px-3.5 py-2 rounded-full hover:text-[#F28C28] dark:bg-emerald-950 dark:text-emerald-300"
                          onClick={() => setSearchModalOpen(false)}
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#F28C28]" />
                          <span>Ask on WhatsApp (+250 794 018 454)</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300">
                      Popular Aisle Searches
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {categories.slice(0, 4).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSearch(cat);
                          }}
                          className="p-2.5 rounded-xl bg-[#F7FAF8] hover:bg-[#E9F3EF] dark:bg-slate-900 text-left text-xs font-semibold text-[#15392f] dark:text-slate-200 transition-colors flex items-center gap-2"
                        >
                          <Search className="w-3.5 h-3.5 text-[#F28C28]" />
                          <span className="truncate">{cat}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-3 border-t border-[#0F5C45]/10 dark:border-white/10 bg-[#f7faf8] dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>Press <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 rounded border">Enter</kbd> to view full catalog</span>
                <Link
                  to={search.trim() ? `/products?search=${encodeURIComponent(search.trim())}` : '/products'}
                  onClick={() => setSearchModalOpen(false)}
                  className="font-bold text-[#0F5C45] hover:text-[#F28C28] dark:text-emerald-300 flex items-center gap-1"
                >
                  See all products <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =================================================================== */}
      {/* 5. MOBILE EXPANDABLE MENU DRAWER                                    */}
      {/* =================================================================== */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-b border-[#0F5C45]/15 bg-white/95 backdrop-blur-2xl lg:hidden dark:border-white/10 dark:bg-[#0c1612]/95"
          >
            <div className="section-shell py-4 space-y-3">
              <nav className="grid grid-cols-2 gap-2" aria-label="Mobile navigation">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `rounded-2xl px-4 py-3 text-sm font-bold transition flex items-center justify-between ${
                        isActive
                          ? 'bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-[#F7FAF8] text-[#4e645c] dark:bg-slate-900 dark:text-slate-200'
                      }`
                    }
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                  </NavLink>
                ))}
              </nav>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#0F5C45]/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    onToggleDarkMode();
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F7FAF8] px-4 py-3 text-xs font-bold text-[#4e645c] dark:bg-slate-900 dark:text-slate-200"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
                </button>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F28C28] px-4 py-3 text-xs font-bold text-[#15392f]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Shop</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
