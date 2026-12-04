import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, Copy, FileText, MapPin, MessageCircle, Minus, Plus, Share2, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDeliveryLocation } from '../../context/DeliveryLocationContext.jsx';
import { DEFAULT_NEIGHBORHOOD_ID, KIGALI_NEIGHBORHOODS } from '../../config/delivery.js';
import { formatKigaliTime, getMomentInventoryNote, getShoppingMoment, getTimeBasedPicks } from './shoppingMoment.js';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { PixelProductImage } from '../effects/PixelProductImage.jsx';
import { playHaptic } from '../../utils/audioHaptics.js';
import { getWhatsAppUrl, STORE } from '../../config/store.js';
import { formatProductPrice, hasProductPrice } from '../../utils/productPrice.js';

function CheckoutGlyph({ active = false }) {
  const reducedMotion = useReducedMotion();
  return (
    <span className="relative flex h-6 w-6 items-center justify-center" aria-hidden="true">
      <motion.svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" initial={reducedMotion ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="m8 12.2 2.5 2.5L16.4 9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
      {active && !reducedMotion && <motion.span className="absolute inset-0 rounded-full bg-[color:var(--sky)]" initial={{ scale: 0, opacity: .7 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: .8, repeat: Infinity, repeatDelay: 1.2 }} />}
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

function buildWhatsAppMessage(items, totalPrice, neighborhood, customerName, deliveryDetails) {
  const hasUnpricedItems = items.some((item) => !hasProductPrice(item.price));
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
        : ' — price to confirm';
    lines.push(`• ${item.name} × ${item.qty}${lineTotal}`);
  });

  if (totalPrice > 0) {
    lines.push('', `💰 ${hasUnpricedItems ? 'Priced items subtotal' : 'Total Basket'}: RWF ${totalPrice.toLocaleString()}`);
  }
  if (hasUnpricedItems) lines.push('Please confirm prices for the remaining items and the final total.');

  if (neighborhood) {
    lines.push(
      '',
      `📍 Destination: ${neighborhood.name}`,
      ...(deliveryDetails ? [`🏠 Directions / landmark: ${deliveryDetails}`] : []),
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
    <section className="cart-recommendations" aria-label="Time-aware picks">
      <div className="mb-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[color:var(--text)]">Useful now · Kigali</p>
          <span className="whitespace-nowrap rounded-full bg-[color:var(--bg-card)] px-2.5 py-1 text-[10px] font-semibold text-[color:var(--text)]">{formatKigaliTime(currentTime)} · {moment.windowLabel}</span>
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
              <div className="cart-product-image h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--bg-card)]">
                <PixelProductImage product={product} className="p-1" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold leading-4 text-[color:var(--text)]">{product.name}</p>
                <p className="mt-1 text-xs font-bold text-[color:var(--text)]">{formatProductPrice(product.price)}</p>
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
                className="morph-control inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-[color:var(--sky)] px-3 py-2 text-[10px] font-bold text-[color:var(--text-on-accent)]"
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
  const { items, addItem, removeItem, updateQty, clearCart, saveOrder, repeatLastOrder, hasLastOrder, totalItems, totalPrice, hasUnpricedItems } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { location: preferredLocation, loading: locationLoading, error: locationError, saveLocation } = useDeliveryLocation();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState(DEFAULT_NEIGHBORHOOD_ID);
  const [deliveryDetails, setDeliveryDetails] = useState('');
  const [locationEdited, setLocationEdited] = useState(false);
  const [saveLocationWithOrder, setSaveLocationWithOrder] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogSource, setCatalogSource] = useState('');
  const [quickPicksLoading, setQuickPicksLoading] = useState(false);
  const [quickPicksError, setQuickPicksError] = useState('');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [orderStatus, setOrderStatus] = useState('idle');
  const [checkoutOrderId, setCheckoutOrderId] = useState('');
  const drawerRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const accountName = user?.displayName?.trim()
    || user?.providerData?.map((profile) => profile.displayName?.trim()).find(Boolean)
    || '';
  const orderCustomerName = accountName || customerName.trim();

  useEffect(() => {
    if (!open) return undefined;
    const returnFocus = document.activeElement;
    drawerRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && orderStatus !== 'saving-location') onClose();
      if (event.key !== 'Tab') return;
      const modals = document.querySelectorAll('.basket-modal-card');
      const dialog = modals[modals.length - 1] || drawerRef.current;
      const focusable = dialog?.querySelectorAll('button:not(:disabled), a[href], input, select, textarea, summary, [tabindex="0"]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
    };
  }, [open, onClose, orderStatus]);
  const catalogLoaded = useRef(false);

  const selectedNeighborhood = useMemo(
    () => KIGALI_NEIGHBORHOODS.find((n) => n.id === selectedNeighborhoodId) || KIGALI_NEIGHBORHOODS[0],
    [selectedNeighborhoodId]
  );

  useEffect(() => {
    setSelectedNeighborhoodId(preferredLocation?.neighborhoodId || DEFAULT_NEIGHBORHOOD_ID);
    setDeliveryDetails(preferredLocation?.details || '');
    setLocationEdited(false);
    setSaveLocationWithOrder(false);
  }, [user?.uid]);

  useEffect(() => {
    setCustomerName(accountName);
  }, [user?.uid, accountName]);

  useEffect(() => {
    if (!locationEdited && preferredLocation) {
      setSelectedNeighborhoodId(preferredLocation.neighborhoodId);
      setDeliveryDetails(preferredLocation.details);
    }
  }, [preferredLocation, locationEdited]);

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
    removeItem(itemId);
  };

  const createCheckoutPayload = () => {
    const orderId = checkoutOrderId || createOrderId();
    if (!checkoutOrderId) setCheckoutOrderId(orderId);
    const message = `${buildWhatsAppMessage(items, totalPrice, selectedNeighborhood, orderCustomerName, deliveryDetails)}\n\nOrder reference: ${orderId}`;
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
        hasUnpricedItems,
        totalItems,
        customerName: orderCustomerName,
        neighborhood: selectedNeighborhood.name,
        deliveryDetails,
        deliveryWindow: selectedNeighborhood.time,
        deliveryFare: selectedNeighborhood.fare
      }
    };
  };

  const handleOrderWhatsApp = async () => {
    if (!items.length) return;
    playHaptic('pop');
    setOrderStatus('sending');
    const whatsappWindow = window.open('', '_blank');
    if (!whatsappWindow) {
      setOrderStatus('blocked');
      return;
    }

    const { order, url } = createCheckoutPayload();

    if (user && saveLocationWithOrder && !preferredLocation) {
      setOrderStatus('saving-location');
      try {
        await saveLocation({ neighborhoodId: selectedNeighborhoodId, details: deliveryDetails });
      } catch {
        // Keep the WhatsApp order available if saving the preference fails.
      }
    }

    try {
      whatsappWindow.opener = null;
      whatsappWindow.location.replace(url);
    } catch {
      whatsappWindow.close();
      setOrderStatus('blocked');
      return;
    }

    // Opening WhatsApp stays tied to the click, even if saving history is unavailable.
    let historySaved = false;
    try {
      historySaved = saveOrder(order);
    } catch {
      // A history failure must not interrupt a WhatsApp handoff that already opened.
    }
    clearCart();
    setOrderStatus(historySaved ? 'sent' : 'sent-history-failed');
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
            className="cart-backdrop focus-backdrop fixed inset-0 z-50"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={() => { if (orderStatus !== 'saving-location') onClose(); }}
          />

          {/* Drawer */}
          <motion.aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping basket"
            tabIndex={-1}
            initial={reducedMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reducedMotion ? undefined : { x: '100%' }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 235, damping: 29, mass: 1.05 }}
            className="cart-drawer fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[color:var(--line)] bg-[color:var(--bg-page)] shadow-2xl"
          >
            {/* Header */}
            <div className="cart-drawer-header flex items-center justify-between border-b border-[color:var(--line)] px-5 py-4">
              <div>
                <p className="cart-drawer-kicker">YOUR EVERYDAY / YOUR BASKET</p>
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-[color:var(--brand)]" />
                  <h2 className="text-base font-bold text-[color:var(--text)]">The good stuff.</h2>
                {totalItems > 0 && (
                  <span className="rounded-full bg-[color:var(--sky)] px-2.5 py-0.5 text-xs font-bold text-[color:var(--text-on-accent)]">
                    {totalItems}
                  </span>
                )}
                </div>
              </div>
              <button
                type="button"
                disabled={orderStatus === 'saving-location'}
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
            <div data-lenis-prevent className="cart-drawer-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {!authLoading && !user && <p className="rounded-lg border border-[color:var(--line)] bg-[color:var(--surface)] px-3 py-3 text-base leading-6 text-[color:var(--text-soft)]"><Link to="/account" onClick={onClose} className="font-semibold text-[color:var(--text)] underline underline-offset-4">Sign in to save orders across devices.</Link> It’s optional — you can keep ordering as a guest.</p>}
              {items.length === 0 ? (
                <div className="space-y-6">
                  <div className="cart-empty-card rounded-2xl bg-[color:var(--surface)] p-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--sky)] text-[color:var(--text-on-accent)] shadow-sm">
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
                  <CartRecommendations currentTime={currentTime} moment={shoppingMoment} inventoryNote={momentInventoryNote} loading={quickPicksLoading} error={quickPicksError} products={quickPicks.slice(0, 2)} source={catalogSource} onAdd={addQuickPick} />
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Agaseke Neighborhood Delivery Estimator */}
                  <div className="cart-delivery-card rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3.5">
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
                          setLocationEdited(true);
                          setSelectedNeighborhoodId(e.target.value);
                        }}
                        className="w-full appearance-none rounded-xl border border-[color:var(--line)] bg-[color:var(--bg-card)] px-3 py-2 text-xs font-semibold text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--sky)]"
                      >
                        {KIGALI_NEIGHBORHOODS.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name} — {n.time}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[color:var(--text-soft)]" />
                    </div>

                    <label className="mt-3 block px-0.5 text-[10px] font-semibold text-[color:var(--text)]">
                      <span className="mb-1 block">Street, building, or nearby landmark · optional</span>
                      <input
                        type="text"
                        maxLength={180}
                        autoComplete="street-address"
                        value={deliveryDetails}
                        onChange={(event) => {
                          setLocationEdited(true);
                          setDeliveryDetails(event.target.value);
                        }}
                        placeholder="e.g. Blue gate near the market"
                        className="w-full rounded-xl border border-[color:var(--line)] bg-[color:var(--bg-card)] px-3 py-2 text-xs font-medium text-[color:var(--text)] outline-none focus:ring-2 focus:ring-[color:var(--sky)]"
                      />
                    </label>
                    {user && !locationLoading && !preferredLocation && !locationError && (
                      <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-xl border border-[color:var(--line)] bg-[color:var(--bg-card)] p-3 text-[11px] leading-relaxed text-[color:var(--text)]">
                        <input type="checkbox" className="mt-0.5 accent-[color:var(--brand)]" checked={saveLocationWithOrder} onChange={(event) => setSaveLocationWithOrder(event.target.checked)} />
                        <span>Save this as my preferred delivery location so it’s ready next time. You can edit it anytime in your account.</span>
                      </label>
                    )}
                    {preferredLocation && <p className="mt-2 px-1 text-[10px] text-[color:var(--text-soft)]">Your saved delivery location is selected. Edit it anytime from your account.</p>}
                    {user && locationError && <p role="status" className="mt-2 px-1 text-[10px] text-[color:var(--text-soft)]">Your saved location could not be checked. You can continue ordering; manage it from your account.</p>}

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
                        maxLength={80}
                        autoComplete="name"
                        value={accountName || customerName}
                        readOnly={Boolean(accountName)}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder=" "
                      />
                      <span>{accountName ? 'Name from your account' : 'Your name for the order · optional'}</span>
                    </label>
                  </div>

                  {/* Cart Items List */}
                  <ul className="space-y-3">
                    <AnimatePresence>
                      {items.map((item, index) => (
                        <motion.li
                        key={item.id}
                        initial={reducedMotion ? { opacity: 0.65 } : { opacity: 0, y: 18 }}
                        animate={{ opacity: 1, x: 0, y: 0 }}
                        exit={reducedMotion ? { opacity: 0 } : { x: 24, opacity: 0, transition: { duration: 0.6, delay: 0 } }}
                        transition={{ duration: 0.65, delay: reducedMotion ? 0 : Math.min(index * 0.065, 0.26), ease: [0.22, 1, 0.36, 1] }}
                        className="cart-item flex gap-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3"
                      >
                        <div className="cart-product-image h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--bg-card)]">
                          <PixelProductImage product={item} className="p-1" />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-bold leading-tight text-[color:var(--text)]">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="morph-control flex-shrink-0 rounded-lg p-1 text-[color:var(--text-soft)] hover:bg-[color:var(--sky)] hover:text-[color:var(--ink)]"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {!hasProductPrice(item.price) && <p className="mt-0.5 text-[11px] text-[color:var(--text-soft)]">Price confirmed in chat</p>}
                          {Number(item.price) > 0 && (
                            <p className="mt-0.5 text-[11px] text-[color:var(--text-soft)]">
                              RWF {Number(item.price).toLocaleString()} each
                            </p>
                          )}
                          <div className="mt-1 flex items-center justify-between">
                            <div className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--line)] bg-[color:var(--bg-card)]">
                              <motion.button
                                type="button"
                                whileTap={reducedMotion ? undefined : { scale: .88 }}
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty - 1);
                                }}
                                disabled={item.qty <= 1}
                                aria-label={`Decrease ${item.name} quantity`}
                                className="morph-control inline-flex h-7 w-7 items-center justify-center rounded-l-lg text-[color:var(--text-soft)] disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </motion.button>
                              <span className="min-w-[1.5rem] text-center text-xs font-bold text-[color:var(--text)]">
                                {item.qty}
                              </span>
                              <motion.button
                                type="button"
                                aria-label={`Increase ${item.name} quantity`}
                                whileTap={reducedMotion ? undefined : { scale: .88 }}
                                onClick={() => {
                                  playHaptic('click');
                                  updateQty(item.id, item.qty + 1);
                                }}
                                className="morph-control inline-flex h-7 w-7 items-center justify-center rounded-r-lg text-[color:var(--text-soft)]"
                              >
                                <Plus className="h-3 w-3" />
                              </motion.button>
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
              <div className="cart-drawer-footer border-t border-[color:var(--line)] bg-[color:var(--surface)] px-5 py-4">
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
                      <span className="block text-[10px] font-bold uppercase text-[color:var(--text-soft)]">{hasUnpricedItems ? 'Priced items subtotal' : 'Total Basket'}</span>
                      <span className="font-mono text-base font-extrabold text-[color:var(--text)]">
                        RWF {totalPrice.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                {hasUnpricedItems && <p className="mb-3 text-[11px] text-[color:var(--text-soft)]">Some prices need confirmation. The shop will confirm your final total in chat.</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playHaptic('click');
                      setShowReceiptPreview((v) => !v);
                    }}
                    className="morph-control inline-flex items-center justify-center gap-1.5 rounded-full border border-[color:var(--line)] bg-[color:var(--bg-card)] px-3.5 py-3 text-xs font-bold text-[color:var(--text)]"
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
                    className="checkout-wake morph-control relative inline-flex flex-1 items-center justify-center gap-2 overflow-visible rounded-full bg-[color:var(--ink)] px-5 py-3 text-sm font-bold text-white shadow-sm"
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
                className="basket-modal focus-backdrop fixed inset-0 z-[60] flex items-center justify-center px-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowReceiptPreview(false)}
              >
                <motion.div
                  initial={reducedMotion ? { opacity: 0.65 } : { opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 15 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="basket-modal-card relative w-full max-w-sm rounded-2xl border border-[color:var(--line)] bg-[color:var(--bg-card)] p-6 font-mono text-xs text-[color:var(--text-primary)] shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Receipt Header */}
                  <div className="border-b border-dashed border-[color:var(--line)] pb-4 text-center">
                    <p className="text-sm font-black uppercase tracking-wider text-[color:var(--ink)]">Boutique La Différence</p>
                    <p className="text-[10px] text-[color:var(--ink-muted)]">{STORE.addressLine} · {STORE.landmark}</p>
                    <p className="text-[10px] text-[color:var(--ink-muted)]">{STORE.phoneDisplay}</p>
                    <p className="mt-2 text-[10px] text-[color:var(--ink-muted)]">{currentTime.toLocaleString('en-GB')}</p>
                    {orderCustomerName && <p className="mt-1 font-bold text-xs">Customer: {orderCustomerName}</p>}
                  </div>

                  {/* Receipt Items */}
                  <div className="max-h-60 space-y-1.5 overflow-y-auto border-b border-dashed border-[color:var(--line)] py-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex justify-between items-start text-[11px]">
                        <span className="truncate pr-2">{item.name} × {item.qty}</span>
                        <span className="shrink-0 font-bold">
                          {hasProductPrice(item.price) ? `RWF ${(Number(item.price) * item.qty).toLocaleString()}` : 'Price to confirm'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Receipt Totals & Destination */}
                  <div className="py-3 space-y-1 text-xs">
                    <div className="flex justify-between text-sm font-bold text-[color:var(--ink)]">
                      <span>{hasUnpricedItems ? 'PRICED SUBTOTAL:' : 'GRAND TOTAL:'}</span>
                      <span>{totalPrice > 0 ? `RWF ${totalPrice.toLocaleString()}` : 'To confirm'}</span>
                    </div>
                    {hasUnpricedItems && <p className="text-[10px]">Final total confirmed in chat.</p>}
                    <div className="mt-2 flex justify-between text-[10px] text-[color:var(--ink-muted)]">
                      <span>Destination:</span>
                      <span className="font-bold">{selectedNeighborhood.name}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-[color:var(--ink-muted)]">
                      <span>Delivery est.:</span>
                      <span>{selectedNeighborhood.time}</span>
                    </div>
                    {deliveryDetails && <p className="mt-1 text-[10px] text-[color:var(--ink-muted)]">Directions: {deliveryDetails}</p>}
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
                className="basket-modal focus-backdrop fixed inset-0 z-[60] flex items-center justify-center px-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowConfirm(false)}
              >
                <motion.div
                  initial={reducedMotion ? { opacity: 0.65 } : { opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="basket-modal-card w-full max-w-sm overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--bg-card)] p-6 shadow-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--sky)] text-[color:var(--text-on-accent)]">
                      <CheckoutGlyph active />
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[color:var(--text)]">
                      Send this basket to WhatsApp?
                    </h3>
                    <p className="mt-1 text-xs text-[color:var(--text-soft)]">
                      Your basket clears only after WhatsApp opens for <strong className="text-[color:var(--text)]">{selectedNeighborhood.name}</strong>. {user ? 'We then save a copy to your account when the connection is available.' : 'We then save a guest copy in this browser profile when storage is available.'} {saveLocationWithOrder && 'We’ll also save this as your preferred delivery location.'} Opening WhatsApp does not confirm the order; send the message and confirm with the shop.
                    </p>
                    {orderStatus === 'saving-location' && <p role="status" className="mt-3 text-[11px] font-semibold text-[color:var(--text)]">Saving your preferred location…</p>}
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
                          <span>{hasUnpricedItems ? 'Priced items subtotal' : 'Total'}</span>
                          <span>RWF {totalPrice.toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    {hasUnpricedItems && <p className="mt-2 text-[11px] text-[color:var(--text-soft)]">The shop will confirm missing prices and your final total.</p>}
                    <div className="mt-5 flex w-full gap-2">
                      <button
                        type="button"
                        onClick={() => setShowConfirm(false)}
                        disabled={orderStatus === 'saving-location'}
                        className="morph-control flex-1 rounded-full border border-[color:var(--line)] px-4 py-2.5 text-xs font-semibold text-[color:var(--text)]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleOrderWhatsApp}
                        disabled={orderStatus === 'sending' || orderStatus === 'saving-location'}
                        className="morph-control inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60"
                      >
                        <CheckoutGlyph />
                        {orderStatus === 'saving-location' ? 'Saving location…' : 'Open WhatsApp'}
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
