import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, FileText, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { formatKigaliTime, getMomentInventoryNote, getShoppingMoment, getTimeBasedPicks } from './shoppingMoment.js';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { playHaptic } from '../../utils/audioHaptics.js';

const WHATSAPP_NUMBER = '250794018454';

const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2UyZThmMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZmlsbD0iIzk0YTNiOCI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+';

const KIGALI_NEIGHBORHOODS = [
  { id: 'zindiro-pickup', name: 'Zindiro (Store Pickup)', time: 'Ready in 10–15 mins', fare: 'Free' },
  { id: 'zindiro-doorstep', name: 'Zindiro / Bumbogo (Doorstep)', time: '15–20 mins moto', fare: 'Free (> 10k RWF)' },
  { id: 'kimironko', name: 'Kimironko / Kibagabaga', time: '20–30 mins moto', fare: 'Est. ~1,000 RWF' },
  { id: 'nyarutarama', name: 'Nyarutarama / Remera / Gishushu', time: '30–40 mins moto', fare: 'Est. ~1,500 RWF' },
  { id: 'kacyiru', name: 'Kacyiru / Kiyovu / Downtown', time: '40–55 mins moto', fare: 'Est. ~2,000 RWF' },
  { id: 'other', name: 'Other Kigali Neighborhood', time: 'Courier confirmed on WhatsApp', fare: 'Fare on WhatsApp' }
];

function buildWhatsAppMessage(items, totalPrice, neighborhood, customerName) {
  const lines = [
    `Hello Boutique La Différence!${customerName ? ` My name is ${customerName.trim()}.` : ''}`,
    'I would like to place an order from your online store.',
    '',
    '🛒 Basket Items:'
  ];

  items.forEach((item) => {
    const lineTotal =
      Number(item.price) > 0
        ? ` — RWF ${(Number(item.price) * item.qty).toLocaleString()}`
        : '';
    lines.push(`• ${item.name} × ${item.qty}${lineTotal}`);
  });

  if (totalPrice > 0) {
    lines.push('', `💰 Total Basket: RWF ${totalPrice.toLocaleString()}`);
  }

  if (neighborhood) {
    lines.push(
      '',
      `📍 Destination: ${neighborhood.name}`,
      `⏱️ Delivery window: ${neighborhood.time} (${neighborhood.fare})`
    );
  }

  lines.push(
    '',
    'Payment via MTN MoMo, Airtel Money, or Cash on Delivery.',
    'Please confirm availability. Murakoze cyane!'
  );

  return lines.join('\n');
}

