import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsAppOrderMessage } from '../src/utils/checkout.js';

const baseOrder = {
  items: [
    { name: 'Fanta Orange 500 mL', qty: 2, price: 1300 },
    { name: 'Unpriced pantry item', qty: 1, price: null }
  ],
  customerName: 'Aline',
  contactPhone: '+250 700 000 000',
  fulfillmentMethod: 'delivery',
  neighborhood: 'Kimironko',
  deliveryDetails: 'Blue gate near the market',
  paymentPreference: 'mtn-momo',
  totalPrice: 2600,
  hasUnpricedItems: true,
  orderId: 'bld-test-1234'
};

test('prepares an order request with clear, unconfirmed delivery and payment terms', () => {
  const message = buildWhatsAppOrderMessage(baseOrder);

  assert.match(message, /Reference: bld-test-1234/);
  assert.match(message, /Fanta Orange 500 mL × 2 — RWF 2,600/);
  assert.match(message, /Unpriced pantry item × 1 — Quote: price to confirm/);
  assert.doesNotMatch(message, /RWF 0\b/);
  assert.match(message, /Delivery fee: Please confirm with the shop before payment/);
  assert.match(message, /Preferred payment method: MTN MoMo\. No payment is processed on the website/);
  assert.match(message, /Priced items subtotal: RWF 2,600/);
  assert.doesNotMatch(message, /Cash on Delivery|💰|🛒|📍/);
});

test('pickup requests omit delivery location and delivery charges', () => {
  const message = buildWhatsAppOrderMessage({
    ...baseOrder,
    fulfillmentMethod: 'pickup',
    paymentPreference: 'card'
  });

  assert.match(message, /Fulfilment: Store pickup/);
  assert.match(message, /Preferred payment method: Card/);
  assert.doesNotMatch(message, /Area:|Address or landmark:|Delivery fee:/);
});

test('rejects empty baskets, unsupported payment choices, and invalid fulfilment methods', () => {
  assert.throws(() => buildWhatsAppOrderMessage({ ...baseOrder, items: [] }), /Add products/);
  assert.throws(() => buildWhatsAppOrderMessage({ ...baseOrder, paymentPreference: 'cash' }), /Choose a payment preference/);
  assert.throws(() => buildWhatsAppOrderMessage({ ...baseOrder, fulfillmentMethod: 'courier' }), /Choose pickup or delivery/);
  assert.throws(() => buildWhatsAppOrderMessage({ ...baseOrder, customerName: '  ' }), /Enter your name/);
  assert.throws(() => buildWhatsAppOrderMessage({ ...baseOrder, contactPhone: '12345' }), /valid phone number/);
});
