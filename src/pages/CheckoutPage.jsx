import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CreditCard, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useDeliveryLocation } from '../context/DeliveryLocationContext.jsx';
import { KIGALI_NEIGHBORHOODS } from '../config/delivery.js';
import { getWhatsAppUrl, STORE } from '../config/store.js';
import { buildWhatsAppOrderMessage, createOrderId, PAYMENT_PREFERENCES } from '../utils/checkout.js';
import { checkoutFormReducer, createCheckoutFormState } from '../utils/checkoutForm.js';
import { formatProductPrice, hasProductPrice } from '../utils/productPrice.js';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import '../styles/checkout.css';
import { PriceEnquiry } from '../components/products/PriceEnquiry.jsx';

const DELIVERY_AREAS = KIGALI_NEIGHBORHOODS.filter(({ id }) => id !== 'zindiro-pickup');

export function CheckoutPage() {
  const { user } = useAuth();
  // Changing identity replaces the entire form before another account can see
  // contact details, delivery details, or a completed handoff from this session.
  return <CheckoutForm key={user?.uid || 'guest'} user={user} />;
}

function CheckoutForm({ user }) {
  const { items, updateQty, removeItem, clearCart, saveOrder, totalItems, totalPrice, hasUnpricedItems } = useCart();
  const { location: preferredLocation, loading: locationLoading } = useDeliveryLocation();
  const accountName = user?.displayName?.trim()
    || user?.providerData?.map((profile) => profile.displayName?.trim()).find(Boolean)
    || '';
  const [form, dispatchForm] = useReducer(checkoutFormReducer, accountName, createCheckoutFormState);
  const { customerName, contactPhone, fulfillmentMethod, neighborhoodId, deliveryDetails, paymentPreference } = form;
  const [formError, setFormError] = useState('');
  const [handoffNotice, setHandoffNotice] = useState('');
  const [handoffComplete, setHandoffComplete] = useState(false);

  const updateField = (field, value) => dispatchForm({ type: 'edit', field, value });
  const selectedNeighborhood = useMemo(
    () => DELIVERY_AREAS.find(({ id }) => id === neighborhoodId),
    [neighborhoodId]
  );

  useEffect(() => {
    dispatchForm({ type: 'prefill', accountName, preferredLocation: locationLoading ? undefined : preferredLocation });
  }, [accountName, preferredLocation, locationLoading]);

  const sendOrderRequest = (event) => {
    event.preventDefault();
    setFormError('');
    setHandoffNotice('');

    if (!items.length) {
      setFormError('Your basket is empty. Add a product before checkout.');
      return;
    }
    if (fulfillmentMethod === 'delivery' && (!selectedNeighborhood || !deliveryDetails.trim())) {
      setFormError('Choose a delivery area and enter an address or nearby landmark.');
      return;
    }

    const orderId = createOrderId();
    let message;
    try {
      message = buildWhatsAppOrderMessage({
        items,
        customerName,
        contactPhone,
        fulfillmentMethod,
        neighborhood: selectedNeighborhood?.name || '',
        deliveryDetails,
        paymentPreference,
        totalPrice,
        hasUnpricedItems,
        orderId
      });
    } catch (error) {
      setFormError(error.message || 'Review your details and try again.');
      return;
    }

    const whatsappWindow = window.open('', '_blank');
    if (!whatsappWindow) {
      setFormError('Your browser blocked WhatsApp. Allow pop-ups for this site and try again. Your basket has not changed.');
      return;
    }

    try {
      whatsappWindow.opener = null;
      whatsappWindow.location.replace(getWhatsAppUrl(message));
    } catch {
      whatsappWindow.close();
      setFormError('WhatsApp could not be opened. Your basket has not changed; try again or contact the shop directly.');
      return;
    }

    const order = {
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
      customerName: customerName.trim(),
      neighborhood: fulfillmentMethod === 'pickup' ? 'Store pickup' : selectedNeighborhood.name,
      deliveryDetails: fulfillmentMethod === 'delivery' ? deliveryDetails.trim() : '',
      deliveryWindow: 'Confirm with the shop',
      deliveryFare: fulfillmentMethod === 'pickup' ? 'No delivery fee' : 'Confirm with the shop'
    };

    try {
      if (!saveOrder(order)) {
        setHandoffNotice('WhatsApp opened, but this request could not be saved to your order history.');
      }
    } catch {
      setHandoffNotice('WhatsApp opened, but this request could not be saved to your order history.');
    }
    clearCart();
    setHandoffComplete(true);
  };

  if (handoffComplete) {
    return (
      <section className="checkout-page checkout-wrap checkout-complete" aria-labelledby="checkout-complete-heading">
        <span className="checkout-complete-icon" aria-hidden="true"><Check size={24} /></span>
        <p className="checkout-eyebrow">WHATSAPP ORDER REQUEST</p>
        <h1 id="checkout-complete-heading">Your message is ready.</h1>
        <p>WhatsApp opened in another tab. Review the message and tap Send to reach the shop. Your order is not confirmed until the shop replies.</p>
        <p className="checkout-warning">The website has not charged you. Confirm stock, final prices, delivery fee, and payment instructions with the shop.</p>
        {handoffNotice && <p role="alert" className="checkout-alert">{handoffNotice}</p>}
        <Link to="/products" className="checkout-button mt-7 inline-flex">Continue shopping <ArrowRight size={17} /></Link>
      </section>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-wrap">
        <Link to="/products" className="checkout-back"><ArrowLeft size={16} /> Continue shopping</Link>
        <header className="checkout-header">
          <p className="checkout-eyebrow">BOUTIQUE LA DIFFÉRENCE · ZINDIRO</p>
          <h1>Review your basket.</h1>
          <p>Send an order request to the shop. Stock, prices, delivery charges, and payment are confirmed with the team.</p>
        </header>

        {items.length === 0 ? (
          <section className="checkout-empty" aria-labelledby="empty-basket-heading">
            <ShoppingBag size={26} aria-hidden="true" />
            <h2 id="empty-basket-heading">Your basket is empty.</h2>
            <p>Browse the catalog and add products to start an order request.</p>
            <Link to="/products" className="checkout-button mt-5 inline-flex">Browse products <ArrowRight size={17} /></Link>
          </section>
        ) : (
          <form className="checkout-layout" onSubmit={sendOrderRequest}>
            <div className="checkout-form-column">
              <section className="checkout-panel" aria-labelledby="contact-heading">
                <div className="checkout-panel-heading"><span>1</span><div><h2 id="contact-heading">Your contact</h2><p>The shop will use this number to reply about your request.</p></div></div>
                <div className="checkout-fields">
                  <label>
                    <span>Name</span>
                    <input type="text" name="name" autoComplete="name" maxLength={80} required value={customerName} onChange={(event) => updateField('customerName', event.target.value)} />
                  </label>
                  <label>
                    <span>Phone number</span>
                    <input type="tel" name="tel" autoComplete="tel" inputMode="tel" maxLength={32} required value={contactPhone} onChange={(event) => updateField('contactPhone', event.target.value)} placeholder="+250 7xx xxx xxx" />
                  </label>
                </div>
                <p className="checkout-privacy-note">Your phone number is included in the WhatsApp message only. It is not saved in order history.</p>
              </section>

              <section className="checkout-panel" aria-labelledby="fulfillment-heading">
                <div className="checkout-panel-heading"><span>2</span><div><h2 id="fulfillment-heading">Pickup or delivery</h2><p>Delivery cost and timing are confirmed after the shop checks your location and order.</p></div></div>
                <div className="checkout-choice-grid">
                  <label className={`checkout-choice${fulfillmentMethod === 'pickup' ? ' is-selected' : ''}`}>
                    <input type="radio" name="fulfillment" value="pickup" checked={fulfillmentMethod === 'pickup'} onChange={() => updateField('fulfillmentMethod', 'pickup')} />
                    <Store size={19} aria-hidden="true" /><span><strong>Pick up in Zindiro</strong><small>Choose a collection time with the shop.</small></span>
                  </label>
                  <label className={`checkout-choice${fulfillmentMethod === 'delivery' ? ' is-selected' : ''}`}>
                    <input type="radio" name="fulfillment" value="delivery" checked={fulfillmentMethod === 'delivery'} onChange={() => updateField('fulfillmentMethod', 'delivery')} />
                    <MapPin size={19} aria-hidden="true" /><span><strong>Local delivery</strong><small>Fee and timing confirmed with the shop.</small></span>
                  </label>
                </div>
                {fulfillmentMethod === 'delivery' && (
                  <div className="checkout-fields checkout-delivery-fields">
                    <label>
                      <span>Delivery area</span>
                      <select required value={neighborhoodId} onChange={(event) => updateField('neighborhoodId', event.target.value)}>
                        <option value="">Choose an area</option>
                        {DELIVERY_AREAS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>Address or nearby landmark</span>
                      <input type="text" autoComplete="street-address" maxLength={180} required value={deliveryDetails} onChange={(event) => updateField('deliveryDetails', event.target.value)} placeholder="Street, building, or landmark" />
                    </label>
                  </div>
                )}
              </section>

              <section className="checkout-panel" aria-labelledby="payment-heading">
                <div className="checkout-panel-heading"><span>3</span><div><h2 id="payment-heading">Payment preference</h2><p>This tells the shop how you would prefer to pay. Online payment is not connected yet.</p></div></div>
                <fieldset className="checkout-payment-options">
                  <legend className="sr-only">Choose a preferred payment method</legend>
                  {PAYMENT_PREFERENCES.map(({ id, label }) => (
                    <label key={id} className={`checkout-payment-option${paymentPreference === id ? ' is-selected' : ''}`}>
                      <input type="radio" name="paymentPreference" value={id} required checked={paymentPreference === id} onChange={() => updateField('paymentPreference', id)} />
                      <CreditCard size={18} aria-hidden="true" />
                      <span>{label}</span>
                    </label>
                  ))}
                </fieldset>
                <p className="checkout-privacy-note">No card or mobile-money details are collected here. The shop will send payment instructions after confirming your order.</p>
              </section>

              {formError && <p role="alert" className="checkout-alert">{formError}</p>}
            </div>

            <aside className="checkout-summary" aria-labelledby="summary-heading">
              <div className="checkout-summary-heading"><h2 id="summary-heading">Your basket</h2><Link to="/products">Add products</Link></div>
              <ul className="checkout-items">
                {items.map((item) => (
                  <li key={item.id}>
                    <span className="checkout-item-image"><PixelProductImage product={item} /></span>
                    <span className="checkout-item-info"><strong>{item.name}</strong><small>{hasProductPrice(item.price) ? formatProductPrice(item.price) : 'Price on request'}{hasProductPrice(item.price) ? ' each' : ''}</small>{!hasProductPrice(item.price) && <PriceEnquiry product={item} quantity={item.qty} />}</span>
                    <span className="checkout-quantity" aria-label={`Quantity ${item.qty}`}>{item.qty}</span>
                    <span className="checkout-item-controls">
                      <button type="button" onClick={() => updateQty(item.id, item.qty - 1)} disabled={item.qty <= 1} aria-label={`Decrease ${item.name} quantity`}><Minus size={15} /></button>
                      <button type="button" onClick={() => updateQty(item.id, item.qty + 1)} disabled={item.qty >= 100} aria-label={`Increase ${item.name} quantity`}><Plus size={15} /></button>
                      <button type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}><span aria-hidden="true">×</span></button>
                    </span>
                    {hasProductPrice(item.price) && <strong className="checkout-line-price">RWF {(Number(item.price) * item.qty).toLocaleString()}</strong>}
                  </li>
                ))}
              </ul>

              <div className="checkout-summary-totals">
                <div><span>Items</span><span>{totalItems}</span></div>
                {totalPrice > 0 && <div><span>{hasUnpricedItems ? 'Priced items subtotal' : 'Listed subtotal'}</span><strong>RWF {totalPrice.toLocaleString()}</strong></div>}
                <div><span>{fulfillmentMethod === 'pickup' ? 'Pickup' : 'Delivery fee'}</span><span>{fulfillmentMethod === 'pickup' ? 'At the shop' : 'Confirm with shop'}</span></div>
              </div>

              {hasUnpricedItems && <p className="checkout-warning">Some items have no catalog price. The shop will confirm them before accepting the request.</p>}
              <p className="checkout-total-note">Final amount confirmed by the shop before payment.</p>
              <button type="submit" className="checkout-button checkout-submit">
                <MessageCircle size={18} /> Send order request
              </button>
              <p className="checkout-submit-note">WhatsApp opens with your basket details. Review the message and tap Send.</p>
              <p className="checkout-store-contact">{STORE.name} · {STORE.locationLabel}</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
