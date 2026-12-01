import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, ImageOff, MapPin, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { playHaptic } from '../utils/audioHaptics.js';

function formatPrice(value) {
  return Number.isFinite(Number(value)) && Number(value) > 0
    ? `RWF ${Number(value).toLocaleString()}`
    : 'Ask for price';
}

function ProductImage({ product, className = '' }) {
  const [src, setSrc] = useState(product?.imageUrl || product?.imageFallbackUrl || '');

  useEffect(() => {
    setSrc(product?.imageUrl || product?.imageFallbackUrl || '');
  }, [product?.imageUrl, product?.imageFallbackUrl]);

  const handleError = () => {
    if (product?.imageFallbackUrl && src !== product.imageFallbackUrl) setSrc(product.imageFallbackUrl);
    else setSrc('');
  };

  if (!src) {
    return <span className={`flex items-center justify-center text-[color:var(--ink-muted)] ${className}`}><ImageOff className="h-6 w-6" /><span className="sr-only">Product image unavailable</span></span>;
  }

  return <img src={src} alt={product?.imageAlt || product?.name || ''} className={className} loading="lazy" decoding="async" onError={handleError} />;
}

function PeekCard({ product, index, isAdded, onAdd }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 16 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.36, delay: Math.min(index * 0.06, 0.24) }}
      className="group grid min-h-[22rem] grid-rows-[1fr_auto] overflow-hidden rounded-[1.6rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)]"
    >
      <Link to={`/products?search=${encodeURIComponent(product.name)}`} className="relative flex min-h-56 items-center justify-center overflow-hidden bg-[color:var(--paper)] dark:bg-[color:var(--surface)]" aria-label={`View ${product.name}`}>
        <ProductImage product={product} className="h-full w-full object-contain p-6 transition-transform duration-500 group-hover:scale-[1.05]" />
        <span className="absolute left-4 top-4 rounded-full bg-[color:var(--ink)] px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]">{product.category || 'Shop pick'}</span>
      </Link>
      <div className="p-5">
        <Link to={`/products?search=${encodeURIComponent(product.name)}`} className="line-clamp-2 min-h-10 text-sm font-black leading-5 text-[color:var(--text)]">{product.name}</Link>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-sm font-black text-[color:var(--text)]">{formatPrice(product.price)}</p>
          <motion.button
            type="button"
            layout
            whileTap={reducedMotion ? undefined : { scale: 0.84, borderRadius: 12 }}
            onClick={() => onAdd(product)}
            className={`morph-control inline-flex h-10 items-center justify-center overflow-hidden rounded-full px-3 text-xs font-black ${isAdded ? 'min-w-24 bg-[color:var(--sky)] text-[color:var(--ink)]' : 'w-10 bg-[color:var(--ink)] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]'}`}
            aria-label={isAdded ? `${product.name} added` : `Add ${product.name}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isAdded ? <motion.span key="added" initial={{ opacity: 0, scale: .7 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5" />Added</motion.span> : <motion.span key="add" initial={{ opacity: 0, rotate: -45 }} animate={{ opacity: 1, rotate: 0 }}><Plus className="h-4 w-4" /></motion.span>}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}

export function HomePage({ onOpenCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [addedId, setAddedId] = useState(null);
  const { addItem, totalItems } = useCart();

  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products: catalogProducts }) => {
        if (!active) return;
        setProducts(catalogProducts);
        setCatalogError('');
      })
      .catch(() => {
        if (active) setCatalogError('The catalog is taking a little longer to load.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => {
    const grouped = new Map();
    products.forEach((product) => {
      const name = product.category || 'Everyday essentials';
      const current = grouped.get(name) || { name, count: 0, product: null };
      current.count += 1;
      if (!current.product || (product.imageStatus === 'matched' && current.product.imageStatus !== 'matched')) current.product = product;
      grouped.set(name, current);
    });
    return Array.from(grouped.values()).sort((a, b) => b.count - a.count).slice(0, 4);
  }, [products]);

  const featuredProducts = useMemo(() => {
    const matched = products.filter((product) => product.imageStatus === 'matched');
    const remaining = products.filter((product) => product.imageStatus !== 'matched');
    return [...matched, ...remaining].slice(0, 6);
  }, [products]);

  const handleAdd = (product) => {
    playHaptic('pop');
    addItem({ id: product.id, name: product.name, imageUrl: product.imageUrl, imageFallbackUrl: product.imageFallbackUrl, price: product.price });
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((current) => current === product.id ? null : current), 1300);
  };

  return (
    <div className="space-y-20 pb-12 sm:space-y-28 sm:pb-20">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[color:var(--ink)] text-[color:var(--paper)] shadow-[var(--shadow)] sm:rounded-[2.8rem]">
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full border-[52px] border-[color:var(--sky)] opacity-20" />
        <div className="relative grid min-h-[560px] lg:grid-cols-[1.2fr_.8fr]">
          <div className="flex flex-col justify-center px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
            <p className="eyebrow text-[color:var(--sky)]">Boutique La Différence · Zindiro</p>
            <h1 className="mt-5 max-w-3xl text-5xl font-black leading-[.93] tracking-[-.055em] sm:text-6xl lg:text-[5.3rem]">
              The shop you know. <span className="text-[color:var(--sky)]">Ready when you are.</span>
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-6 text-[color:var(--paper-muted)] sm:text-base sm:leading-7">
              Start with one clear catalog. Choose what you need, build a basket, and confirm it with our local team.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/products" className="morph-control inline-flex items-center gap-2 rounded-full bg-[color:var(--sky)] px-6 py-3.5 text-sm font-black text-[color:var(--ink)]">
                Open the catalog <ArrowRight className="h-4 w-4" />
              </Link>
              {totalItems > 0 && <button type="button" onClick={onOpenCart} className="morph-control inline-flex items-center gap-2 rounded-full border border-[color:var(--paper)]/20 bg-[color:var(--paper)]/10 px-5 py-3.5 text-sm font-black"><ShoppingBag className="h-4 w-4" />Basket · {totalItems}</button>}
            </div>
          </div>

          <div className="relative flex min-h-80 items-end overflow-hidden border-t border-[color:var(--paper)]/10 p-5 lg:border-l lg:border-t-0 lg:p-8">
            {featuredProducts[0] ? (
              <Link to={`/products?search=${encodeURIComponent(featuredProducts[0].name)}`} className="group relative h-full min-h-72 w-full overflow-hidden rounded-[1.8rem] bg-[color:var(--paper)] text-[color:var(--ink)]">
                <ProductImage product={featuredProducts[0]} className="h-full w-full object-contain p-8 transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-x-4 bottom-4 rounded-2xl bg-[color:var(--ink)]/90 p-4 text-[color:var(--paper)] backdrop-blur">
                  <span className="block text-[9px] font-black uppercase tracking-[.15em] text-[color:var(--sky)]">A shelf favorite</span>
                  <span className="mt-1 block truncate text-sm font-black">{featuredProducts[0].name}</span>
                </span>
              </Link>
            ) : <div className="h-full min-h-72 w-full animate-pulse rounded-[1.8rem] bg-[color:var(--paper)]/10" />}
          </div>
        </div>
      </section>

      <section aria-labelledby="start-heading" className="grid gap-8 lg:grid-cols-[.72fr_1.28fr] lg:items-end">
        <div>
          <p className="eyebrow text-[color:var(--brand)]">A shorter first step</p>
          <h2 id="start-heading" className="section-heading mt-3">Pick an aisle—or see everything.</h2>
          <p className="section-subtext">Only the busiest shelves appear here. The full range stays inside the catalog.</p>
          <Link to="/products" className="btn-primary mt-7">Open all aisles <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(loading ? Array.from({ length: 4 }) : categories).map((category, index) => category ? (
            <Link key={category.name} to={`/products?category=${encodeURIComponent(category.name)}`} className="group relative min-h-40 overflow-hidden rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow)]">
              <p className="relative z-10 max-w-[65%] text-sm font-black leading-tight text-[color:var(--text)] sm:text-base">{category.name}</p>
              <p className="relative z-10 mt-2 text-[10px] font-bold text-[color:var(--text-soft)]">{category.count} products</p>
              <ProductImage product={category.product} className="absolute -bottom-3 -right-3 h-28 w-28 rotate-6 object-contain transition duration-500 group-hover:rotate-0 group-hover:scale-105 sm:h-32 sm:w-32" />
            </Link>
          ) : <div key={index} className="min-h-40 animate-pulse rounded-[1.5rem] bg-[color:var(--surface)]" />)}
        </div>
      </section>

      <section aria-labelledby="peek-heading" className="relative left-1/2 w-screen -translate-x-1/2">
        <div className="section-shell mb-7 flex items-end justify-between gap-5">
          <div>
            <p className="eyebrow text-[color:var(--brand)]">A peek inside</p>
            <h2 id="peek-heading" className="section-heading mt-3">Useful things, not promotions.</h2>
          </div>
          <Link to="/products" className="morph-control hidden items-center gap-2 text-xs font-black text-[color:var(--text)] sm:inline-flex">Full catalog <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {catalogError ? (
          <div className="section-shell"><p role="status" className="rounded-2xl border border-[color:var(--line)] p-4 text-sm text-[color:var(--text-soft)]">{catalogError}</p></div>
        ) : (
          <div className="card-peek-track" aria-label="Featured product cards. Scroll horizontally for more.">
            {(loading ? Array.from({ length: 4 }) : featuredProducts).map((product, index) => product ? <PeekCard key={product.id} product={product} index={index} isAdded={addedId === product.id} onAdd={handleAdd} /> : <div key={index} className="min-h-[22rem] animate-pulse rounded-[1.6rem] bg-[color:var(--surface)]" />)}
          </div>
        )}
      </section>

      <section className="grid overflow-hidden rounded-[2rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)] md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="flex min-h-40 items-center justify-center bg-[color:var(--sky)] p-8 text-[color:var(--ink)]">
          <MapPin className="pin-drop-bounce h-12 w-12" aria-hidden="true" />
        </div>
        <div className="p-7 sm:p-9">
          <p className="eyebrow text-[color:var(--brand)]">Zindiro, Kigali</p>
          <h2 className="mt-3 text-2xl font-black tracking-[-.03em] text-[color:var(--text)] sm:text-3xl">A real shop is behind every basket.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[color:var(--text-soft)]">Visit us, or let the catalog do the walking first.</p>
        </div>
        <div className="p-7 pt-0 md:p-9 md:pl-0">
          <Link to="/contact" className="btn-secondary whitespace-nowrap">Plan a visit <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
