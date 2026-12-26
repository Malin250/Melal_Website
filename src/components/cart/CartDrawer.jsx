import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { PixelProductImage } from '../effects/PixelProductImage.jsx';
import { PriceEnquiry } from '../products/PriceEnquiry.jsx';
import { hasProductPrice, formatProductPrice } from '../../utils/productPrice.js';
import { playHaptic } from '../../utils/audioHaptics.js';

function ClearBasket({ onClear }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="mt-2.5 text-center text-xs font-semibold">
      {confirming && <p role="status">Remove all items from your basket?</p>}
      <div className="flex justify-center gap-4">
        <button type="button" aria-expanded={confirming} onClick={() => setConfirming(!confirming)} className="morph-control min-h-11 px-4 text-[color:var(--text-soft)] hover:text-[color:var(--text)]">
          {confirming ? 'Keep items' : 'Clear basket'}
        </button>
        {confirming && (
          <button type="button" onClick={() => { playHaptic('pop'); onClear(); }} className="morph-control min-h-11 px-4 underline underline-offset-4">
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}

export function CartDrawer({ open, onClose }) {
  const { items, removeItem, updateQty, clearCart, repeatLastOrder, hasLastOrder, totalItems, totalPrice, hasUnpricedItems } = useCart();
  const { user, loading: authLoading } = useAuth();
  const drawerRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const returnFocus = document.activeElement;
    drawerRef.current?.querySelector('.cart-close')?.focus({ preventScroll: true });
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = drawerRef.current?.querySelectorAll('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !drawerRef.current.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current.contains(document.activeElement))) {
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
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="cart-backdrop focus-backdrop fixed inset-0"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
          />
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
            className="cart-drawer"
          >
            <header className="cart-drawer-header">
              <h2>Shopping basket</h2>
              <span className="cart-count" aria-live="polite">{totalItems}</span>
              <button type="button" onClick={onClose} className="cart-close" aria-label="Close basket">
                <X size={22} aria-hidden="true" />
              </button>
            </header>

            <div data-lenis-prevent className="cart-drawer-scroll">
              {items.length > 0 && !authLoading && !user && (
                <p className="rounded-lg border border-[color:var(--line)] bg-[color:var(--surface)] px-3 py-3 text-sm leading-6 text-[color:var(--text-soft)]">
                  <Link to="/account" onClick={onClose} className="font-semibold text-[color:var(--text)] underline underline-offset-4">Sign in to save orders across devices.</Link> Guest checkout is available.
                </p>
              )}
              {items.length === 0 ? (
                <section className="cart-empty-card">
                  <ShoppingBag size={40} strokeWidth={1.5} aria-hidden="true" />
                  <h3>Your basket is empty</h3>
                  <p>Add groceries and home essentials from the catalog.</p>
                  <Link to="/products" onClick={onClose} className="cart-primary">
                    Browse products <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link to="/orders" onClick={onClose} className="cart-secondary">Check past orders</Link>
                  {hasLastOrder && (
                    <button type="button" onClick={() => { playHaptic('click'); repeatLastOrder(); }} className="cart-secondary">
                      Repeat last basket <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </section>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.id} className="cart-item flex gap-3 rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)] p-3">
                      <div className="cart-product-image h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--bg-card)]">
                        <PixelProductImage product={item} className="p-1" />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-xs font-bold leading-tight text-[color:var(--text)]"><Link to={`/products/${encodeURIComponent(item.id)}`} onClick={onClose}>{item.name}</Link></h3>
                          <button type="button" onClick={() => { playHaptic('pop'); removeItem(item.id); }} className="morph-control inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-[color:var(--text-soft)]" aria-label={`Remove ${item.name}`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[color:var(--text-soft)]">{hasProductPrice(item.price) ? formatProductPrice(item.price) : 'Price on request'}{hasProductPrice(item.price) ? ' each' : ''}</p>
                        {!hasProductPrice(item.price) && <PriceEnquiry product={item} quantity={item.qty} />}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--line)] bg-[color:var(--bg-card)]">
                            <button type="button" onClick={() => { playHaptic('click'); updateQty(item.id, item.qty - 1); }} disabled={item.qty <= 1} aria-label={`Decrease ${item.name} quantity`} className="morph-control inline-flex h-11 w-11 items-center justify-center rounded-l-lg text-[color:var(--text-soft)] disabled:opacity-30">
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[1.5rem] text-center text-xs font-bold text-[color:var(--text)]">{item.qty}</span>
                            <button type="button" onClick={() => { playHaptic('click'); updateQty(item.id, item.qty + 1); }} disabled={item.qty >= 100} aria-label={`Increase ${item.name} quantity`} className="morph-control inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-[color:var(--text-soft)]">
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {hasProductPrice(item.price) && <span className="text-xs font-bold text-[color:var(--text)]">RWF {(Number(item.price) * item.qty).toLocaleString()}</span>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <footer data-lenis-prevent className="cart-drawer-footer">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-[color:var(--text-soft)]">{totalItems} item{totalItems !== 1 ? 's' : ''} in basket</span>
                  {totalPrice > 0 && (
                    <span className="text-right">
                      <span className="block text-[10px] font-bold uppercase text-[color:var(--text-soft)]">{hasUnpricedItems ? 'Priced items subtotal' : 'Listed subtotal'}</span>
                      <span className="font-mono text-base font-extrabold text-[color:var(--text)]">RWF {totalPrice.toLocaleString()}</span>
                    </span>
                  )}
                </div>
                <p className="mb-3 text-[11px] leading-5 text-[color:var(--text-soft)]">
                  {hasUnpricedItems
                    ? 'Some prices need confirmation. The shop will confirm all prices, stock, and delivery before accepting your request.'
                    : 'Catalog prices and availability are confirmed by the shop before accepting your request.'}
                </p>
                <Link to="/checkout" onClick={onClose} className="checkout-wake cart-primary">
                  Continue to checkout <ArrowRight className="h-4 w-4" />
                </Link>
                <ClearBasket key={totalItems} onClear={clearCart} />
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
