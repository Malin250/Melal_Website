import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, Check, Clock, MapPin, MessageCircle, PackageCheck, Plus, Search } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCart } from '../context/CartContext.jsx';
import { InteractiveProductCard } from '../components/products/InteractiveProductCard.jsx';
import { formatKigaliTime, getMomentInventoryNote, getShoppingMoment, getShoppingMomentForKey, getTimeBasedPicks } from '../components/cart/shoppingMoment.js';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { normalizeSearchText } from '../utils/productSearch.js';

const WHATSAPP_URL = 'https://wa.me/250794018454';

const heroShelfItems = [
  { src: '/product-images/bsc-001.svg', position: 'left-[4%] top-[12%] z-0 w-[30%] -rotate-6' },
  { src: '/product-images/drk-001.svg', position: 'left-[35%] top-[7%] z-0 w-[30%] rotate-2' },
  { src: '/product-images/spr-001.svg', position: 'right-[4%] top-[13%] z-0 w-[30%] rotate-6' }
];

const shoppingChoices = [
  { key: 'auto', label: 'Right now' },
  { key: 'morning', label: 'Breakfast' },
  { key: 'topup', label: 'Quick refill' },
  { key: 'stockup', label: 'Stock-up' },
  { key: 'evening', label: 'Tonight' }
];

const categoryLayouts = [
  'sm:col-span-2 lg:col-span-5 lg:row-span-2 min-h-[220px] lg:min-h-[340px]',
  'lg:col-span-3',
  'lg:col-span-4 lg:translate-y-5',
  'lg:col-span-4',
  'lg:col-span-3 lg:translate-y-3',
  'lg:col-span-5 lg:-translate-y-3',
  'lg:col-span-7 lg:col-start-6'
];

function getCategoryDescription(categoryProducts) {
  const subcategories = Array.from(new Set(
    categoryProducts.map((product) => String(product.subcategory || '').trim()).filter(Boolean)
  ));
  return subcategories.length
    ? subcategories.slice(0, 2).join(' · ')
    : 'Browse the full selection from this department.';
}

