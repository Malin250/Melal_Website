import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, History, ImageOff, RotateCcw, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { playHaptic } from '../utils/audioHaptics.js';

const dateFormatter = new Intl.DateTimeFormat('en-RW', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Kigali'
});

function formatPrice(value) {
  return Number(value) > 0 ? `RWF ${Number(value).toLocaleString()}` : 'Price confirmed in chat';
}

function getOrderItemCount(order) {
  return order.totalItems || order.items?.reduce((sum, item) => sum + item.qty, 0) || 0;
}

function OrderItemImage({ item }) {
  const [src, setSrc] = useState(item.imageUrl || item.imageFallbackUrl || '');

  if (!src) return <span className="flex h-full w-full items-center justify-center text-[color:var(--text-soft)]"><ImageOff className="h-4 w-4" /></span>;

  return (
    <img
      src={src}
      alt=""
      className="h-full w-full object-contain p-1"
      onError={() => {
        if (item.imageFallbackUrl && src !== item.imageFallbackUrl) setSrc(item.imageFallbackUrl);
        else setSrc('');
      }}
    />
  );
}

export function OrderHistoryPage({ onOpenCart }) {
  const { orderHistory, repeatOrder, deleteOrder, clearOrderHistory } = useCart();
  const [removingId, setRemovingId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const reducedMotion = useReducedMotion();

  const handleRepeat = (orderId) => {
    playHaptic('pop');
    repeatOrder(orderId);
    onOpenCart();
  };

  const handleDelete = (orderId) => {
    playHaptic('pop');
    setRemovingId(orderId);
    window.setTimeout(() => {
      deleteOrder(orderId);
      setRemovingId(null);
    }, reducedMotion ? 0 : 280);
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="grid gap-6 rounded-[2rem] bg-[color:var(--ink)] px-7 py-10 text-[color:var(--paper)] shadow-[var(--shadow)] sm:px-11 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow text-[color:var(--sky)]">Private on this browser</p>
          <h1 className="mt-4 text-4xl font-black leading-[.98] tracking-[-.05em] sm:text-6xl">Your order history.</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[color:var(--paper-muted)]">Orders stay in this browser profile. Other websites cannot read them, but people sharing this same profile can—use separate browser or device profiles for separate histories.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-[color:var(--paper)]/15 px-4 py-3 text-xs font-bold">
          <ShieldCheck className="h-4 w-4 text-[color:var(--sky)]" />
          {orderHistory.length} saved {orderHistory.length === 1 ? 'order' : 'orders'}
        </div>
      </header>

      {orderHistory.length === 0 ? (
        <section className="rounded-[1.75rem] border border-[color:var(--line)] bg-[color:var(--surface)] px-6 py-16 text-center shadow-[var(--shadow)]">
          <History className="mx-auto h-9 w-9 text-[color:var(--text-soft)]" />
          <h2 className="mt-5 text-2xl font-black text-[color:var(--text)]">No saved orders yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[color:var(--text-soft)]">After you hand a basket to WhatsApp, it will appear here automatically.</p>
          <Link to="/products" className="btn-primary mt-6">Open the catalog <ArrowRight className="h-4 w-4" /></Link>
        </section>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[color:var(--text-soft)]">Newest orders appear first.</p>
            <button type="button" onClick={() => setConfirmClear((value) => !value)} className="morph-control text-xs font-black text-[color:var(--text)]">{confirmClear ? 'Keep history' : 'Clear history'}</button>
          </div>

          <AnimatePresence initial={false}>
            {confirmClear && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-[color:var(--text-soft)]">Remove every locally saved order from this browser? This cannot be undone.</p>
                  <button type="button" onClick={() => { clearOrderHistory(); setConfirmClear(false); }} className="morph-control rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-black text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]">Delete all</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {orderHistory.map((order) => (
                <motion.article
                  layout
                  key={order.id}
                  animate={removingId === order.id ? { x: 180, scale: .86, opacity: 0 } : { x: 0, scale: 1, opacity: 1 }}
                  exit={{ x: 180, scale: .86, opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : .28 }}
                  className="overflow-hidden rounded-[1.6rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)]"
                >
                  <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[color:var(--sky)] px-2.5 py-1 text-[9px] font-black uppercase tracking-[.12em] text-[color:var(--ink)]">Opened in WhatsApp</span>
                        <span className="text-[10px] font-bold text-[color:var(--text-soft)]">{dateFormatter.format(new Date(order.createdAt))}</span>
                      </div>
                      <h2 className="mt-3 truncate text-lg font-black text-[color:var(--text)]">{order.neighborhood || 'Store order'}</h2>
                      <p className="mt-1 text-xs text-[color:var(--text-soft)]">{getOrderItemCount(order)} {getOrderItemCount(order) === 1 ? 'item' : 'items'} · {formatPrice(order.totalPrice)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleRepeat(order.id)} className="morph-control inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-black text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]"><RotateCcw className="h-3.5 w-3.5" />Add again</button>
                      <button type="button" onClick={() => handleDelete(order.id)} className="morph-control icon-control" aria-label={`Delete order from ${dateFormatter.format(new Date(order.createdAt))}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>

                  <details className="group border-t border-[color:var(--line)]">
                    <summary className="cursor-pointer list-none px-5 py-4 text-xs font-black text-[color:var(--text)] sm:px-6">View order details <ChevronDown className="float-right h-4 w-4 transition group-open:rotate-180" /></summary>
                    <div className="border-t border-[color:var(--line)] px-5 py-4 sm:px-6">
                      <ul className="space-y-2">
                        {(order.items || []).map((item) => (
                          <li key={`${order.id}-${item.id}`} className="flex items-center gap-3 rounded-xl bg-[color:var(--paper)] p-2 text-[color:var(--ink)] dark:bg-[color:var(--surface)] dark:text-[color:var(--paper)]">
                            <span className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-[color:var(--paper)]"><OrderItemImage item={item} /></span>
                            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{item.name}</span><span className="mt-1 block text-[10px] opacity-65">Quantity {item.qty}</span></span>
                            <span className="text-xs font-black">{Number(item.price) > 0 ? `RWF ${(Number(item.price) * item.qty).toLocaleString()}` : '—'}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 grid gap-2 text-[11px] text-[color:var(--text-soft)] sm:grid-cols-2">
                        <p><strong className="text-[color:var(--text)]">Delivery:</strong> {order.deliveryWindow || 'Confirmed in chat'}</p>
                        <p><strong className="text-[color:var(--text)]">Reference:</strong> {order.id}</p>
                      </div>
                    </div>
                  </details>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      <div className="flex items-center justify-between gap-4 rounded-[1.5rem] bg-[color:var(--sky)] p-5 text-[color:var(--ink)]">
        <span className="flex items-center gap-3 text-xs font-black sm:text-sm"><ShoppingBag className="h-5 w-5" />Need something else?</span>
        <Link to="/products" className="morph-control rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-black text-[color:var(--paper)]">Catalog</Link>
      </div>
    </div>
  );
}
