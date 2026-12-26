export const PAYMENT_PREFERENCES = [
  { id: 'mtn-momo', label: 'MTN MoMo' },
  { id: 'airtel-money', label: 'Airtel Money' },
  { id: 'card', label: 'Card' }
];

export function createOrderId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `bld-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function cleanText(value, maxLength) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLength);
}

export function buildWhatsAppOrderMessage({
  items,
  customerName,
  contactPhone,
  fulfillmentMethod,
  neighborhood,
  deliveryDetails,
  paymentPreference,
  totalPrice,
  hasUnpricedItems,
  orderId
}) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('Add products before preparing an order.');
  const payment = PAYMENT_PREFERENCES.find(({ id }) => id === paymentPreference);
  if (!payment) throw new Error('Choose a payment preference before continuing.');
  if (!['pickup', 'delivery'].includes(fulfillmentMethod)) throw new Error('Choose pickup or delivery.');
  if (!cleanText(customerName, 80)) throw new Error('Enter your name.');
  const phone = cleanText(contactPhone, 32);
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 8 || phoneDigits.length > 15) throw new Error('Enter a valid phone number.');

  const lines = [
    `Hello Boutique La Différence. I would like to request an order.${orderId ? ` Reference: ${cleanText(orderId, 80)}.` : ''}`,
    '',
    `Name: ${cleanText(customerName, 80)}`,
    `Contact number: ${phone}`,
    `Fulfilment: ${fulfillmentMethod === 'pickup' ? 'Store pickup' : 'Local delivery'}`
  ];

  if (fulfillmentMethod === 'delivery') {
    lines.push(
      `Area: ${cleanText(neighborhood, 120)}`,
      `Address or landmark: ${cleanText(deliveryDetails, 180)}`,
      'Delivery fee: Please confirm with the shop before payment.'
    );
  }

  lines.push('', 'Items:');
  items.forEach((item) => {
    const price = Number(item.price);
    const lineTotal = Number.isFinite(price) && price > 0
      ? ` — RWF ${(price * item.qty).toLocaleString()}`
      : ' — Quote: price to confirm';
    lines.push(`${cleanText(item.name, 240)} × ${item.qty}${lineTotal}`);
  });

  if (Number(totalPrice) > 0) {
    lines.push(
      '',
      `${hasUnpricedItems ? 'Priced items subtotal' : 'Listed subtotal'}: RWF ${Number(totalPrice).toLocaleString()}`
    );
  }

  lines.push(
    '',
    `Preferred payment method: ${payment.label}. No payment is processed on the website.`,
    'Please confirm stock, final prices, delivery fee, and payment instructions before accepting the order.'
  );

  return lines.join('\n');
}