export function HomePage({ onOpenCart }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [catalogSource, setCatalogSource] = useState('');
  const [addedId, setAddedId] = useState(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [selectedMomentKey, setSelectedMomentKey] = useState('auto');
  const { addItem } = useCart();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products: catalogProducts, source }) => {
        if (active) {
          setProducts(catalogProducts);
          setCatalogSource(source);
        }
      })
      .catch((error) => {
        console.error('Unable to load homepage product picks.', error);
        if (active) setCatalogError(error.message || 'Product picks are temporarily unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const categories = useMemo(() => {
    const unique = new Map();
    products.forEach((product) => {
      if (!product.category) return;
      const key = String(product.category).toLowerCase().trim();
      if (!unique.has(key)) unique.set(key, product.category);
    });
    return Array.from(unique.values());
  }, [products]);

  const featuredProducts = useMemo(() => {
    const selected = [];
    const selectedIds = new Set();

    categories.forEach((category) => {
      const product = products.find((candidate) => candidate.category === category && candidate.imageUrl);
      if (product && !selectedIds.has(product.id)) {
        selected.push(product);
        selectedIds.add(product.id);
      }
    });

    products.forEach((product) => {
      if (selected.length >= 8) return;
      if (product.imageUrl && !selectedIds.has(product.id)) {
        selected.push(product);
        selectedIds.add(product.id);
      }
    });

    return selected.slice(0, 8);
  }, [products, categories]);

  const normalizedSearch = normalizeSearchText(search);
  const searchSuggestions = useMemo(() => {
    if (normalizedSearch.length < 2) return [];

    return products
      .map((product, index) => {
        const name = normalizeSearchText(product.name);
        const searchable = normalizeSearchText(
          `${product.name || ''} ${product.company || ''} ${product.category || ''} ${product.subcategory || ''}`
        );
        const score = name === normalizedSearch ? 0
          : name.startsWith(normalizedSearch) ? 1
            : name.includes(normalizedSearch) ? 2 : 3;
        return { product, index, matches: searchable.includes(normalizedSearch), score };
      })
      .filter(({ matches }) => matches)
      .sort((a, b) => a.score - b.score || a.index - b.index)
      .slice(0, 2)
      .map(({ product }) => product);
  }, [products, normalizedSearch]);

  const featuredBrands = useMemo(() => {
    const brandCounts = new Map();
    products.forEach((product) => {
      const brand = String(product.company || '').trim();
      if (!brand || /^(unbranded|generic|local\s*\/\s*natural)\b/i.test(brand)) return;
      const key = brand.toLowerCase();
      const existing = brandCounts.get(key);
      brandCounts.set(key, { name: existing?.name || brand, count: (existing?.count || 0) + 1 });
    });
    return Array.from(brandCounts.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 6);
  }, [products]);

  const shoppingMoment = useMemo(
    () => selectedMomentKey === 'auto'
      ? getShoppingMoment(currentTime)
      : getShoppingMomentForKey(selectedMomentKey),
    [currentTime, selectedMomentKey]
  );
  const momentPicks = useMemo(
    () => getTimeBasedPicks(products, shoppingMoment.key, 2),
    [products, shoppingMoment.key]
  );
  const momentInventoryNote = useMemo(
    () => getMomentInventoryNote(products, shoppingMoment.key),
    [products, shoppingMoment.key]
  );
  const momentBasketTotal = useMemo(
    () => momentPicks.reduce((total, product) => total + (Number(product.price) || 0), 0),
    [momentPicks]
  );

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (query) navigate(`/products?search=${encodeURIComponent(query)}`);
    else navigate('/products');
  };

  const handleAddToCart = (product) => {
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

  const kigaliGreeting = useMemo(() => {
    const hour = currentTime.getHours();
    if (hour >= 5 && hour < 12) return 'Mwaramutse · Good morning from Zindiro';
    if (hour >= 12 && hour < 17) return 'Mwiriwe · Good afternoon from Zindiro';
    return 'Mwiriwe neza · Good evening from Zindiro';
  }, [currentTime]);

  const handleAddMomentBasket = () => {
    momentPicks.forEach(handleAddToCart);
    onOpenCart?.();
  };

  return (
    <div className="pb-12">
      {/* Ambient Kigali Vibe & Cultural Greeting Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F5C45]/15 bg-[#E9F3EF]/70 px-4 py-2.5 text-xs font-semibold text-[#0F5C45] backdrop-blur-sm dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-200 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          <span>{kigaliGreeting}</span>
          <span className="opacity-40">&bull;</span>
          <span className="font-mono text-[11px] text-[#0B4536] dark:text-emerald-300">
            {formatKigaliTime(currentTime)}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[#0F5C45] shadow-xs dark:bg-emerald-900/50 dark:text-emerald-200 font-bold">
            Near SP Station
          </span>
          <span className="text-[#4e645c] dark:text-slate-300">Open Daily 8:00 AM – 10:30 PM</span>
        </div>
      </div>

      <section className="relative isolate overflow-hidden rounded-[2rem] border border-[#dce9e3] bg-white shadow-[0_26px_70px_-52px_rgba(15,61,47,0.42)]">
        <div className="grid md:grid-cols-[1.02fr_0.98fr]">
          <motion.div
            initial={{ opacity: 0, y: reducedMotion ? 0 : 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:py-20 lg:pl-14 lg:pr-8"
          >
            <span className="shelf-label inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-[#F28C28]" />
              Your neighborhood pantry · Zindiro
            </span>
            <h1 className="mt-6 max-w-xl font-display text-[2.25rem] leading-[1.03] tracking-[-0.035em] text-[#0B4536] sm:text-5xl md:text-4xl lg:text-[3rem]">
              A happy jumble.
              <span className="mt-1 block text-[#F28C28]">Everything in place.</span>
            </h1>
            <p className="handwritten-note mt-1 text-2xl font-semibold leading-none text-[#d66e10] sm:text-3xl">
              the fun is in the finding
            </p>
            <p className="mt-5 max-w-lg text-sm leading-6 text-[#58645a] sm:text-base sm:leading-7">
              From snacks and drinks to pantry, coffee, baby, and personal-care essentials, shop Boutique La Différence in Zindiro. Add your picks, then we’ll confirm availability on WhatsApp.
            </p>
            <div className="relative mt-7 max-w-lg">
              <form onSubmit={handleSearch} className="flex items-center rounded-2xl border border-white bg-white/95 p-1.5 shadow-[0_18px_42px_-27px_rgba(28,48,34,0.5)] ring-1 ring-[#dfe3d9]/80 focus-within:ring-4 focus-within:ring-[#66856b]/15">
                <Search className="ml-3 h-4 w-4 flex-shrink-0 text-[#718071]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products or brands"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-[#27392c] outline-none placeholder:text-[#939a90]"
                  aria-label="Search products or brands"
                  aria-expanded={normalizedSearch.length >= 2}
                  aria-controls={normalizedSearch.length >= 2 ? 'homepage-product-search-results' : undefined}
                />
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#0F5C45] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#0B4536] sm:px-5">
                  Find it <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
              {normalizedSearch.length >= 2 && (
                <div
                  id="homepage-product-search-results"
                  role="region"
                  aria-label="Product search suggestions"
                  className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[min(60vh,24rem)] overflow-y-auto rounded-2xl border border-[#dce9e3] bg-white p-2 text-[#26392c] shadow-2xl dark:border-slate-700 dark:bg-[#12251d] dark:text-white"
                >
                  {loading ? (
                    <p role="status" className="px-3 py-3 text-xs text-slate-500 dark:text-slate-300">Looking through the shelves…</p>
                  ) : catalogError ? (
                    <p role="alert" className="px-3 py-3 text-xs text-slate-500 dark:text-slate-300">
                      Search is unavailable right now. <Link to={`/products?search=${encodeURIComponent(search.trim())}`} className="font-bold text-[#0F5C45] underline dark:text-emerald-300">Browse the catalog</Link>
                    </p>
                  ) : searchSuggestions.length > 0 ? (
                    <>
                      <p role="status" className="sr-only">
                        {searchSuggestions.length} quick match{searchSuggestions.length === 1 ? '' : 'es'} found. Availability is confirmed on WhatsApp.
                      </p>
                      <ul className="space-y-1">
                        {searchSuggestions.map((product) => (
                          <li key={product.id} className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-[#f4f7f3] dark:hover:bg-white/5">
                            <img
                              src={product.imageUrl}
                              alt=""
                              className="h-10 w-10 flex-shrink-0 rounded-lg bg-white object-contain p-1"
                              onError={(event) => {
                                const fallback = product.imageFallbackUrl;
                                if (fallback && event.currentTarget.getAttribute('src') !== fallback) {
                                  event.currentTarget.src = fallback;
                                } else {
                                  event.currentTarget.style.visibility = 'hidden';
                                }
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-xs font-bold">{product.name}</p>
                              <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                                {product.category} · RWF {Number(product.price).toLocaleString()}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddToCart(product)}
                              disabled={addedId === product.id}
                              aria-label={addedId === product.id ? `${product.name} added to basket` : `Add ${product.name} to basket`}
                              className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-[#E9F3EF] px-3 py-2 text-[10px] font-bold text-[#0F5C45] transition hover:bg-[#0F5C45] hover:text-white disabled:bg-[#dce9d9] dark:bg-emerald-900/50 dark:text-emerald-100 dark:hover:bg-emerald-700"
                            >
                              {addedId === product.id ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                              {addedId === product.id ? 'Added' : 'Add'}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={`/products?search=${encodeURIComponent(search.trim())}`}
                        className="mt-1 flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-[#0F5C45] transition hover:bg-[#f4f7f3] dark:text-emerald-300 dark:hover:bg-white/5"
                      >
                        See all results for “{search.trim()}” <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  ) : (
                    <p role="status" className="px-3 py-3 text-xs text-slate-500 dark:text-slate-300">
                      No shelf matches yet. <Link to={`/products?search=${encodeURIComponent(search.trim())}`} className="font-bold text-[#0F5C45] underline dark:text-emerald-300">Try the full catalog</Link>
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-[#F28C28] px-5 py-3 text-sm font-extrabold text-[#15392f] shadow-lg shadow-[#F28C28]/20 transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]">
                Shop products <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[#dce9e3] bg-white px-5 py-3 text-sm font-bold text-[#0F5C45] transition hover:border-[#F28C28] hover:bg-[#fffaf4]">
                <MessageCircle className="h-4 w-4 text-[#0F5C45]" /> Ask us on WhatsApp
              </a>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#6d786b]">
              <MapPin className="h-3.5 w-3.5 text-[#F28C28]" />
              Zindiro, Kigali <span className="text-[#a3aa9e]">·</span> Personal order confirmation
            </div>
          </motion.div>

          <div className="relative min-h-[620px] overflow-hidden bg-[#e8ede3] sm:min-h-[620px] md:my-6 md:mr-4 md:-ml-6 md:min-h-[590px] md:rounded-[2rem] md:border md:border-white/70 md:shadow-[0_30px_70px_-38px_rgba(11,69,54,0.35)] lg:my-8 lg:mr-6 lg:-ml-10 lg:min-h-[590px] lg:rounded-[2.25rem]">
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[43%] bg-[#d8c8a9]" />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-[43%] h-px bg-[#c0c5b4]" />
            <div
              aria-label="Product illustrations from the catalog: biscuits, drinking water, cooking cream, and chocolate powder."
              role="img"
              className="absolute inset-0 overflow-hidden"
            >
              {heroShelfItems.map((item) => (
                <div
                  key={item.src}
                  className={`absolute aspect-square overflow-hidden rounded-2xl border border-white/80 bg-white p-1.5 shadow-[0_18px_32px_-18px_rgba(30,48,35,0.45)] transition-transform duration-500 hover:scale-[1.03] sm:rounded-3xl sm:p-2 ${item.position}`}
                >
                  <img src={item.src} alt="" className="h-full w-full rounded-xl object-contain sm:rounded-2xl" />
                </div>
              ))}
            </div>
            <div className="absolute left-5 top-5 z-20 rounded-full border border-white/70 bg-white/85 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-[#45634d] shadow-sm backdrop-blur-sm sm:left-7 sm:top-7">
              Product illustrations
            </div>
            <div className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#0B4536]/75 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-lg backdrop-blur-md sm:right-7 sm:top-7">
              <MapPin className="h-3.5 w-3.5 text-[#F28C28]" />
              Zindiro · Kigali
            </div>
            <section aria-label="Shop the moment" className="absolute inset-x-4 bottom-4 z-20 rounded-[1.5rem] border border-white/25 bg-[#0B4536]/90 p-4 text-white shadow-[0_24px_60px_-28px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:inset-x-7 sm:bottom-7 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#F28C28]">
                    {selectedMomentKey === 'auto' ? 'Picked for this moment · Kigali' : 'Picked for your plan'}
                  </p>
                  <h2 aria-live="polite" className="mt-1 font-display text-2xl leading-tight tracking-tight sm:text-3xl">{shoppingMoment.title}</h2>
                </div>
                <span className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10px] font-semibold text-white/90">
                  <Clock className="h-3 w-3 text-[#F28C28]" />
                  {formatKigaliTime(currentTime)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-4 text-white/75">{shoppingMoment.description}</p>

              <div className="mt-3 grid grid-cols-6 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Choose what you are shopping for">
                {shoppingChoices.map((choice) => {
                  const selected = choice.key === selectedMomentKey;
                  const mobileSpan = choice.key === 'stockup' || choice.key === 'evening' ? 'col-span-3' : 'col-span-2';
                  return (
                    <button
                      key={choice.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedMomentKey(choice.key)}
                      className={`${mobileSpan} rounded-full border px-2.5 py-1.5 text-center text-[9px] font-bold transition sm:flex-none ${
                        selected
                          ? 'border-[#F28C28] bg-[#F28C28] text-[#15392f]'
                          : 'border-white/20 bg-white/10 text-white/85 hover:border-white/40 hover:bg-white/15'
                      }`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>

              {momentInventoryNote && (
                <p role="status" className="mt-2 rounded-lg border border-amber-100/20 bg-amber-100/10 px-2.5 py-2 text-[10px] leading-4 text-amber-50">
                  {momentInventoryNote}
                </p>
              )}

              {loading && (
                <div className="mt-3 space-y-2" aria-label="Loading moment picks">
                  {[0, 1].map((item) => (
                    <div key={item} className="h-14 animate-pulse rounded-xl bg-white/10" />
                  ))}
                </div>
              )}
              {!loading && catalogError && (
                <p role="alert" className="mt-3 rounded-xl border border-amber-100/20 bg-amber-100/10 px-3 py-2 text-xs text-amber-50">
                  Today’s picks could not load. <Link to="/products" className="font-bold underline underline-offset-2">Browse the catalog</Link>
                </p>
              )}
              {!loading && !catalogError && momentPicks.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {momentPicks.map((product) => (
                    <li key={product.id} className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 p-2">
                      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-white">
                        <img
                          src={product.imageUrl}
                          alt=""
                          className="h-full w-full object-contain p-1"
                          onError={(event) => {
                            if (product.imageFallbackUrl && event.currentTarget.getAttribute('src') !== product.imageFallbackUrl) {
                              event.currentTarget.src = product.imageFallbackUrl;
                            }
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[11px] font-semibold text-white">{product.name}</p>
                        <p className="mt-0.5 text-[10px] font-bold text-[#F28C28]">RWF {Number(product.price).toLocaleString()}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={addedId === product.id}
                        className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[10px] font-bold text-[#0F5C45] transition hover:bg-[#f4e8c5] disabled:cursor-default disabled:bg-[#dce9d9]"
                        aria-label={addedId === product.id ? `${product.name} added to cart` : `Add ${product.name} to cart`}
                      >
                        {addedId === product.id ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                        {addedId === product.id ? 'Added' : 'Add'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!loading && !catalogError && momentPicks.length === 0 && (
                <p className="mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white/80">
                  No picks are available for this moment. <Link to="/products" className="font-bold underline underline-offset-2">Browse all products</Link>
                </p>
              )}
              {!loading && !catalogError && momentPicks.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F28C28]/40 bg-[#F28C28]/10 p-3">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/70">
                      {momentPicks.length} quick picks · RWF {momentBasketTotal.toLocaleString()}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-white">A ready-made mini basket</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddMomentBasket}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F28C28] px-3.5 py-2.5 text-[10px] font-extrabold text-[#15392f] transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]"
                  >
                    Add all & review <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/15 pt-2.5">
                <span className="text-[11px] leading-4 text-white/80">
                  {catalogSource === 'snapshot'
                    ? 'Saved catalog · confirm current prices and availability on WhatsApp'
                    : 'Catalog-based picks · not live sales data'}
                </span>
                <Link to="/products" className="inline-flex flex-shrink-0 items-center gap-1 text-[10px] font-bold text-[#F28C28] transition hover:text-white">
                  All products <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </section>

      <section className="relative z-10 -mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { icon: MapPin, title: 'Based in Zindiro', text: 'Boutique La Différence, Kigali' },
          { icon: MessageCircle, title: 'Order on WhatsApp', text: 'We confirm your items directly' },
          { icon: BadgeCheck, title: 'Availability confirmed', text: 'We’ll check your picks on WhatsApp' }
        ].map((item) => (
          <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-[#e8e7df] bg-[#fffefa] px-4 py-4 shadow-[0_10px_28px_-24px_rgba(15,23,42,0.4)] dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-950 dark:text-emerald-300">
              <item.icon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-xs font-bold text-[#293c2f] dark:text-white">{item.title}</span>
              <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{item.text}</span>
            </span>
          </div>
        ))}
      </section>

      {/* Express Motorcycle Courier Callout */}
      <section className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-[#F28C28]/25 bg-gradient-to-r from-[#fff8f0] to-[#fff3e5] p-4 text-[#8a4a12] shadow-sm dark:border-amber-900/30 dark:from-amber-950/30 dark:to-[#17221b] dark:text-amber-200">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F28C28] text-white font-bold text-lg shadow-sm">
            ⚡
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#d66e10] dark:text-amber-300">Express Kigali Courier Delivery</p>
            <p className="text-xs sm:text-sm font-medium">Fast motorcycle courier to Zindiro, Kimironko, Nyarutarama, Gishushu & Remera.</p>
          </div>
        </div>
        <a
          href={`${WHATSAPP_URL}?text=${encodeURIComponent('Hello! I would like to check home delivery to my neighborhood.')}`}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#0F5C45] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B4536]"
        >
          <span>Ask Delivery</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#0F5C45]">Seven departments, one neighborhood shop</p>
            <h2 className="mt-1 font-display text-3xl tracking-tight text-[#24392c] sm:text-4xl">Explore every department</h2>
          </div>
          <Link to="/products" className="hidden items-center gap-1 text-xs font-bold text-emerald-800 hover:text-emerald-600 sm:inline-flex">
            Browse full catalog <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-4 lg:gap-y-2">
          {categories.map((category, index) => {
            const categoryProducts = products.filter((product) => product.category === category);
            const drinkCategory = /drink|beverage/i.test(category);
            const sample = categoryProducts.find((product) => product.imageUrl);
            return (
              <Link
                key={category}
                to={`/products?category=${encodeURIComponent(category)}`}
                className={`group relative flex min-h-[158px] items-center justify-between overflow-hidden rounded-[1.6rem] border border-[#e8e7df] bg-[#fffefa] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#cbd9c7] hover:shadow-[0_22px_40px_-30px_rgba(30,54,37,0.4)] ${categoryLayouts[index % categoryLayouts.length]}`}
              >
                <div className="relative z-10 max-w-[65%]">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] ${drinkCategory ? 'bg-[#e8f0eb] text-[#0F5C45]' : 'bg-[#f6edda] text-[#876b37]'}`}>
                    {products.filter((product) => product.category === category).length} items
                  </span>
                  <h3 className="mt-3 font-display text-xl leading-tight text-[#26392c] sm:text-2xl">{category}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{getCategoryDescription(categoryProducts)}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-800">Shop category <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" /></span>
                </div>
                <div className={`absolute bottom-0 right-0 top-0 flex w-[42%] items-center justify-center ${drinkCategory ? 'bg-[#eef3ee]' : 'bg-[#f7f1e4]'}`}>
                  {sample ? (
                    <img
                      src={sample.imageUrl}
                      alt=""
                      className="h-full w-full object-contain p-3 transition duration-500 group-hover:scale-105"
                      onError={(event) => {
                        if (sample.imageFallbackUrl && event.currentTarget.getAttribute('src') !== sample.imageFallbackUrl) {
                          event.currentTarget.src = sample.imageFallbackUrl;
                        } else {
                          event.currentTarget.style.visibility = 'hidden';
                        }
                      }}
                    />
                  ) : (
                    <PackageCheck className="h-12 w-12 text-emerald-300" />
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#0F5C45]">Product highlights</p>
            <h2 className="mt-1 font-display text-3xl tracking-tight text-[#24392c] sm:text-4xl">A pick from every department</h2>
          </div>
          <Link to="/products" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:text-emerald-600">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-[1.5rem] border border-[#e8e7df] bg-white">
                <div className="aspect-square animate-pulse bg-slate-100" />
                <div className="space-y-2 p-4"><div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" /><div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" /></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {featuredProducts.map((product, index) => (
              <InteractiveProductCard
                key={product.id || product.name}
                product={product}
                index={index}
                isAdded={addedId === product.id}
                onQuickView={() => navigate(`/products?search=${encodeURIComponent(product.name)}`)}
                onAddToCart={() => handleAddToCart(product)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 overflow-hidden rounded-[2rem] bg-[#0B4536] text-white sm:mt-16">
        <div className="grid items-center gap-6 px-6 py-8 sm:grid-cols-[1fr_auto] sm:px-9 sm:py-10">
          <div>
            <p className="eyebrow text-[#b8d1b5]">A simple way to shop</p>
            <h2 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">Your order, sent straight to WhatsApp.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80">Add items to your basket, review your order, and send it to the shop. We’ll confirm availability with you.</p>
          </div>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1ebe57]">
            <MessageCircle className="h-4 w-4" /> Chat with the shop
          </a>
        </div>
      </section>

      <section className="mt-12 border-t border-slate-200 pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl text-[#26392c]">Browse by brand</h2>
            <p className="mt-1 text-xs text-slate-500">Find a brand in the updated product catalog.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {featuredBrands.map((brand) => (
              <Link key={brand.name} to={`/products?search=${encodeURIComponent(brand.name)}`} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-800">
                {brand.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
