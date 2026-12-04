import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowDown, ArrowUpRight, ChevronDown, Grid2X2, ImageOff, LayoutGrid, List, Plus, Rows3, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useCart } from '../context/CartContext.jsx';
import { InteractiveProductCard } from '../components/products/InteractiveProductCard.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { normalizeSearchText } from '../utils/productSearch.js';
import { compareProductPrices, formatProductPrice as formatPrice, hasProductPrice } from '../utils/productPrice.js';
import { playHaptic } from '../utils/audioHaptics.js';
import { useTextMotion } from '../utils/useTextMotion.js';
import { isLowPower, refreshMotion } from '../utils/motion.js';
import { useProductMotion } from '../utils/useProductMotion.js';
import '../styles/catalog.css';

gsap.registerPlugin(ScrollTrigger, Flip);
const CATALOG_VIEW_KEY = 'bld-catalog-view';
const PRODUCTS_PER_PAGE = 24;
const VIEW_MODES = [
  { id: 'list', label: 'List', icon: List },
  { id: 'icon', label: 'Icon', icon: Grid2X2 },
  { id: 'big-icon', label: 'Big icon', icon: LayoutGrid },
  { id: 'detailed-list', label: 'Detailed list', icon: Rows3 }
];

function loadCatalogView() {
  try {
    const saved = window.localStorage.getItem(CATALOG_VIEW_KEY);
    return VIEW_MODES.some((mode) => mode.id === saved) ? saved : 'big-icon';
  } catch {
    return 'big-icon';
  }
}

function formatCatalogDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-RW', {
    dateStyle: 'medium',
    timeZone: 'Africa/Kigali'
  }).format(date);
}

function FollowQuickViewImage({ src, alt, onError, reducedMotion }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 180, damping: 19, mass: .65 });
  const springY = useSpring(y, { stiffness: 180, damping: 19, mass: .65 });

  const follow = (event) => {
    if (reducedMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - bounds.left) / bounds.width - .5) * 22);
    y.set(((event.clientY - bounds.top) / bounds.height - .5) * 22);
  };

  const reset = () => { x.set(0); y.set(0); };

  return (
    <div className="flex h-full w-full items-center justify-center" onMouseMove={follow} onMouseLeave={reset}>
      <motion.img src={src} alt={alt} style={{ x: springX, y: springY }} className="max-h-full w-full object-contain" onError={onError} />
    </div>
  );
}

