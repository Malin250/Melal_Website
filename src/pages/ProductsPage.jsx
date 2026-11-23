import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ImageOff,
  Plus,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { InteractiveProductCard } from '../components/products/InteractiveProductCard.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { normalizeSearchText } from '../utils/productSearch.js';
import { playHaptic } from '../utils/audioHaptics.js';

function formatPrice(value) {
  return `RWF ${Number(value).toLocaleString()}`;
}

const AISLE_LAYOUTS = [
  'lg:col-span-5 lg:row-span-2 lg:min-h-[300px]',
  'lg:col-span-3',
  'lg:col-span-4 lg:translate-y-2',
  'lg:col-span-3',
  'lg:col-span-4 lg:-translate-y-2',
  'lg:col-span-5',
  'lg:col-span-7 lg:col-start-6 lg:-translate-y-3'
];

const PRODUCT_CARD_OFFSETS = [
  'lg:pt-0',
  'lg:pt-6',
  'lg:pt-2',
  'lg:pt-7',
  'lg:pt-1',
  'lg:pt-4',
  'lg:pt-0'
];

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [catalogSource, setCatalogSource] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => normalizeSearchText(searchParams.get('search')));
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState(() => {
    return searchParams.getAll('category').map(normalizeSearchText);
  });
  const [brandSearch, setBrandSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [quickViewImageSrc, setQuickViewImageSrc] = useState('');
  const [addedId, setAddedId] = useState(null);
  const lastUrlFilters = useRef({
    search: searchParams.get('search') || '',
    categories: searchParams.getAll('category').join('\u0000')
  });
  const { addItem } = useCart();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let isMounted = true;
    async function loadProducts() {
      try {
        setLoading(true);
        setError('');
        const { products: catalogProducts, source } = await loadProductCatalog();
        if (isMounted) {
          setProducts(catalogProducts);
          setCatalogSource(source);
        }
      } catch (loadError) {
        if (isMounted) setError(loadError.message || 'Unable to load products.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadProducts();
    return () => { isMounted = false; };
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
    if (categoryKey !== lastUrlFilters.current.categories) {
      setSelectedCategories(categoriesFromUrl.map(normalizeSearchText));
    }
    lastUrlFilters.current = { search: query, categories: categoryKey };
  }, [searchParams]);

  useEffect(() => {
    setQuickViewImageSrc(quickViewProduct?.imageUrl || quickViewProduct?.imageFallbackUrl || '');
  }, [quickViewProduct?.imageFallbackUrl, quickViewProduct?.imageUrl]);

  const categories = useMemo(() => {
    const options = new Map();
    products.forEach((product) => {
      if (!product.category) return;
      const key = normalizeSearchText(product.category);
      const existing = options.get(key);
      options.set(key, {
        value: key,
        label: existing?.label || String(product.category).trim(),
        count: (existing?.count || 0) + 1,
        imageUrl: existing?.imageUrl || product.imageUrl,
        imageFallbackUrl: existing?.imageFallbackUrl || product.imageFallbackUrl
      });
    });
    return Array.from(options.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [products]);

  const companies = useMemo(() => {
    const options = new Map();
    products.forEach((product) => {
      if (!product.company) return;
      const key = normalizeSearchText(product.company);
      const existing = options.get(key);
      options.set(key, {
        value: key,
        label: existing?.label || String(product.company).trim(),
        count: (existing?.count || 0) + 1
      });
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
      const category = normalizeSearchText(product.category);
      const company = normalizeSearchText(product.company);
      const matchesCategory = !selectedCategories.length || selectedCategories.includes(category);
      const matchesCompany = !selectedCompanies.length || selectedCompanies.includes(company);
      const searchable = normalizeSearchText(`${product.name || ''} ${product.company || ''} ${product.category || ''}`);
      const matchesSearch = terms.every((term) => searchable.includes(term));
      const price = Number(product.price);
      const matchesMin = minPrice === '' || (Number.isFinite(price) && price >= Number(minPrice));
      const matchesMax = maxPrice === '' || (Number.isFinite(price) && price <= Number(maxPrice));
      return matchesCategory && matchesCompany && matchesSearch && matchesMin && matchesMax;
    });

    if (sortBy === 'price-asc' || sortBy === 'price-desc') {
      const direction = sortBy === 'price-asc' ? 1 : -1;
      result = [...result].sort((a, b) => (Number(a.price) - Number(b.price)) * direction);
    } else if (sortBy === 'name-asc' || sortBy === 'name-desc') {
      const direction = sortBy === 'name-asc' ? 1 : -1;
      result = [...result].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')) * direction);
    }
    return result;
  }, [products, selectedCategories, selectedCompanies, debouncedSearch, minPrice, maxPrice, sortBy]);

  const activeFilterCount = selectedCategories.length + selectedCompanies.length +
    (minPrice !== '' ? 1 : 0) + (maxPrice !== '' ? 1 : 0) + (debouncedSearch ? 1 : 0);

  const clearAll = () => {
    setSearch('');
    setSelectedCategories([]);
    setSelectedCompanies([]);
    setMinPrice('');
    setMaxPrice('');
    setBrandSearch('');
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const clearCategories = () => {
    setSelectedCategories([]);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('category');
      return next;
    }, { replace: true });
  };

  const clearSearch = () => {
    setSearch('');
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('search');
      return next;
    }, { replace: true });
  };

  const toggleCategory = (value) => {
    const next = selectedCategories.includes(value)
      ? selectedCategories.filter((item) => item !== value)
      : [...selectedCategories, value];
    setSelectedCategories(next);
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('category');
      next.forEach((category) => params.append('category', category));
      return params;
    }, { replace: true });
  };

  const toggleSelection = (value, current, setter) => {
    setter(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const handleAddToCart = (product) => {
    playHaptic('pop');
    addItem({
      id: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      imageFallbackUrl: product.imageFallbackUrl,
      price: product.price,
      costPrice: product.costPrice
    });
    setAddedId(product.id);
    window.setTimeout(() => setAddedId(null), 1200);
  };

  const handleQuickViewImageError = () => {
    if (quickViewProduct?.imageFallbackUrl && quickViewImageSrc !== quickViewProduct.imageFallbackUrl) {
      setQuickViewImageSrc(quickViewProduct.imageFallbackUrl);
    } else {
      setQuickViewImageSrc('');
    }
  };

  const removeCompany = (company) => setSelectedCompanies((current) => current.filter((item) => item !== company));

  return (
    <div className="pb-16">
      <header className="relative isolate overflow-hidden rounded-[2rem] bg-[#0B4536] px-5 py-7 text-white shadow-[0_26px_70px_-52px_rgba(20,50,34,0.8)] sm:px-8 sm:py-9 lg:px-10">
        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative grid gap-x-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
          <div>
            <div>
              <p className="eyebrow text-[#F28C28]">Boutique La Différence · Zindiro</p>
              <h1 className="mt-3 font-display text-4xl leading-[1.02] tracking-[-0.04em] sm:text-5xl">
                What are we <span className="text-[#F28C28]">looking for?</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/75 sm:text-base">
                Choose an aisle, find your favourites, and send your basket to us on WhatsApp.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between gap-4 rounded-[1.5rem] border border-white/15 bg-white/[0.08] p-4 shadow-lg backdrop-blur-sm sm:p-5 lg:mt-8 lg:min-h-[148px] lg:-rotate-1 lg:translate-x-3">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-50/70">A full neighborhood shelf</p>
              <p className="mt-1 font-display text-3xl leading-none text-white sm:text-4xl">
                {loading ? '…' : products.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-50/80">products to discover</p>
            </div>
            <span className="mb-1 rounded-full border border-white/20 bg-[#0B4536]/60 px-3 py-1.5 text-[11px] font-semibold text-white/90">
              {loading ? 'Loading shelves…' : catalogSource === 'snapshot' ? 'Saved catalog snapshot' : 'Updated catalog'}
            </span>
          </div>

          <div className="mt-7 lg:col-span-2">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-50/80">Start with an aisle</h2>
              {selectedCategories.length > 0 && (
                <button type="button" onClick={clearCategories} className="text-xs font-semibold text-[#e2d29d] underline-offset-4 hover:underline">
                  Show every aisle
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:auto-rows-[145px] lg:grid-cols-12">
              {categories.map((category, index) => {
                const active = selectedCategories.includes(category.value);
                return (
                  <button
                    key={category.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCategory(category.value)}
                    className={`group relative min-h-[140px] overflow-hidden rounded-2xl border bg-[#0F5C45] text-left transition duration-300 hover:-translate-y-0.5 sm:min-h-[146px] lg:min-h-[155px] ${AISLE_LAYOUTS[index % AISLE_LAYOUTS.length]} ${active ? 'border-[#F28C28] ring-2 ring-[#F28C28]/70' : 'border-white/20 hover:border-white/55'}`}
                  >
                    {category.imageUrl && (
                      <span className="absolute inset-y-0 right-0 w-[34%] overflow-hidden bg-[#f4f1e7]">
                        <img
                          src={category.imageUrl}
                          alt=""
                          className="h-full w-full object-contain p-2 transition duration-500 group-hover:scale-105 sm:p-3"
                          loading="lazy"
                          onError={(event) => {
                            if (category.imageFallbackUrl && event.currentTarget.getAttribute('src') !== category.imageFallbackUrl) {
                              event.currentTarget.src = category.imageFallbackUrl;
                            } else {
                              event.currentTarget.style.visibility = 'hidden';
                            }
                          }}
                        />
                      </span>
                    )}
                    <span className="absolute inset-y-0 left-0 w-[76%] bg-gradient-to-r from-[#0F5C45] via-[#0F5C45] to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[9px] font-semibold text-white/90 sm:left-4 sm:top-4 sm:px-2.5 sm:text-[10px]">
                      {category.count} items
                    </span>
                    <span className="absolute bottom-3 left-3 right-[22%] sm:bottom-4 sm:left-4 sm:right-[36%]">
                      <span className="line-clamp-3 block font-sans text-sm font-extrabold leading-tight text-white sm:line-clamp-none sm:font-display sm:text-2xl">{category.label}</span>
                      <span className="mt-1 inline-block text-[9px] font-bold uppercase tracking-[0.1em] text-[#F28C28] sm:text-[10px] sm:tracking-[0.13em]">
                        {active ? 'Aisle selected' : 'Explore aisle'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <section className="relative z-10 -mt-4 px-3 sm:px-5" aria-label="Product search and filters">
        <div className="rounded-[1.6rem] border border-[#e8e7df] bg-white p-3 shadow-[0_18px_45px_-32px_rgba(31,47,34,0.38)] sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="group flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl border border-[#e7e8e0] bg-[#fafaf7] px-4 transition focus-within:border-[#69876b] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#66856b]/10">
              <Search className="h-[18px] w-[18px] flex-shrink-0 text-[#70806f] transition group-focus-within:text-[#376446]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, brands, or categories"
                aria-label="Search products, brands, or categories"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#24362a] outline-none placeholder:text-[#939a90]"
              />
              {search && (
                <button type="button" onClick={clearSearch} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#738071] transition hover:bg-[#e9eee5] hover:text-[#253d2b]" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
              <kbd className="hidden rounded-md border border-[#e2e4dc] bg-white px-1.5 py-0.5 text-[10px] text-[#899087] sm:inline">Search</kbd>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="product-filter-panel"
                className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition sm:flex-none ${filtersOpen || activeFilterCount ? 'border-[#0F5C45] bg-[#0F5C45] text-white hover:bg-[#0F5C45]' : 'border-[#dfe4da] bg-white text-[#334638] hover:border-[#9bac98] hover:bg-[#f8faf6]'}`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] ${filtersOpen ? 'bg-white/20 text-white' : 'bg-[#e4ecdf] text-[#0F5C45]'}`}>{activeFilterCount}</span>}
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${filtersOpen ? 'rotate-180' : ''}`} />
              </button>
              <label className="relative flex min-h-12 flex-1 items-center sm:min-w-[205px] sm:flex-none">
                <span className="sr-only">Sort products</span>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="h-12 w-full appearance-none rounded-2xl border border-[#dfe4da] bg-white py-2 pl-4 pr-10 text-sm font-semibold text-[#334638] outline-none transition hover:border-[#9bac98] focus:border-[#69876b] focus:ring-4 focus:ring-[#66856b]/10">
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="name-asc">Name: A to Z</option>
                  <option value="name-desc">Name: Z to A</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-[#71806e]" />
              </label>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                id="product-filter-panel"
                key="filters"
                initial={{ height: 0, opacity: 0, y: reducedMotion ? 0 : -6 }}
                animate={{ height: 'auto', opacity: 1, y: 0 }}
                exit={{ height: 0, opacity: 0, y: reducedMotion ? 0 : -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-4 border-t border-[#eceee8] pt-4">
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1fr_1.4fr_0.8fr]">
                    <fieldset>
                      <legend className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#607060]">Category</legend>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((category) => {
                          const active = selectedCategories.includes(category.value);
                          return (
                            <button key={category.value} type="button" aria-pressed={active} onClick={() => toggleCategory(category.value)} className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold capitalize transition ${active ? 'border-[#0F5C45] bg-[#0F5C45] text-white' : 'border-[#e3e7df] bg-white text-[#526452] hover:border-[#9bac98] hover:bg-[#f7f9f5]'}`}>
                              {active && <Check className="h-3.5 w-3.5" />}
                              {category.label}
                              <span className={active ? 'text-white/70' : 'text-[#9aa397]'}>{category.count}</span>
                            </button>
                          );
                        })}
                        {!categories.length && <span className="text-xs text-[#8a9387]">Categories appear when inventory loads.</span>}
                      </div>
                    </fieldset>

                    <fieldset className="min-w-0">
                      <legend className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#607060]">Brand</legend>
                      {companies.length > 8 && (
                        <label className="mb-2 flex max-w-[220px] items-center gap-2 rounded-lg border border-[#e6e9e2] px-2.5 py-1.5 focus-within:border-[#69876b]">
                          <Search className="h-3.5 w-3.5 text-[#879184]" aria-hidden="true" />
                          <input value={brandSearch} onChange={(event) => setBrandSearch(event.target.value)} placeholder="Find a brand" aria-label="Find a brand" className="min-w-0 w-full bg-transparent text-xs outline-none placeholder:text-[#9aa397]" />
                        </label>
                      )}
                      <div className="grid max-h-40 grid-cols-1 gap-x-4 gap-y-1 overflow-y-auto pr-2 sm:grid-cols-2">
                        {filteredCompanies.map((company) => {
                          const active = selectedCompanies.includes(company.value);
                          return (
                            <label key={company.value} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#4d5c4e] transition hover:bg-[#f5f7f2]">
                              <input type="checkbox" checked={active} onChange={() => toggleSelection(company.value, selectedCompanies, setSelectedCompanies)} className="h-4 w-4 rounded border-[#c9d1c6] accent-[#0F5C45] focus:ring-[#0F5C45]" />
                              <span className="min-w-0 flex-1 truncate">{company.label}</span>
                              <span className="text-[#9aa397]">{company.count}</span>
                            </label>
                          );
                        })}
                        {!filteredCompanies.length && <p className="col-span-full py-2 text-xs text-[#858f83]">No brands match that search.</p>}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#607060]">Price range</legend>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="mb-1 block text-[11px] text-[#828b80]">Minimum</span>
                          <span className="flex items-center rounded-xl border border-[#e3e7df] bg-white px-3 focus-within:border-[#69876b] focus-within:ring-4 focus-within:ring-[#66856b]/10">
                            <span className="text-[10px] font-semibold text-[#889185]">RWF</span>
                            <input type="number" min="0" inputMode="numeric" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="0" aria-label="Minimum price in RWF" className="min-w-0 w-full bg-transparent px-2 py-2.5 text-sm text-[#354639] outline-none placeholder:text-[#a3aaa0]" />
                          </span>
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-[11px] text-[#828b80]">Maximum</span>
                          <span className="flex items-center rounded-xl border border-[#e3e7df] bg-white px-3 focus-within:border-[#69876b] focus-within:ring-4 focus-within:ring-[#66856b]/10">
                            <span className="text-[10px] font-semibold text-[#889185]">RWF</span>
                            <input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any" aria-label="Maximum price in RWF" className="min-w-0 w-full bg-transparent px-2 py-2.5 text-sm text-[#354639] outline-none placeholder:text-[#a3aaa0]" />
                          </span>
                        </label>
                      </div>
                      {minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice) && <p className="mt-2 text-xs text-[#a44d32]">Minimum should be less than maximum.</p>}
                    </fieldset>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Quick Curated Filter Chips */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 text-xs [scrollbar-width:none]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300 shrink-0 mr-1">
              Quick Aisles:
            </span>
            {[
              { label: 'Under RWF 2,000', apply: () => { setMaxPrice('2000'); setMinPrice(''); } },
              { label: 'Drinks & Milk', apply: () => { setSelectedCategories(['drinks & beverages']); } },
              { label: 'Rwandan Coffee & Tea', apply: () => { setSelectedCategories(['tea, coffee & hot beverages']); } },
              { label: 'Biscuits & Snacks', apply: () => { setSelectedCategories(['biscuits, snacks & confectionery']); } },
              { label: 'Pantry & Staples', apply: () => { setSelectedCategories(['cereals & staples', 'spreads, sauces & pantry']); } }
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => {
                  playHaptic('click');
                  pill.apply();
                }}
                className="shrink-0 rounded-full border border-[#0F5C45]/15 bg-[#F4F8F6] dark:bg-slate-800 dark:border-white/10 dark:text-slate-200 px-3 py-1 font-semibold text-[#0F5C45] hover:bg-[#E9F3EF] hover:border-[#0F5C45] transition text-[11px]"
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#667166]" aria-live="polite">
            {loading ? 'Finding what is on the shelves…' : <><span className="font-bold text-[#293b2e]">{visibleProducts.length}</span> {visibleProducts.length === 1 ? 'product' : 'products'}{activeFilterCount ? ' found' : ' to explore'}</>}
          </p>
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {debouncedSearch && <button type="button" onClick={clearSearch} className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-3 py-1.5 text-xs font-medium text-[#465c49] hover:bg-[#e3e9de]">“{search.trim()}” <X className="h-3 w-3" /></button>}
              {selectedCategories.map((category) => {
                const label = categories.find((option) => option.value === category)?.label || category;
                return <button key={category} type="button" onClick={() => toggleCategory(category)} className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-3 py-1.5 text-xs font-medium capitalize text-[#465c49] hover:bg-[#e3e9de]">{label}<X className="h-3 w-3" /></button>;
              })}
              {selectedCompanies.map((company) => {
                const label = companies.find((option) => option.value === company)?.label || company;
                return <button key={company} type="button" onClick={() => removeCompany(company)} className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-3 py-1.5 text-xs font-medium text-[#465c49] hover:bg-[#e3e9de]">{label}<X className="h-3 w-3" /></button>;
              })}
              {(minPrice !== '' || maxPrice !== '') && <button type="button" onClick={() => { setMinPrice(''); setMaxPrice(''); }} className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-3 py-1.5 text-xs font-medium text-[#465c49] hover:bg-[#e3e9de]">{minPrice !== '' ? formatPrice(minPrice) : 'Any'} – {maxPrice !== '' ? formatPrice(maxPrice) : 'Any'}<X className="h-3 w-3" /></button>}
              <button type="button" onClick={clearAll} className="px-2 py-1.5 text-xs font-semibold text-[#0F5C45] underline-offset-4 hover:underline">Clear all</button>
            </div>
          )}
        </div>
      </section>

      {!loading && !error && catalogSource === 'snapshot' && (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          Showing the saved product list. The shop will confirm current prices and availability with you on WhatsApp.
        </p>
      )}

      {loading && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-[#e8e9e2] bg-white"><div className="aspect-square animate-pulse bg-[#f0f1eb]" /><div className="space-y-3 p-4"><div className="h-3 w-3/4 animate-pulse rounded bg-[#f0f1eb]" /><div className="h-3 w-1/3 animate-pulse rounded bg-[#f0f1eb]" /></div></div>)}
        </div>
      )}

      {!loading && error && <div role="alert" className="mt-8 rounded-2xl border border-[#edc7bd] bg-[#fff5f1] px-5 py-4 text-sm text-[#934d3b]">{error}</div>}

      {!loading && !error && visibleProducts.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-12 lg:gap-x-5">
          {visibleProducts.map((product, index) => (
            <div key={product.id || product.name} className={`min-w-0 lg:col-span-3 ${PRODUCT_CARD_OFFSETS[index % PRODUCT_CARD_OFFSETS.length]}`}>
              <InteractiveProductCard product={product} index={index} isAdded={addedId === product.id} onQuickView={() => setQuickViewProduct(product)} onAddToCart={() => handleAddToCart(product)} />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && visibleProducts.length === 0 && (
        <div className="mt-8 rounded-[1.75rem] border border-[#e7e9e1] bg-white px-6 py-14 text-center shadow-[0_18px_45px_-38px_rgba(31,47,34,0.35)]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f3ed] text-[#0F5C45]"><Search className="h-5 w-5" /></span>
          <h2 className="mt-4 font-display text-2xl text-[#26392c]">Nothing on this shelf yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#778075]">Try a shorter search or remove one of your filters to see more of the store.</p>
          <button type="button" onClick={clearAll} className="mt-5 rounded-full bg-[#0F5C45] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0F5C45] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#66856b]/20">Clear search and filters</button>
        </div>
      )}

      <AnimatePresence>
        {quickViewProduct && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15231a]/55 px-4 py-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickViewProduct(null)}>
            <motion.div role="dialog" aria-modal="true" aria-label={`${quickViewProduct.name} details`} initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.2 }} className="relative w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-[#e7e9e1] bg-[#fffefa] shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <button type="button" onClick={() => setQuickViewProduct(null)} className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e8e1] bg-white/90 text-[#526052] transition hover:bg-[#f2f4ee]" aria-label="Close product details"><X className="h-4 w-4" /></button>
              <div className="grid md:grid-cols-2">
                <div className="flex aspect-square items-center justify-center bg-[#f3f3ed] p-5 md:aspect-auto md:min-h-[340px]">
                  {quickViewImageSrc ? <img src={quickViewImageSrc} alt={quickViewProduct.imageAlt || quickViewProduct.name} className="max-h-full w-full object-contain" onError={handleQuickViewImageError} /> : <div className="flex flex-col items-center gap-2 text-sm text-[#90988e]"><ImageOff className="h-8 w-8" /><span>Product image unavailable</span></div>}
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-8">
                  <p className="eyebrow text-[#0F5C45]">{quickViewProduct.category || 'From our shelves'}</p>
                  <h2 className="mt-3 font-display text-3xl leading-tight text-[#27392c]">{quickViewProduct.name}</h2>
                  {quickViewProduct.company && <p className="mt-3 text-sm text-[#778075]">Brand <span className="font-semibold text-[#485a49]">{quickViewProduct.company}</span></p>}
                  <p className="mt-6 text-2xl font-bold tracking-tight text-[#0F5C45]">{Number.isFinite(quickViewProduct.price) ? formatPrice(quickViewProduct.price) : 'Price on request'}</p>
                  <button type="button" onClick={() => { handleAddToCart(quickViewProduct); setQuickViewProduct(null); }} className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#0F5C45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0F5C45]"><Plus className="h-4 w-4" />Add to basket</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
