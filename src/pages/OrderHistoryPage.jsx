import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Cloud, History, LoaderCircle, RefreshCw, RotateCcw, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PageProductSpotlight } from '../components/effects/PageProductSpotlight.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { playHaptic } from '../utils/audioHaptics.js';
import { useEditorialScroll } from '../utils/useEditorialScroll.js';
import '../styles/order-history.css';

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
  const { orderHistory, repeatOrder, deleteOrder, clearOrderHistory, historyLoading, historyError, historySyncState, pendingOrderCount, historyBusy, retryHistorySync } = useCart();
  const { user, loading: authLoading } = useAuth();
  const [removingId, setRemovingId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [operationNotice, setOperationNotice] = useState('');
  const historyScope = user?.uid || 'guest';
  const scopeRef = useRef({ scope: historyScope });
  if (scopeRef.current.scope !== historyScope) scopeRef.current = { scope: historyScope };
  const loadingHistory = authLoading || historyLoading;
  const operationBusy = historyBusy || clearing || Boolean(removingId);
  const destructiveDisabled = operationBusy || loadingHistory || pendingOrderCount > 0;
  const reducedMotion = useReducedMotion();
  useEditorialScroll(rootRef);

  useEffect(() => {
    setConfirmClear(false);
    setRemovingId(null);
    setClearing(false);
    setOperationNotice('');
  }, [historyScope]);

  const handleRepeat = (orderId) => {
    playHaptic('pop');
    repeatOrder(orderId);
    onOpenCart();
  };

  const handleDelete = async (orderId) => {
    if (destructiveDisabled) return;
    const operationScope = scopeRef.current;
    playHaptic('pop');
    setOperationNotice('');
    setRemovingId(orderId);
    const deleted = await deleteOrder(orderId);
    if (scopeRef.current !== operationScope) return;
    setRemovingId(null);
    if (deleted) setOperationNotice(user ? 'Order removed from your account history across devices.' : 'Order removed from this browser’s guest history.');
  };

  const handleClear = async () => {
    if (destructiveDisabled) return;
    const operationScope = scopeRef.current;
    setOperationNotice('');
    setClearing(true);
    const cleared = await clearOrderHistory();
    if (scopeRef.current !== operationScope) return;
    setClearing(false);
    if (cleared) {
      setConfirmClear(false);
      setOperationNotice(user ? 'Your account history has been cleared across devices.' : 'Guest history has been cleared from this browser profile.');
    }
  };

  const syncHeading = loadingHistory ? 'Loading your order history…'
    : !user ? 'Your guest history stays here.'
      : historySyncState === 'synced' ? 'Your account history is up to date.'
        : historySyncState === 'syncing' ? 'Saving your recent orders…'
          : historySyncState === 'offline' ? 'You’re offline.'
            : historySyncState === 'error' ? 'Your history needs attention.' : 'Connecting to your account history…';

  return (
    <div ref={rootRef} className="page-editorial story-page orders-page">
      <section className="page-hero page-hero--orders" aria-labelledby="orders-heading">
        <div className="page-wrap page-hero-grid">
          <div className="page-hero-copy" data-scroll-reveal>
            <p className="page-kicker"><span /> YOUR EVERYDAY, KEPT CLOSE</p>
            <h1 id="orders-heading">Your orders.<br /><em>All in one place.</em></h1>
            <p className="page-hero-description">{user ? 'Look back at your recent account orders, or fill that basket again. Sign in with the same Google account on another device to find your history there.' : 'Look back at baskets opened in WhatsApp, or fill that basket again. Shop as a guest, or choose to sign in for order history across devices.'}</p>
            <div className="orders-privacy">
              <ShieldCheck size={20} aria-hidden="true" />
              <span>{user ? <><strong>Saved to your shop account.</strong> Anyone using this signed-in session can view your history. Sign out on a shared device.</> : <><strong>Saved in this browser profile.</strong> Anyone using this profile on this device can view these guest orders. Separate browser profiles have separate guest histories.</>}</span>
            </div>
            <div className="page-hero-foot"><span><History size={14} aria-hidden="true" /> YOUR ORDER JOURNEY</span><span>{loadingHistory ? 'LOADING HISTORY' : `${orderHistory.length} SAVED ${orderHistory.length === 1 ? 'ORDER' : 'ORDERS'}`}</span></div>
          </div>
          <PageProductSpotlight eyebrow="GOOD THINGS, READY WHEN YOU ARE" productId="SPR-016" />
        </div>
        <div className="page-wrap page-hero-bottom"><span>THE LITTLE THINGS YOU LOVE, RIGHT HERE.</span><Link to="/products">FIND SOMETHING GOOD <ArrowRight size={14} /></Link></div>
      </section>

      <div className="page-wrap page-content">
        <section className="orders-sync-panel" aria-label="Order history storage and sync">
          <div className="orders-sync-heading">{loadingHistory || historySyncState === 'syncing' ? <LoaderCircle size={22} className="orders-spinner" aria-hidden="true" /> : user ? historySyncState === 'synced' ? <Check size={22} aria-hidden="true" /> : <Cloud size={22} aria-hidden="true" /> : <History size={22} aria-hidden="true" />}<p className="orders-sync-title" role="status">{syncHeading}</p></div>
          {user ? <p>Showing your latest 50 account orders. Guest orders already saved in this browser stay separate.</p> : <p>Sign in whenever you want to save new orders to your account and view them on other devices. Ordering as a guest is always available.</p>}
          {!loadingHistory && !user && <Link to="/account" className="orders-account-link">Optional: sign in with Google <ArrowRight size={18} aria-hidden="true" /></Link>}
          {pendingOrderCount > 0 && <p className="orders-pending-note" role="status">{pendingOrderCount} {pendingOrderCount === 1 ? 'order is' : 'orders are'} not yet saved online. Keep this page open and wait for saved orders to finish syncing before deleting history.</p>}
          {historySyncState === 'offline' && !historyError && <p role="status">Reconnect to load and save your account history. You can still order on WhatsApp.</p>}
          {historyError && <p className="orders-sync-error" role="alert">{historyError}</p>}
          {!loadingHistory && (historyError || historySyncState === 'offline') && <button type="button" className="orders-retry-button" onClick={retryHistorySync} disabled={operationBusy || historySyncState === 'syncing'}><RefreshCw size={17} aria-hidden="true" /> Try again</button>}
          <p className="orders-handoff-note">These are copies of baskets opened in WhatsApp. They don’t confirm that a message was sent, an order was accepted, or payment was completed.</p>
        </section>
        {operationNotice && <p role="status" className="orders-operation-note">{operationNotice}</p>}

        {loadingHistory ? (
          <section key="loading-history" className="orders-empty orders-state-panel" role="status"><LoaderCircle size={30} className="orders-spinner" aria-hidden="true" /><h2>Loading your saved orders…</h2><p>You can keep shopping while your history loads.</p><Link to="/products" className="page-button">Browse the shelves <ArrowRight size={17} aria-hidden="true" /></Link></section>
        ) : (historyError || historySyncState === 'offline' || historySyncState === 'error') && orderHistory.length === 0 ? (
          <section key="unavailable-history" className="orders-empty orders-state-panel"><Cloud size={30} aria-hidden="true" /><h2>History is unavailable right now.</h2><p>Try again to load your saved orders. You can still browse and order on WhatsApp.</p><button type="button" className="page-button" onClick={retryHistorySync} disabled={operationBusy}><RefreshCw size={17} aria-hidden="true" /> Retry history</button></section>
        ) : orderHistory.length === 0 ? (
          <section key="empty-history" className="orders-empty" data-scroll-reveal>
            <div className="orders-empty-mark"><ShoppingBag size={26} /><span>✳</span></div>
            <p className="page-section-kicker">A FRESH PAGE</p>
            <h2>No saved orders just yet.</h2>
            <p>{user ? 'Baskets you open in WhatsApp while signed in will be saved to this account when the connection is available.' : 'After WhatsApp opens for a basket, a copy is saved in this browser profile when browser storage is available.'}</p>
            <Link to="/products" className="page-button">Start with the shelves <ArrowRight size={17} /></Link>
          </section>
        ) : (
          <>
            <div className="orders-toolbar" data-scroll-reveal>
              <div><p className="page-section-kicker">01 / YOUR SAVED ORDERS</p><h2>One more look.</h2></div>
              <button type="button" onClick={() => setConfirmClear((value) => !value)} disabled={destructiveDisabled} className="orders-clear-button" aria-expanded={confirmClear} aria-controls="orders-clear-confirmation">{confirmClear ? 'Keep my history' : 'Clear history'}</button>
            </div>

            <AnimatePresence initial={false}>
              {confirmClear && (
                <motion.div initial={reducedMotion ? false : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0 }} className="overflow-hidden">
                  <div id="orders-clear-confirmation" className="orders-confirm-clear">
                    <p>{user ? 'Delete this account’s saved order history across all devices? This cannot be undone and does not cancel orders already discussed with the shop.' : 'Remove every saved guest order from this browser profile on this device? This cannot be undone.'}</p>
                    <button type="button" onClick={handleClear} disabled={destructiveDisabled} className="page-button page-button--danger">{clearing ? <><LoaderCircle className="orders-spinner" size={17} aria-hidden="true" /> Deleting…</> : 'Delete all'}</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="orders-history-list" data-scroll-reveal>
              <p className="orders-list-note">Newest orders appear first.{user ? ' This list shows up to 50 recent orders.' : ''}</p>
              <AnimatePresence initial={false}>
                {orderHistory.map((order) => (
                  <motion.article
                    key={order.id}
                    animate={{ x: 0, scale: 1, opacity: 1 }}
                    exit={{ x: 180, scale: .86, opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : .28 }}
                    className="order-card"
                    aria-busy={removingId === order.id}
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
                        <button type="button" onClick={() => handleRepeat(order.id)} className="page-button"><RotateCcw size={17} aria-hidden="true" /> Add again</button>
                        <button type="button" onClick={() => handleDelete(order.id)} disabled={destructiveDisabled} className="order-delete" aria-label={`${removingId === order.id ? 'Deleting' : 'Delete'} order from ${dateFormatter.format(new Date(order.createdAt))}`}>{removingId === order.id ? <LoaderCircle size={18} className="orders-spinner" aria-hidden="true" /> : <Trash2 size={18} aria-hidden="true" />}</button>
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
                          {order.neighborhood && <p><strong>Destination:</strong> {order.neighborhood}{order.deliveryDetails ? ` · ${order.deliveryDetails}` : ''}</p>}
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