function CartRecommendations({ currentTime, moment, inventoryNote, loading, error, products, source, onAdd }) {
  return (
    <section aria-label="Time-aware picks">
      <div className="mb-3 rounded-xl border border-[#e7e9e1] bg-[#f8f9f5] p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#0F5C45] dark:text-emerald-300">Time-aware picks · Kigali</p>
          <span className="whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">{formatKigaliTime(currentTime)} · {moment.windowLabel}</span>
        </div>
        <h3 className="mt-2 font-display text-xl text-slate-800 dark:text-white">{moment.title}</h3>
        <p className="mt-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400">{moment.description}</p>
        <p className="mt-2 text-[11px] leading-4 text-slate-600 dark:text-slate-300">
          {source === 'snapshot'
            ? 'Saved catalog · confirm current prices and availability on WhatsApp.'
            : 'Suggestions follow local time and date, using the current catalog—not live sales counts.'}
        </p>
      </div>
      {inventoryNote && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {inventoryNote}
        </p>
      )}
      {loading && (
        <div className="space-y-2" aria-label="Loading quick picks">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2 dark:border-slate-800">
              <div className="h-14 w-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="flex-1 space-y-2"><div className="h-3 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" /><div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" /></div>
            </div>
          ))}
        </div>
      )}
      {!loading && error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {error}
        </p>
      )}
      {!loading && !error && products.length > 0 && (
        <ul className="space-y-2">
          {products.map((product) => (
            <li key={product.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-slate-50 dark:bg-slate-800">
                <img
                  src={product.imageUrl}
                  alt=""
                  className="h-full w-full object-contain p-1"
                  loading="lazy"
                  decoding="async"
                  onError={(event) => {
                    const fallback = product.imageFallbackUrl || PLACEHOLDER_IMAGE;
                    if (event.currentTarget.getAttribute('src') !== fallback) {
                      event.currentTarget.src = fallback;
                    }
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold leading-4 text-slate-800 dark:text-slate-100">{product.name}</p>
                <p className="mt-1 text-xs font-bold text-[#0F5C45] dark:text-emerald-300">RWF {Number(product.price).toLocaleString()}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHaptic('pop');
                  onAdd(product);
                }}
                className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-[#E9F3EF] px-3 py-2 text-[10px] font-bold text-[#0F5C45] transition hover:bg-[#0F5C45] hover:text-white dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-600 dark:hover:text-white"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && products.length === 0 && (
        <p className="rounded-xl border border-slate-100 px-3 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No quick picks are available right now. Browse the full shop to see what’s on the shelves.
        </p>
      )}
    </section>
  );
}

export function CartDrawer({ open, onClose }) {
  const { items, addItem, removeItem, updateQty, clearCart, totalItems, totalPrice, totalProfit } = useCart();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState('zindiro-doorstep');
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogSource, setCatalogSource] = useState('');
  const [quickPicksLoading, setQuickPicksLoading] = useState(false);
  const [quickPicksError, setQuickPicksError] = useState('');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const catalogLoaded = useRef(false);

  const selectedNeighborhood = useMemo(
    () => KIGALI_NEIGHBORHOODS.find((n) => n.id === selectedNeighborhoodId) || KIGALI_NEIGHBORHOODS[0],
    [selectedNeighborhoodId]
  );

  useEffect(() => {
    if (!open || catalogLoaded.current) return undefined;

    let active = true;
    setQuickPicksLoading(true);
    setQuickPicksError('');

    loadProductCatalog()
      .then(({ products, source }) => {
        if (active) {
          setCatalogProducts(products);
          setCatalogSource(source);
          catalogLoaded.current = true;
        }
      })
      .catch((error) => {
        if (active) setQuickPicksError(error.message || 'Quick picks could not be loaded.');
      })
      .finally(() => {
        if (active) setQuickPicksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    setCurrentTime(new Date());
    const intervalId = window.setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => window.clearInterval(intervalId);
  }, [open]);

  const shoppingMoment = useMemo(() => getShoppingMoment(currentTime), [currentTime]);
  const quickPicks = useMemo(
    () => getTimeBasedPicks(
      catalogProducts.filter((product) => !items.some((item) => item.id === product.id)),
      shoppingMoment.key
    ),
    [catalogProducts, items, shoppingMoment.key]
  );
  const momentInventoryNote = useMemo(
    () => getMomentInventoryNote(catalogProducts, shoppingMoment.key),
    [catalogProducts, shoppingMoment.key]
  );

  const addQuickPick = (product) => {
    addItem({
      id: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      imageFallbackUrl: product.imageFallbackUrl,
      price: product.price,
      costPrice: product.costPrice
    });
  };

  const handleOrderWhatsApp = () => {
    playHaptic('pop');
    const message = buildWhatsAppMessage(items, totalPrice, selectedNeighborhood, customerName);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    // Notify store owner via self-hosted backend if active
    fetch('/api/notify-owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        totalPrice,
        totalProfit,
        neighborhood: selectedNeighborhood.name,
        customerName: customerName.trim()
      })
    }).catch(() => {});

    clearCart();
    setShowConfirm(false);
    setShowReceiptPreview(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#0F5C45] dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Your Basket
                </h2>
                {totalItems > 0 && (
                  <span className="rounded-full bg-[#E9F3EF] dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-bold text-[#0F5C45] dark:text-emerald-300">
                    {totalItems}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  playHaptic('pop');
                  onClose();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close cart"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items & Agaseke Delivery Section */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {items.length === 0 ? (
                <div className="space-y-6">
                  <div className="rounded-2xl bg-[#E9F3EF] p-5 dark:bg-emerald-950/40">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0F5C45] shadow-sm dark:bg-slate-900 dark:text-emerald-300">
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-2xl text-[#26392c] dark:text-white">Your basket is empty.</h3>
                    <p className="mt-1 text-xs leading-5 text-[#657165] dark:text-slate-300">
                      Explore fresh groceries, Rwandan snacks, and daily home essentials.
                    </p>
                    <Link
                      to="/products"
                      onClick={onClose}
                      className="btn-primary mt-5 inline-flex items-center gap-2 text-xs"
                    >
                      Browse the shelves <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <CartRecommendations
                    currentTime={currentTime}
                    moment={shoppingMoment}
                    inventoryNote={momentInventoryNote}
                    loading={quickPicksLoading}
                    error={quickPicksError}
                    products={quickPicks}
                    source={catalogSource}
                    onAdd={addQuickPick}
                  />
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Agaseke Neighborhood Delivery Estimator */}
                  <div className="rounded-2xl border border-[#0F5C45]/20 bg-[#F7FAF8] p-3.5 dark:border-white/10 dark:bg-slate-900">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300">
                        <MapPin className="w-3.5 h-3.5 text-[#F28C28]" />
                        Delivery Destination:
                      </span>
                      <span className="text-[10px] font-bold text-[#F28C28]">
                        {selectedNeighborhood.fare}
                      </span>
                    </div>

                    <div className="relative">
                      <select
                        value={selectedNeighborhoodId}
                        onChange={(e) => {
                          playHaptic('click');
                          setSelectedNeighborhoodId(e.target.value);
                        }}
                        className="w-full appearance-none rounded-xl border border-[#0F5C45]/20 bg-white dark:bg-slate-800 dark:border-white/10 px-3 py-2 text-xs font-semibold text-[#15392f] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F5C45]"
                      >
                        {KIGALI_NEIGHBORHOODS.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name} — {n.time}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Estimated delivery:</span>
                      <span className="font-bold text-[#0F5C45] dark:text-emerald-300">{selectedNeighborhood.time}</span>
                    </div>
                  </div>

                  {/* Optional Customer Name Input */}
                  <div className="px-1">
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your name for the order (optional)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-white focus:border-[#0F5C45] focus:outline-none"
                    />
                  </div>

                  {/* Cart Items List */}
                  <ul className="space-y-3">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-white dark:bg-slate-800">
                          <img
                            src={item.imageUrl || PLACEHOLDER_IMAGE}
                            alt={item.name}
                            className="h-full w-full object-contain p-1"
                            loading="lazy"
                            decoding="async"
                            onError={(event) => {
                              const fallback = item.imageFallbackUrl || PLACEHOLDER_IMAGE;
                              if (event.currentTarget.getAttribute('src') !== fallback) {
                                event.currentTarget.src = fallback;
                              }
                            }}
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-bold leading-tight text-slate-900 dark:text-white">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                playHaptic('pop');
                                removeItem(item.id);
                              }}
                              className="flex-shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {Number(item.price) > 0 && (
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              RWF {Number(item.price).toLocaleString()} each
                            </p>
                          )}
                          <div className="mt-1 flex items-center justify-between">
                            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                              <button
                                type="button"
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty - 1);
                                }}
                                disabled={item.qty <= 1}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-l-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[1.5rem] text-center text-xs font-bold text-slate-900 dark:text-white">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty + 1);
                                }}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-r-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-700"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            {Number(item.price) > 0 && (
                              <span className="text-xs font-bold text-[#0F5C45] dark:text-emerald-300">
                                RWF {(Number(item.price) * item.qty).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <CartRecommendations
                    currentTime={currentTime}
                    moment={shoppingMoment}
                    inventoryNote={momentInventoryNote}
                    loading={quickPicksLoading}
                    error={quickPicksError}
                    products={quickPicks}
                    source={catalogSource}
                    onAdd={addQuickPick}
                  />
                </div>
              )}
            </div>

            {/* Footer with Subtotal & WhatsApp Ordering */}
            {items.length > 0 && (
              <div className="border-t border-slate-200/80 px-5 py-4 dark:border-slate-800 bg-[#fbfdfc] dark:bg-slate-900/60">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-left">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {totalItems} item{totalItems !== 1 ? 's' : ''} in basket
                    </span>
                    <span className="text-[10px] text-[#0F5C45] dark:text-emerald-300 font-bold">
                      {selectedNeighborhood.name}
                    </span>
                  </div>
                  {totalPrice > 0 && (
                    <div className="text-right">
                      <span className="block text-[10px] uppercase font-bold text-slate-400">Total Basket</span>
                      <span className="text-base font-extrabold text-[#0F5C45] dark:text-white font-mono">
                        RWF {totalPrice.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playHaptic('click');
                      setShowReceiptPreview((v) => !v);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0F5C45]/20 bg-white px-3.5 py-3 text-xs font-bold text-[#0F5C45] hover:bg-[#E9F3EF] dark:border-white/15 dark:bg-slate-800 dark:text-emerald-200 transition"
                    title="View printable receipt preview"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Receipt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playHaptic('pop');
                      setShowConfirm(true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1ebe57] hover:shadow-md"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Order via WhatsApp</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playHaptic('pop');
                    clearCart();
                  }}
                  className="mt-2.5 w-full text-center text-[11px] font-semibold text-slate-400 transition hover:text-red-500"
                >
                  Clear basket
                </button>
              </div>
            )}
          </motion.aside>

          {/* Artisan Paper Receipt Slip Modal */}
          <AnimatePresence>
            {showReceiptPreview && (
              <motion.div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowReceiptPreview(false)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="w-full max-w-sm rounded-2xl bg-[#fffef9] p-6 text-[#142d22] shadow-2xl border border-[#e5dfd0] font-mono text-xs relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Receipt Header */}
                  <div className="text-center border-b border-dashed border-[#c5bfae] pb-4">
                    <p className="font-black text-sm uppercase tracking-wider text-[#0F5C45]">Boutique La Différence</p>
                    <p className="text-[10px] text-slate-500">Zindiro, Kigali · Near SP Station</p>
                    <p className="text-[10px] text-slate-500">+250 794 018 454</p>
                    <p className="mt-2 text-[10px] text-slate-400">{currentTime.toLocaleString('en-GB')}</p>
                    {customerName && <p className="mt-1 font-bold text-xs">Customer: {customerName}</p>}
                  </div>

                  {/* Receipt Items */}
                  <div className="py-4 space-y-1.5 border-b border-dashed border-[#c5bfae] max-h-60 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.id} className="flex justify-between items-start text-[11px]">
                        <span className="truncate pr-2">{item.name} × {item.qty}</span>
                        <span className="shrink-0 font-bold">
                          RWF {(Number(item.price) * item.qty).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Receipt Totals & Destination */}
                  <div className="py-3 space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-sm text-[#0F5C45]">
                      <span>GRAND TOTAL:</span>
                      <span>RWF {totalPrice.toLocaleString()}</span>
                    </div>
                    <div className="mt-2 text-[10px] text-slate-600 flex justify-between">
                      <span>Destination:</span>
                      <span className="font-bold">{selectedNeighborhood.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-600 flex justify-between">
                      <span>Delivery est.:</span>
                      <span>{selectedNeighborhood.time}</span>
                    </div>
                  </div>

                  {/* Receipt Footer */}
                  <div className="pt-3 border-t border-dashed border-[#c5bfae] text-center text-[10px] text-slate-500 space-y-1">
                    <p>MTN MoMo & Airtel Money accepted</p>
                    <p className="italic handwritten-note text-base text-[#F28C28]">Murakoze cyane!</p>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReceiptPreview(false)}
                      className="flex-1 rounded-xl border border-slate-300 py-2 text-xs font-bold text-slate-600"
                    >
                      Close Slip
                    </button>
                    <button
                      type="button"
                      onClick={handleOrderWhatsApp}
                      className="flex-1 rounded-xl bg-[#25D366] text-white py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Send Order
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* WhatsApp Order Dispatch Confirmation */}
          <AnimatePresence>
            {showConfirm && (
              <motion.div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowConfirm(false)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                  className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366]/10">
                      <MessageCircle className="h-6 w-6 text-[#25D366]" />
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                      Confirm WhatsApp Dispatch
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      We will open WhatsApp with your itemized basket and delivery destination for <strong className="text-[#0F5C45] dark:text-emerald-300">{selectedNeighborhood.name}</strong>.
                    </p>

                    {/* Order preview */}
                    <div className="mt-4 w-full rounded-xl bg-slate-50 p-3 text-left dark:bg-slate-800/50">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Basket Breakdown ({totalItems} items)
                      </p>
                      <ul className="space-y-1 max-h-36 overflow-y-auto">
                        {items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                          >
                            <span className="truncate pr-2">{item.name} × {item.qty}</span>
                            {Number(item.price) > 0 && (
                              <span className="flex-shrink-0 font-medium">
                                RWF {(Number(item.price) * item.qty).toLocaleString()}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {totalPrice > 0 && (
                        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                          <span>Total</span>
                          <span>RWF {totalPrice.toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex w-full gap-2">
                      <button
                        type="button"
                        onClick={() => setShowConfirm(false)}
                        className="flex-1 rounded-full border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleOrderWhatsApp}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1ebe57]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Send Order
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
