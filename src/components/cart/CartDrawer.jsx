import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, Copy, FileText, MapPin, MessageCircle, Minus, Plus, Share2, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { formatKigaliTime, getMomentInventoryNote, getShoppingMoment, getTimeBasedPicks } from './shoppingMoment.js';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { playHaptic } from '../../utils/audioHaptics.js';
import { getWhatsAppUrl, STORE } from '../../config/store.js';

function CheckoutGlyph({ active = false }) {
  return (
    <span className="relative flex h-6 w-6 items-center justify-center" aria-hidden="true">
      <motion.svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <motion.circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="1.8"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: .55, ease: 'easeOut' }}
        />
        <motion.path
          d="m8 12.2 2.5 2.5L16.4 9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: active ? 1 : .18 }}
          transition={{ delay: .28, duration: .42 }}
        />
      </motion.svg>
      {active && <motion.span className="absolute inset-0 rounded-full bg-[color:var(--sky)]" initial={{ scale: 0, opacity: .7 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: .8, repeat: Infinity, repeatDelay: 1.2 }} />}
    </span>
  );
}

function createOrderId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `bld-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function copyOrderText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Copy is unavailable.');
}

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
      <div className="mb-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[color:var(--text)]">Useful now · Kigali</p>
          <span className="whitespace-nowrap rounded-full bg-[color:var(--paper)] px-2.5 py-1 text-[10px] font-semibold text-[color:var(--ink)]">{formatKigaliTime(currentTime)} · {moment.windowLabel}</span>
        </div>
        <h3 className="mt-2 font-display text-xl text-[color:var(--text)]">{moment.title}</h3>
        <p className="mt-1 text-[11px] leading-4 text-[color:var(--text-soft)]">{moment.description}</p>
        <p className="mt-2 text-[11px] leading-4 text-[color:var(--text-soft)]">
          {source === 'snapshot'
            ? 'Saved catalog · confirm current prices and availability on WhatsApp.'
            : 'Suggestions follow local time and date, using the current catalog—not live sales counts.'}
        </p>
      </div>
      {inventoryNote && (
        <p className="mb-3 rounded-lg bg-[color:var(--sky)]/30 px-3 py-2 text-[10px] leading-4 text-[color:var(--text)]">
          {inventoryNote}
        </p>
      )}
      {loading && (
        <div className="space-y-2" aria-label="Loading quick picks">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-xl border border-[color:var(--line)] p-2">
              <div className="h-14 w-14 animate-pulse rounded-lg bg-[color:var(--surface)]" />
              <div className="flex-1 space-y-2"><div className="h-3 w-3/4 animate-pulse rounded bg-[color:var(--surface)]" /><div className="h-3 w-1/3 animate-pulse rounded bg-[color:var(--surface)]" /></div>
            </div>
          ))}
        </div>
      )}
      {!loading && error && (
        <p role="alert" className="rounded-xl border border-[color:var(--line)] px-3 py-2 text-xs text-[color:var(--text)]">
          {error}
        </p>
      )}
      {!loading && !error && products.length > 0 && (
        <ul className="space-y-2">
          {products.map((product) => (
            <li key={product.id} className="flex items-center gap-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-2">
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--paper)]">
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
                <p className="line-clamp-2 text-xs font-semibold leading-4 text-[color:var(--text)]">{product.name}</p>
                <p className="mt-1 text-xs font-bold text-[color:var(--text)]">RWF {Number(product.price).toLocaleString()}</p>
                <p className="mt-0.5 text-[10px] text-[color:var(--text-soft)]">
                  {product.availability === 'in-stock' ? 'Available now' : product.availability === 'low-stock' ? 'Limited availability' : 'Confirming availability'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHaptic('pop');
                  onAdd(product);
                }}
                className="morph-control inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-[color:var(--sky)] px-3 py-2 text-[10px] font-bold text-[color:var(--ink)]"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && products.length === 0 && (
        <p className="rounded-xl border border-[color:var(--line)] px-3 py-3 text-xs text-[color:var(--text-soft)]">
          No quick picks are available right now. Browse the full shop to see what’s on the shelves.
        </p>
      )}
    </section>
  );
}

export function CartDrawer({ open, onClose }) {
  const { items, addItem, removeItem, updateQty, clearCart, saveOrder, repeatLastOrder, hasLastOrder, totalItems, totalPrice } = useCart();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState('zindiro-doorstep');
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogSource, setCatalogSource] = useState('');
  const [quickPicksLoading, setQuickPicksLoading] = useState(false);
  const [quickPicksError, setQuickPicksError] = useState('');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [orderStatus, setOrderStatus] = useState('idle');
  const [checkoutOrderId, setCheckoutOrderId] = useState('');
  const [removingId, setRemovingId] = useState(null);
  const drawerRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    drawerRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);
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
    });
  };

  const handleRemoveItem = (itemId) => {
    playHaptic('pop');
    if (reducedMotion) {
      removeItem(itemId);
      return;
    }
    setRemovingId(itemId);
    window.setTimeout(() => {
      removeItem(itemId);
      setRemovingId(null);
    }, 380);
  };

  const createCheckoutPayload = () => {
    const orderId = checkoutOrderId || createOrderId();
    if (!checkoutOrderId) setCheckoutOrderId(orderId);
    const message = `${buildWhatsAppMessage(items, totalPrice, selectedNeighborhood, customerName)}\n\nOrder reference: ${orderId}`;
    return {
      message,
      url: getWhatsAppUrl(message),
      order: {
        id: orderId,
        createdAt: new Date().toISOString(),
        status: 'whatsapp-handoff',
        items: items.map(({ id, name, imageUrl, imageFallbackUrl, price, qty }) => ({
          id,
          name,
          imageUrl,
          imageFallbackUrl,
          price,
          qty
        })),
        totalPrice,
        totalItems,
        customerName: customerName.trim(),
        neighborhood: selectedNeighborhood.name,
        deliveryWindow: selectedNeighborhood.time,
        deliveryFare: selectedNeighborhood.fare
      }
    };
  };

  const handleOrderWhatsApp = () => {
    if (!items.length) return;
    playHaptic('pop');
    setOrderStatus('sending');
    const whatsappWindow = window.open('', '_blank');
    if (!whatsappWindow) {
      setOrderStatus('blocked');
      return;
    }

    const { order, url } = createCheckoutPayload();

    if (!saveOrder(order)) {
      whatsappWindow.close();
      setOrderStatus('failed');
      return;
    }

    try {
      whatsappWindow.opener = null;
      whatsappWindow.location.replace(url);
    } catch {
      whatsappWindow.close();
      setOrderStatus('blocked');
      return;
    }

    clearCart();
    setOrderStatus('sent');
    setCheckoutOrderId('');
    setShowConfirm(false);
    setShowReceiptPreview(false);
    setCustomerName('');
    onClose();
  };

  const handleCopyOrder = async () => {
    if (!items.length) return;
    try {
      await copyOrderText(createCheckoutPayload().message);
      playHaptic('click');
      setOrderStatus('copied');
    } catch {
      setOrderStatus('copy-failed');
    }
  };

  const handleShareOrder = async () => {
    if (!items.length || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `${STORE.name} order`,
        text: createCheckoutPayload().message
      });
      setOrderStatus('shared');
    } catch (error) {
      if (error?.name !== 'AbortError') setOrderStatus('share-failed');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="focus-backdrop fixed inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping basket"
            tabIndex={-1}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[color:var(--line)] bg-[color:var(--paper)] shadow-2xl dark:bg-[color:var(--ink)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[color:var(--line)] px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[color:var(--brand)]" />
                <h2 className="text-base font-bold text-[color:var(--text)]">
                  Your Basket
                </h2>
                {totalItems > 0 && (
                  <span className="rounded-full bg-[color:var(--sky)] px-2.5 py-0.5 text-xs font-bold text-[color:var(--ink)]">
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
                className="morph-control icon-control h-8 w-8"
                aria-label="Close cart"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items & Agaseke Delivery Section */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {items.length === 0 ? (
                <div className="space-y-6">
                  <div className="rounded-2xl bg-[color:var(--surface)] p-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--sky)] text-[color:var(--ink)] shadow-sm">
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-2xl text-[color:var(--text)]">Your basket is empty.</h3>
                    <p className="mt-1 text-xs leading-5 text-[color:var(--text-soft)]">
                      Explore fresh groceries, Rwandan snacks, and daily home essentials.
                    </p>
                    <Link
                      to="/products"
                      onClick={onClose}
                      className="btn-primary mt-5 inline-flex items-center gap-2 text-xs"
                    >
                      Browse the shelves <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {hasLastOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          playHaptic('click');
                          repeatLastOrder();
                        }}
                        className="morph-control mt-2 inline-flex items-center gap-2 rounded-full border border-[color:var(--line)] px-4 py-2 text-xs font-bold text-[color:var(--text)]"
                      >
                        Repeat last basket <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-center text-[11px] text-[color:var(--text-soft)]">Open the catalog when you are ready to add something.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Agaseke Neighborhood Delivery Estimator */}
                  <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[color:var(--text)]">
                        <motion.span key={selectedNeighborhoodId} className="inline-flex" initial={reducedMotion ? false : { y: -22, scale: .75, opacity: 0 }} animate={reducedMotion ? undefined : { y: [0, -8, 0, -4, 0], scale: [1.08, .96, 1.04, .99, 1], opacity: 1 }} transition={{ duration: .68, times: [0, .35, .58, .78, 1] }}>
                          <MapPin className="h-3.5 w-3.5 text-[color:var(--brand)]" />
                        </motion.span>
                        Delivery Destination:
                      </span>
                      <span className="text-[10px] font-bold text-[color:var(--text)]">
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
                        className="w-full appearance-none rounded-xl border border-[color:var(--line)] bg-[color:var(--paper)] px-3 py-2 text-xs font-semibold text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--sky)] dark:bg-[color:var(--ink)]"
                      >
                        {KIGALI_NEIGHBORHOODS.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name} — {n.time}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[color:var(--text-soft)]" />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-[color:var(--text-soft)]">
                      <span>Estimated delivery:</span>
                      <span className="font-bold text-[color:var(--text)]">{selectedNeighborhood.time}</span>
                    </div>
                  </div>

                  {/* Optional Customer Name Input */}
                  <div className="px-1">
                    <label className="floating-field">
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder=" "
                      />
                      <span>Your name for the order · optional</span>
                    </label>
                  </div>

                  {/* Cart Items List */}
                  <ul className="space-y-3">
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={removingId === item.id ? { x: 250, y: -54, scale: .25, rotate: 18, opacity: 0 } : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                        exit={{ x: 250, y: -54, scale: .2, rotate: 18, opacity: 0 }}
                        transition={{ duration: .38, ease: [.4, 0, 1, 1] }}
                        className="flex gap-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3"
                      >
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--paper)]">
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
                            <h3 className="text-xs font-bold leading-tight text-[color:var(--text)]">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              disabled={removingId === item.id}
                              className="morph-control flex-shrink-0 rounded-lg p-1 text-[color:var(--text-soft)] hover:bg-[color:var(--sky)] hover:text-[color:var(--ink)]"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {Number(item.price) > 0 && (
                            <p className="mt-0.5 text-[11px] text-[color:var(--text-soft)]">
                              RWF {Number(item.price).toLocaleString()} each
                            </p>
                          )}
                          <div className="mt-1 flex items-center justify-between">
                            <div className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--line)] bg-[color:var(--paper)] dark:bg-[color:var(--ink)]">
                              <button
                                type="button"
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty - 1);
                                }}
                                disabled={item.qty <= 1}
                                className="morph-control inline-flex h-7 w-7 items-center justify-center rounded-l-lg text-[color:var(--text-soft)] disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[1.5rem] text-center text-xs font-bold text-[color:var(--text)]">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty + 1);
                                }}
                                className="morph-control inline-flex h-7 w-7 items-center justify-center rounded-r-lg text-[color:var(--text-soft)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            {Number(item.price) > 0 && (
                              <span className="text-xs font-bold text-[color:var(--text)]">
                                RWF {(Number(item.price) * item.qty).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>

                  <details className="group rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3">
                    <summary className="cursor-pointer list-none text-xs font-black text-[color:var(--text)]">Need one useful extra?<ChevronDown className="float-right h-4 w-4 transition group-open:rotate-180" /></summary>
                    <div className="mt-4 border-t border-[color:var(--line)] pt-4">
                      <CartRecommendations currentTime={currentTime} moment={shoppingMoment} inventoryNote={momentInventoryNote} loading={quickPicksLoading} error={quickPicksError} products={quickPicks} source={catalogSource} onAdd={addQuickPick} />
                    </div>
                  </details>
                </div>
              )}
            </div>

            {/* Footer with Subtotal & WhatsApp Ordering */}
            {items.length > 0 && (
              <div className="border-t border-[color:var(--line)] bg-[color:var(--surface)] px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-left">
                    <span className="block text-xs text-[color:var(--text-soft)]">
                      {totalItems} item{totalItems !== 1 ? 's' : ''} in basket
                    </span>
                    <span className="text-[10px] font-bold text-[color:var(--text)]">
                      {selectedNeighborhood.name}
                    </span>
                  </div>
                  {totalPrice > 0 && (
                    <div className="text-right">
                      <span className="block text-[10px] font-bold uppercase text-[color:var(--text-soft)]">Total Basket</span>
                      <span className="font-mono text-base font-extrabold text-[color:var(--text)]">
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
                    className="morph-control inline-flex items-center justify-center gap-1.5 rounded-full border border-[color:var(--line)] bg-[color:var(--paper)] px-3.5 py-3 text-xs font-bold text-[color:var(--ink)] dark:bg-[color:var(--ink)] dark:text-[color:var(--paper)]"
                    title="View printable receipt preview"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Receipt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playHaptic('pop');
                      setOrderStatus('idle');
                      setCheckoutOrderId(createOrderId());
                      setShowConfirm(true);
                    }}
                    className="checkout-wake morph-control relative inline-flex flex-1 items-center justify-center gap-2 overflow-visible rounded-full bg-[color:var(--ink)] px-5 py-3 text-sm font-bold text-[color:var(--paper)] shadow-sm dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]"
                  >
                    <CheckoutGlyph />
                    <span>Review checkout</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playHaptic('pop');
                    clearCart();
                  }}
                  className="morph-control mt-2.5 w-full text-center text-[11px] font-semibold text-[color:var(--text-soft)] hover:text-[color:var(--text)]"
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
                className="focus-backdrop fixed inset-0 z-[60] flex items-center justify-center px-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowReceiptPreview(false)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="relative w-full max-w-sm rounded-2xl border border-[color:var(--line)] bg-[color:var(--paper)] p-6 font-mono text-xs text-[color:var(--ink)] shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Receipt Header */}
                  <div className="border-b border-dashed border-[color:var(--line)] pb-4 text-center">
                    <p className="text-sm font-black uppercase tracking-wider text-[color:var(--ink)]">Boutique La Différence</p>
                    <p className="text-[10px] text-[color:var(--ink-muted)]">{STORE.addressLine} · {STORE.landmark}</p>
                    <p className="text-[10px] text-[color:var(--ink-muted)]">{STORE.phoneDisplay}</p>
                    <p className="mt-2 text-[10px] text-[color:var(--ink-muted)]">{currentTime.toLocaleString('en-GB')}</p>
                    {customerName && <p className="mt-1 font-bold text-xs">Customer: {customerName}</p>}
                  </div>

                  {/* Receipt Items */}
                  <div className="max-h-60 space-y-1.5 overflow-y-auto border-b border-dashed border-[color:var(--line)] py-4">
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
                    <div className="flex justify-between text-sm font-bold text-[color:var(--ink)]">
                      <span>GRAND TOTAL:</span>
                      <span>RWF {totalPrice.toLocaleString()}</span>
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] text-[color:var(--ink-muted)]">
                      <span>Destination:</span>
                      <span className="font-bold">{selectedNeighborhood.name}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-[color:var(--ink-muted)]">
                      <span>Delivery est.:</span>
                      <span>{selectedNeighborhood.time}</span>
                    </div>
                  </div>

                  {/* Receipt Footer */}
                  <div className="space-y-1 border-t border-dashed border-[color:var(--line)] pt-3 text-center text-[10px] text-[color:var(--ink-muted)]">
                    <p>MTN MoMo & Airtel Money accepted</p>
                    <p className="handwritten-note text-base italic text-[color:var(--ink)]">Murakoze cyane!</p>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReceiptPreview(false)}
                      className="morph-control flex-1 rounded-xl border border-[color:var(--line)] py-2 text-xs font-bold text-[color:var(--ink)]"
                    >
                      Close Slip
                    </button>
                    <button
                      type="button"
                      onClick={handleOrderWhatsApp}
                      className="morph-control flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[color:var(--ink)] py-2 text-xs font-bold text-[color:var(--paper)]"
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
                className="focus-backdrop fixed inset-0 z-[60] flex items-center justify-center px-4"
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
                  className="w-full max-w-sm overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--paper)] p-6 shadow-xl dark:bg-[color:var(--ink)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--sky)] text-[color:var(--ink)]">
                      <CheckoutGlyph active />
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[color:var(--text)]">
                      Send this basket to WhatsApp?
                    </h3>
                    <p className="mt-1 text-xs text-[color:var(--text-soft)]">
                      Your basket clears only after WhatsApp opens for <strong className="text-[color:var(--text)]">{selectedNeighborhood.name}</strong>. A private copy is then saved in this browser.
                    </p>
                    {orderStatus === 'failed' && (
                      <p role="alert" className="mt-3 w-full rounded-xl border border-[color:var(--line)] px-3 py-2 text-left text-[11px] text-[color:var(--text)]">
                        This browser could not save the order history. Your basket is still here. Check that private browsing or storage blocking is disabled, then try again.
                      </p>
                    )}
                    {orderStatus === 'blocked' && (
                      <p role="alert" className="mt-3 w-full rounded-xl border border-[color:var(--line)] px-3 py-2 text-left text-[11px] text-[color:var(--text)]">
                        WhatsApp was blocked, so your basket was kept. Allow pop-ups and try again, or copy/share the order below.
                      </p>
                    )}
                    {orderStatus === 'copied' && <p role="status" className="mt-3 text-[11px] font-bold text-[color:var(--text)]">Order copied. Paste it into WhatsApp when ready.</p>}
                    {orderStatus === 'shared' && <p role="status" className="mt-3 text-[11px] font-bold text-[color:var(--text)]">Share sheet opened. Your basket is still here until WhatsApp checkout succeeds.</p>}
                    {(orderStatus === 'copy-failed' || orderStatus === 'share-failed') && <p role="alert" className="mt-3 text-[11px] text-[color:var(--text)]">That fallback is unavailable in this browser. Your basket is unchanged.</p>}

                    {/* Order preview */}
                    <div className="mt-4 w-full rounded-xl bg-[color:var(--surface)] p-3 text-left">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[color:var(--text-soft)]">
                        Basket Breakdown ({totalItems} items)
                      </p>
                      <ul className="space-y-1 max-h-36 overflow-y-auto">
                        {items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between text-xs text-[color:var(--text-soft)]"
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
                        <div className="mt-2 flex items-center justify-between border-t border-[color:var(--line)] pt-2 text-xs font-bold text-[color:var(--text)]">
                          <span>Total</span>
                          <span>RWF {totalPrice.toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex w-full gap-2">
                      <button
                        type="button"
                        onClick={() => setShowConfirm(false)}
                        className="morph-control flex-1 rounded-full border border-[color:var(--line)] px-4 py-2.5 text-xs font-semibold text-[color:var(--text)]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleOrderWhatsApp}
                        disabled={orderStatus === 'sending'}
                        className="morph-control inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-bold text-[color:var(--paper)] disabled:cursor-wait disabled:opacity-60 dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]"
                      >
                        <CheckoutGlyph />
                        Save &amp; open WhatsApp
                      </button>
                    </div>
                    <div className={`mt-2 grid w-full gap-2 ${typeof navigator.share === 'function' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <button type="button" onClick={handleCopyOrder} className="morph-control inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--line)] px-4 py-2.5 text-xs font-bold text-[color:var(--text)]">
                        <Copy className="h-3.5 w-3.5" /> Copy order
                      </button>
                      {typeof navigator.share === 'function' && (
                        <button type="button" onClick={handleShareOrder} className="morph-control inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--line)] px-4 py-2.5 text-xs font-bold text-[color:var(--text)]">
                          <Share2 className="h-3.5 w-3.5" /> Share
                        </button>
                      )}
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
