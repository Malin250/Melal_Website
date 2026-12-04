import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, History, RotateCcw, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { PageProductSpotlight } from '../components/effects/PageProductSpotlight.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { playHaptic } from '../utils/audioHaptics.js';
import { useEditorialScroll } from '../utils/useEditorialScroll.js';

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
  return <PixelProductImage product={item} className="p-1" />;
}

export function OrderHistoryPage({ onOpenCart }) {
  const rootRef = useRef(null);
  const { orderHistory, repeatOrder, deleteOrder, clearOrderHistory } = useCart();
  const [removingId, setRemovingId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const reducedMotion = useReducedMotion();
  useEditorialScroll(rootRef);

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
    <div ref={rootRef} className="page-editorial story-page orders-page">
      <section className="page-hero page-hero--orders" aria-labelledby="orders-heading">
        <div className="page-wrap page-hero-grid">
          <div className="page-hero-copy" data-scroll-reveal>
            <p className="page-kicker"><span /> YOUR EVERYDAY, KEPT CLOSE</p>
            <h1 id="orders-heading">Your orders.<br /><em>All in one place.</em></h1>
            <p className="page-hero-description">Your order history lives on this browser, so it’s easy to look back, pick up where you left off, or fill that basket again.</p>
            <div className="orders-privacy">
              <ShieldCheck size={17} />
              <span><strong>Private to this browser.</strong> Other websites can’t read these orders. Shared browser profiles can.</span>
            </div>
            <div className="page-hero-foot"><span><History size={14} /> YOUR ORDER JOURNEY</span><span>{orderHistory.length} SAVED {orderHistory.length === 1 ? 'ORDER' : 'ORDERS'}</span></div>
          </div>
          <PageProductSpotlight eyebrow="GOOD THINGS, READY WHEN YOU ARE" productId="SPR-016" />
        </div>
        <div className="page-wrap page-hero-bottom"><span>THE LITTLE THINGS YOU LOVE, RIGHT HERE.</span><Link to="/products">FIND SOMETHING GOOD <ArrowRight size={14} /></Link></div>
      </section>

      <div className="page-wrap page-content">
        {orderHistory.length === 0 ? (
          <section className="orders-empty" data-scroll-reveal>
            <div className="orders-empty-mark"><ShoppingBag size={26} /><span>✳</span></div>
            <p className="page-section-kicker">A FRESH PAGE</p>
            <h2>No saved orders just yet.</h2>
            <p>After you send a basket to our team on WhatsApp, it will be saved here automatically.</p>
            <Link to="/products" className="page-button">Start with the shelves <ArrowRight size={17} /></Link>
          </section>
        ) : (
          <>
            <div className="orders-toolbar" data-scroll-reveal>
              <div><p className="page-section-kicker">01 / YOUR SAVED ORDERS</p><h2>One more look.</h2></div>
              <button type="button" onClick={() => setConfirmClear((value) => !value)} className="orders-clear-button">{confirmClear ? 'Keep my history' : 'Clear history'}</button>
            </div>

            <AnimatePresence initial={false}>
              {confirmClear && (
                <motion.div initial={reducedMotion ? false : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0 }} className="overflow-hidden">
                  <div className="orders-confirm-clear">
                    <p>Remove every locally saved order from this browser? This cannot be undone.</p>
                    <button type="button" onClick={() => { clearOrderHistory(); setConfirmClear(false); }} className="page-button page-button--danger">Delete all</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="orders-history-list" data-scroll-reveal>
              <p className="orders-list-note">Newest orders appear first.</p>
              <AnimatePresence initial={false}>
                {orderHistory.map((order) => (
                  <motion.article
                    key={order.id}
                    animate={removingId === order.id ? { x: 180, scale: .86, opacity: 0 } : { x: 0, scale: 1, opacity: 1 }}
                    exit={{ x: 180, scale: .86, opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : .28 }}
                    className="order-card"
                  >
                    <div className="order-card-head">
                      <div className="order-card-summary">
                        <div className="order-card-meta">
                          <span className="order-status"><span /> OPENED IN WHATSAPP</span>
                          <span>{dateFormatter.format(new Date(order.createdAt))}</span>
                        </div>
                        <h3>{order.neighborhood || 'Store order'}</h3>
                        <p>{getOrderItemCount(order)} {getOrderItemCount(order) === 1 ? 'item' : 'items'} · {formatPrice(order.totalPrice)}{order.hasUnpricedItems ? ' + prices to confirm' : ''}</p>
                      </div>
                      <div className="order-card-actions">
                        <button type="button" onClick={() => handleRepeat(order.id)} className="page-button"><RotateCcw size={15} /> Add again</button>
                        <button type="button" onClick={() => handleDelete(order.id)} className="order-delete" aria-label={`Delete order from ${dateFormatter.format(new Date(order.createdAt))}`}><Trash2 size={16} /></button>
                      </div>
                    </div>

                    <details className="order-details">
                      <summary>View order details <ChevronDown size={16} /></summary>
                      <div className="order-details-body">
                        <ul>
                          {(order.items || []).map((item) => (
                            <li key={`${order.id}-${item.id}`}>
                              <span className="order-item-image"><OrderItemImage item={item} /></span>
                              <span className="order-item-copy"><strong>{item.name}</strong><small>Quantity {item.qty}</small></span>
                              <span className="order-item-price">{Number(item.price) > 0 ? `RWF ${(Number(item.price) * item.qty).toLocaleString()}` : '—'}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="order-details-meta">
                          <p><strong>Delivery:</strong> {order.deliveryWindow || 'Confirmed in chat'}</p>
                          <p><strong>Reference:</strong> {order.id}</p>
                        </div>
                      </div>
                    </details>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

        <div className="page-end-cta orders-end-cta" data-scroll-reveal>
          <p>GOOD THINGS, CLOSE BY.</p>
          <h2>Need to add something to the basket?</h2>
          <button type="button" onClick={onOpenCart} className="page-end-button"><ShoppingBag size={16} /> Open your basket</button>
          <Link to="/products" className="page-end-secondary">Keep exploring <ArrowRight size={16} /></Link>
        </div>
      </div>
    </div>
  );
}