export function ProductsPage() {
  const catalogRef = useRef(null);
  const layoutState = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [catalogSource, setCatalogSource] = useState('');
  const [catalogGeneratedAt, setCatalogGeneratedAt] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => normalizeSearchText(searchParams.get('search')));
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState(() => searchParams.getAll('category').map(normalizeSearchText));
  const [brandSearch, setBrandSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [quickViewImageSrc, setQuickViewImageSrc] = useState('');
  const [addedId, setAddedId] = useState(null);
  const [viewMode, setViewMode] = useState(loadCatalogView);
  const [visibleLimit, setVisibleLimit] = useState(PRODUCTS_PER_PAGE);
  const lastUrlFilters = useRef({ search: searchParams.get('search') || '', categories: searchParams.getAll('category').join('\u0000') });
  const { addItem } = useCart();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let mounted = true;
    loadProductCatalog()
      .then(({ products: catalogProducts, source, generatedAt }) => {
        if (!mounted) return;
        setProducts(catalogProducts);
        setCatalogSource(source);
        setCatalogGeneratedAt(generatedAt || '');
      })
      .catch((loadError) => { if (mounted) setError(loadError.message || 'Unable to load products.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(normalizeSearchText(search)), 180);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const query = searchParams.get('search') || '';
    const categoriesFromUrl = searchParams.getAll('category');
    const categoryKey = categoriesFromUrl.join('\u0000');
    if (query !== lastUrlFilters.current.search) {
      setSearch(query);
      setDebouncedSearch(normalizeSearchText(query));
    }
    if (categoryKey !== lastUrlFilters.current.categories) setSelectedCategories(categoriesFromUrl.map(normalizeSearchText));
    lastUrlFilters.current = { search: query, categories: categoryKey };
  }, [searchParams]);

  useEffect(() => {
    setQuickViewImageSrc(quickViewProduct?.imageUrl || quickViewProduct?.imageFallbackUrl || '');
  }, [quickViewProduct?.imageFallbackUrl, quickViewProduct?.imageUrl]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CATALOG_VIEW_KEY, viewMode);
    } catch {
      /* The view still works for this session when browser storage is unavailable. */
    }
  }, [viewMode]);

  const categories = useMemo(() => {
    const options = new Map();
    products.forEach((product) => {
      if (!product.category) return;
      const key = normalizeSearchText(product.category);
      const existing = options.get(key);
      options.set(key, { value: key, label: existing?.label || String(product.category).trim(), count: (existing?.count || 0) + 1 });
    });
    return Array.from(options.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [products]);

  const companies = useMemo(() => {
    const options = new Map();
    products.forEach((product) => {
      if (!product.company) return;
      const key = normalizeSearchText(product.company);
      const existing = options.get(key);
      options.set(key, { value: key, label: existing?.label || String(product.company).trim(), count: (existing?.count || 0) + 1 });
    });
    return Array.from(options.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [products]);

  const filteredCompanies = useMemo(() => {
    const query = normalizeSearchText(brandSearch);
    return query ? companies.filter((company) => normalizeSearchText(company.label).includes(query)) : companies;
  }, [companies, brandSearch]);

  const visibleProducts = useMemo(() => {
    const terms = debouncedSearch.split(/\s+/).filter(Boolean);
    let result = products.filter((product) => {
      const price = Number(product.price);
      const searchable = normalizeSearchText(`${product.name || ''} ${product.company || ''} ${product.category || ''} ${product.size || ''} ${(product.aliases || []).join(' ')}`);
      return (!selectedCategories.length || selectedCategories.includes(normalizeSearchText(product.category)))
        && (!selectedCompanies.length || selectedCompanies.includes(normalizeSearchText(product.company)))
        && terms.every((term) => searchable.includes(term))
        && (minPrice === '' || (hasProductPrice(product.price) && price >= Number(minPrice)))
        && (maxPrice === '' || (hasProductPrice(product.price) && price <= Number(maxPrice)));
    });
    if (sortBy.startsWith('price-')) result = [...result].sort((a, b) => compareProductPrices(a, b, sortBy === 'price-asc' ? 1 : -1));
    if (sortBy.startsWith('name-')) result = [...result].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')) * (sortBy === 'name-asc' ? 1 : -1));
    return result;
  }, [products, selectedCategories, selectedCompanies, debouncedSearch, minPrice, maxPrice, sortBy]);

  const displayedProducts = useMemo(
    () => visibleProducts.slice(0, visibleLimit),
    [visibleProducts, visibleLimit]
  );
  const heroProducts = useMemo(() => {
    const featured = ['BSC-076', 'DRK-064']
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean);
    return featured.length >= 2 ? featured : products.filter((product) => product.imageUrl).slice(0, 2);
  }, [products]);
  const catalogDateLabel = useMemo(() => formatCatalogDate(catalogGeneratedAt), [catalogGeneratedAt]);

  useTextMotion(catalogRef, loading);
  useProductMotion(catalogRef, `${viewMode}-${displayedProducts.map(product => product.id).join(',')}`);

  useLayoutEffect(() => {
    const state = layoutState.current;
    layoutState.current = null;
    if (!state || reducedMotion || isLowPower()) return undefined;
    const context = gsap.context(() => {
      Flip.from(state, { duration: 0.75, ease: 'power3.out', scale: true, simple: true,
        onComplete: refreshMotion, onInterrupt: refreshMotion });
    }, catalogRef);
    return () => context.revert();
  }, [viewMode, reducedMotion]);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;
      gsap.to('[data-catalog-hero-art]', {
        y: -38,
        ease: 'none',
        scrollTrigger: { trigger: '.catalog-hero', start: 'top top', end: 'bottom top', scrub: 1 }
      });
      refreshMotion();
    }, catalogRef);
    return () => media.revert();
  }, []);

  useEffect(() => {
    refreshMotion();
  }, [loading, products.length]);

  useEffect(() => {
    setVisibleLimit(PRODUCTS_PER_PAGE);
  }, [debouncedSearch, selectedCategories, selectedCompanies, minPrice, maxPrice, sortBy]);

  const activeFilterCount = selectedCategories.length + selectedCompanies.length + (minPrice !== '' ? 1 : 0) + (maxPrice !== '' ? 1 : 0) + (debouncedSearch ? 1 : 0);

  const clearAll = () => {
    setSearch(''); setSelectedCategories([]); setSelectedCompanies([]); setMinPrice(''); setMaxPrice(''); setBrandSearch(''); setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const clearSearch = () => {
    setSearch('');
    setSearchParams((current) => { const next = new URLSearchParams(current); next.delete('search'); return next; }, { replace: true });
  };

  const toggleCategory = (value) => {
    const next = selectedCategories.includes(value) ? selectedCategories.filter((item) => item !== value) : [...selectedCategories, value];
    setSelectedCategories(next);
    setSearchParams((current) => {
      const params = new URLSearchParams(current); params.delete('category'); next.forEach((category) => params.append('category', category)); return params;
    }, { replace: true });
  };

  const toggleCompany = (value) => setSelectedCompanies((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);

  const handleAddToCart = (product) => {
    playHaptic('pop');
    addItem({ id: product.id, name: product.name, imageUrl: product.imageUrl, imageFallbackUrl: product.imageFallbackUrl, price: product.price });
    setAddedId(product.id);
    window.setTimeout(() => setAddedId(null), 1200);
  };

  const handleQuickViewImageError = () => {
    if (quickViewProduct?.imageFallbackUrl && quickViewImageSrc !== quickViewProduct.imageFallbackUrl) setQuickViewImageSrc(quickViewProduct.imageFallbackUrl);
    else setQuickViewImageSrc('');
  };

  return (
    <div ref={catalogRef} className="catalog-page">
      <header className="catalog-hero" aria-labelledby="catalog-heading">
        <div className="catalog-wrap catalog-hero-inner">
          <div className="catalog-hero-copy" data-catalog-hero-copy>
            <p className="catalog-kicker"><span className="catalog-status-dot" /> THE EVERYDAY EDIT / FULL CATALOG</p>
            <h1 id="catalog-heading">Good things.<br /><em>All in one place.</em></h1>
            <p className="catalog-hero-description">The little pleasures, the everyday essentials, and the next thing you didn’t know you needed. Find your kind of good.</p>
            <div className="catalog-hero-actions">
              <a href="#catalog-shelves" className="catalog-button">Explore the shelves <ArrowDown size={17} /></a>
              <span>{loading ? 'Stocking the shelves…' : `${products.length.toLocaleString()} things to discover`}</span>
            </div>
            <div className="catalog-hero-foot"><span><Sparkles size={14} /> A LOCAL SHOP. A FRESH PERSPECTIVE.</span><span>GOOD TASTE. GREAT COMPANY.</span></div>
          </div>
          <div className="catalog-hero-art" data-catalog-hero-art role="group" aria-label="Featured products">
            <div className="catalog-art-orbit" aria-hidden="true"><i /><i /></div>
            {heroProducts.map((product, index) => (
              <button
                type="button"
                key={product.id}
                className={`catalog-art-product catalog-art-product--${index === 0 ? 'back' : 'front'}`}
                onClick={() => setQuickViewProduct(product)}
                aria-label={`View ${product.name}`}
              >
                <span>{index === 0 ? 'A LITTLE SOMETHING' : 'A NEW FAVORITE'}</span>
                <PixelProductImage product={product} eager />
                <strong>{product.name}</strong>
                <ArrowUpRight size={17} />
              </button>
            ))}
            <span className="catalog-art-sticker"><Sparkles size={20} />LOCAL ROOTS.<br />FRESH FINDS.</span>
          </div>
        </div>
        <div className="catalog-wrap catalog-hero-bottom"><span>YOUR NEIGHBORHOOD. A NEW ENERGY.</span><a href="#catalog-shelves">SCROLL TO DISCOVER <ArrowDown size={15} /></a></div>
      </header>

      <div className="catalog-ticker" aria-hidden="true"><div>SNACKS WITH PERSONALITY <span>✳</span> SIPS WITH A TWIST <span>✳</span> EVERYDAY, ELEVATED <span>✳</span> YOUR LOCAL FAVORITES <span>✳</span> SNACKS WITH PERSONALITY <span>✳</span> SIPS WITH A TWIST <span>✳</span> EVERYDAY, ELEVATED <span>✳</span></div></div>

      <div className="catalog-wrap catalog-content" id="catalog-shelves">
      <section className="catalog-tools" aria-label="Product search and filters" data-motion-reveal>
        <div className="catalog-tools-heading"><div><p className="catalog-section-kicker">01 / FIND YOUR EVERYDAY</p><h2>Follow your craving.</h2></div><p>Search a favorite, explore an aisle,<br />or let a good find surprise you.</p></div>
        <div className="catalog-filter-shell">
          <div className="flex gap-2">
            <label             className="floating-field catalog-search-field min-w-0 flex-1">
              <Search className="field-icon h-4 w-4" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder=" " className="peer" />
              <span>Search product, brand, or aisle</span>
              {search && <button type="button" onClick={clearSearch} className="morph-control absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-[color:var(--text-soft)]" aria-label="Clear search"><X className="h-4 w-4" /></button>}
            </label>
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: .92 }}
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="product-filter-panel"
              aria-label={filtersOpen ? 'Close catalog filters' : 'Refine catalog filters'}
              className={`catalog-refine morph-control inline-flex min-w-12 items-center justify-center gap-2 rounded-2xl px-3 text-xs font-black sm:px-5 ${filtersOpen || activeFilterCount ? 'is-active' : ''}`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Refine</span>
              {activeFilterCount > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--sky)] px-1 text-[10px] text-[color:var(--text-on-accent)]">{activeFilterCount}</span>}
            </motion.button>
          </div>

          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div id="product-filter-panel" initial={reducedMotion ? false : { clipPath: 'inset(0 0 100% 0)', opacity: 0 }} animate={{ clipPath: 'inset(0 0 0% 0)', opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : .3, ease: [.22, 1, .36, 1] }} className="overflow-hidden">
                <div className="catalog-filter-content mt-4 grid gap-5 border-t border-[color:var(--line)] pt-4 lg:grid-cols-[1fr_1fr_.8fr]">
                  <fieldset className="catalog-filter-group">
                    <legend className="eyebrow mb-3 text-[color:var(--text-soft)]">Aisles</legend>
                    <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                      {categories.map((category, index) => <motion.button key={category.value} type="button" aria-pressed={selectedCategories.includes(category.value)} onClick={() => toggleCategory(category.value)} initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileTap={reducedMotion ? undefined : { scale: .96 }} transition={{ duration: reducedMotion ? 0 : .22, delay: reducedMotion ? 0 : Math.min(index * .018, .2) }} className={`catalog-category-chip morph-control rounded-full border px-3 py-2 text-[10px] font-bold ${selectedCategories.includes(category.value) ? 'is-selected' : ''}`}>{category.label} <span>{category.count}</span></motion.button>)}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="eyebrow mb-3 text-[color:var(--text-soft)]">Brands</legend>
                    {companies.length > 8 && <label className="floating-field mb-2"><input value={brandSearch} onChange={(event) => setBrandSearch(event.target.value)} placeholder=" " /><span>Find a brand</span></label>}
                    <div className="grid max-h-32 grid-cols-2 gap-1 overflow-y-auto">
                      {filteredCompanies.map((company) => <label key={company.value} className="flex cursor-pointer items-center gap-2 rounded-xl p-2 text-[11px] text-[color:var(--text)] hover:bg-[color:var(--surface)]"><input type="checkbox" checked={selectedCompanies.includes(company.value)} onChange={() => toggleCompany(company.value)} className="h-4 w-4 accent-[color:var(--ink)]" /><span className="min-w-0 flex-1 truncate">{company.label}</span></label>)}
                    </div>
                  </fieldset>

                  <fieldset className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                    <legend className="eyebrow mb-3 text-[color:var(--text-soft)]">Order and price</legend>
                    <label className="floating-field"><select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="appearance-none px-4"><option value="featured">Featured first</option><option value="price-asc">Lowest price</option><option value="price-desc">Highest price</option><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option></select><ChevronDown className="pointer-events-none absolute right-3 top-4 h-4 w-4" /></label>
                    <label className="floating-field"><input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder=" " /><span>Minimum RWF</span></label>
                    <label className="floating-field"><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder=" " /><span>Maximum RWF</span></label>
                  </fieldset>
                </div>
                {activeFilterCount > 0 && <button type="button" onClick={clearAll} className="morph-control mt-4 text-xs font-black text-[color:var(--text)]">Clear every filter</button>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <div className="catalog-toolbar mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" data-motion-reveal>
        <p className="text-sm text-[color:var(--text-soft)]" aria-live="polite">{loading ? 'Looking through the shelves…' : <><strong data-count={visibleProducts.length} className="text-[color:var(--text)]">{visibleProducts.length}</strong> {visibleProducts.length === 1 ? 'product' : 'products'}</>}</p>
        <div className="flex items-center gap-2">
          {catalogSource === 'snapshot' && !loading && (
            <p className="mr-auto hidden text-[10px] font-bold text-[color:var(--text-soft)] lg:block">
              {catalogDateLabel ? `Catalog updated ${catalogDateLabel}` : 'Saved catalog'} · availability confirmed in chat
            </p>
          )}
          <div className="inline-flex rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-1" role="radiogroup" aria-label="Catalog view">
            {VIEW_MODES.map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={label}
                  onClick={() => {
                    playHaptic('click');
                    if (!reducedMotion && !isLowPower()) layoutState.current = Flip.getState(catalogRef.current.querySelectorAll('[data-flip-id]'));
                    setViewMode(id);
                  }}
                  className={`morph-control inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[10px] font-black sm:px-3 ${active ? 'bg-[color:var(--ink)] text-white' : 'text-[color:var(--text-soft)] hover:text-[color:var(--text)]'}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className={active ? 'hidden md:inline' : 'sr-only'}>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading && <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="catalog-skeleton aspect-[3/4] animate-pulse rounded-[1.5rem] bg-[color:var(--surface)]" />)}</div>}
      {!loading && error && <p role="alert" className="mt-8 rounded-2xl border border-[color:var(--line)] p-5 text-sm text-[color:var(--text)]">{error}</p>}

      {!loading && !error && visibleProducts.length > 0 && (
        <div
          className={`catalog-product-grid mt-6 grid ${viewMode === 'list' ? 'grid-cols-1 gap-2' : viewMode === 'detailed-list' ? 'grid-cols-1 gap-4' : viewMode === 'icon' ? 'grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6' : 'grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5'}`}
        >
          {displayedProducts.map((product, index) => <InteractiveProductCard key={product.id || product.name} product={product} index={index} view={viewMode} isAdded={addedId === product.id} onQuickView={() => setQuickViewProduct(product)} onAddToCart={() => handleAddToCart(product)} />)}
        </div>
      )}

      {!loading && !error && displayedProducts.length > 0 && (
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-bold text-[color:var(--text-soft)]" aria-live="polite">
            Showing {displayedProducts.length} of {visibleProducts.length} products
          </p>
          {displayedProducts.length < visibleProducts.length && (
            <button
              type="button"
              onClick={() => {
                playHaptic('click');
                setVisibleLimit((current) => Math.min(current + PRODUCTS_PER_PAGE, visibleProducts.length));
              }}
              className="morph-control rounded-full border border-[color:var(--line)] bg-[color:var(--surface)] px-6 py-3 text-xs font-black text-[color:var(--text)]"
            >
              Show {Math.min(PRODUCTS_PER_PAGE, visibleProducts.length - displayedProducts.length)} more
            </button>
          )}
        </div>
      )}

      {!loading && !error && visibleProducts.length === 0 && (
        <div className="catalog-empty mt-8 rounded-[1.75rem] border border-[color:var(--line)] bg-[color:var(--surface)] px-6 py-14 text-center">
          <Search className="mx-auto h-8 w-8 text-[color:var(--text-soft)]" />
          <h2 className="mt-4 text-2xl font-black text-[color:var(--text)]">Nothing on this shelf yet</h2>
          <button type="button" onClick={clearAll} className="btn-primary mt-5">Reset the catalog</button>
        </div>
      )}
      </div>

      <AnimatePresence>
        {quickViewProduct && (
          <motion.div className="focus-backdrop fixed inset-0 z-50 flex items-center justify-center px-4 py-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickViewProduct(null)}>
            <motion.div role="dialog" aria-modal="true" aria-label={`${quickViewProduct.name} details`} initial={reducedMotion ? false : { opacity: 0, y: 24, scale: .94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: .96 }} transition={{ type: 'spring', stiffness: 330, damping: 30 }} className="relative w-full max-w-2xl overflow-hidden rounded-[28px] border border-[color:var(--line)] bg-[color:var(--bg-card)] shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <button type="button" onClick={() => setQuickViewProduct(null)} className="morph-control icon-control absolute right-3 top-3 z-10" aria-label="Close product details"><X className="h-4 w-4" /></button>
              <div className="grid md:grid-cols-2">
                <div className="flex aspect-square items-center justify-center bg-[color:var(--surface)] p-6 md:aspect-auto md:min-h-[360px]">
                  {quickViewImageSrc ? <FollowQuickViewImage src={quickViewImageSrc} alt={quickViewProduct.imageAlt || quickViewProduct.name} onError={handleQuickViewImageError} reducedMotion={reducedMotion} /> : <span className="flex flex-col items-center gap-2 text-xs text-[color:var(--text-soft)]"><ImageOff className="h-8 w-8" />Image unavailable</span>}
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-9">
                  <p className="eyebrow text-[color:var(--brand)]">{quickViewProduct.category || 'From our shelves'}</p>
                  <h2 className="mt-3 text-3xl font-black leading-tight text-[color:var(--text)]">{quickViewProduct.name}</h2>
                  {quickViewProduct.company && <p className="mt-3 text-sm text-[color:var(--text-soft)]">{quickViewProduct.company}</p>}
                  {quickViewProduct.size && <p className="mt-2 text-xs text-[color:var(--text-soft)]">{quickViewProduct.size}</p>}
                  {quickViewProduct.imageStatus === 'representative' && <p className="mt-2 text-xs text-[color:var(--text-soft)]">Example pack shown. Confirm pack size and variant in chat.</p>}
                  <p className="mt-6 text-2xl font-black text-[color:var(--text)]">{formatPrice(quickViewProduct.price)}</p>
                  <motion.button type="button" whileTap={reducedMotion ? undefined : { scale: .94 }} onClick={() => { handleAddToCart(quickViewProduct); setQuickViewProduct(null); }} className="morph-control mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[color:var(--ink)] px-5 py-3 text-sm font-black text-white"><Plus className="h-4 w-4" />Add to basket</motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
