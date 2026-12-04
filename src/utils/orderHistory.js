export const MAX_ORDER_HISTORY = 50;
export const ORDER_HISTORY_KEY = 'bld-order-history-v1';
export const LAST_ORDER_KEY = 'bld-last-order';
export const pendingOrdersKey = (uid) => `bld-pending-orders-v1:${uid}`;

function text(value, maxLength) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength);
}

function imageUrl(value) {
  const url = text(value, 2048);
  return /^(https?:\/\/|\/(?!\/))/.test(url) ? url : '';
}

// History is a customer's WhatsApp handoff record, never payment/fulfilment proof.
// Normalize both local and remote records before rendering or writing them.
export function normalizeOrder(value) {
  if (!value || typeof value !== 'object') return null;
  const id = text(value.id, 80);
  const date = new Date(value.createdAt);
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(id) || !Number.isFinite(date.getTime())) return null;
  if (!Array.isArray(value.items) || value.items.length === 0 || value.items.length > 50) return null;
  const items = value.items.map((item) => {
    if (!item || typeof item !== 'object') return null;
    const itemId = text(item.id, 80);
    const name = text(item.name, 240);
    const qty = Number(item.qty);
    const rawPrice = Number(item.price);
    if (!itemId || !name || !Number.isInteger(qty) || qty < 1 || qty > 100) return null;
    return {
      id: itemId, name, qty,
      price: Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : null,
      imageUrl: imageUrl(item.imageUrl),
      imageFallbackUrl: imageUrl(item.imageFallbackUrl)
    };
  });
  if (items.some((item) => !item)) return null;
  const totalPrice = items.reduce((total, item) => total + (item.price || 0) * item.qty, 0);
  if (!Number.isFinite(totalPrice)) return null;
  return {
    id, createdAt: date.toISOString(), status: 'whatsapp-handoff', items,
    totalPrice,
    totalItems: items.reduce((total, item) => total + item.qty, 0),
    hasUnpricedItems: items.some((item) => item.price === null),
    customerName: text(value.customerName, 80),
    neighborhood: text(value.neighborhood, 120),
    deliveryDetails: text(value.deliveryDetails, 180),
    deliveryWindow: text(value.deliveryWindow, 120),
    deliveryFare: text(value.deliveryFare, 120)
  };
}

export function normalizeOrders(values) {
  if (!Array.isArray(values)) return [];
  const orders = new Map();
  values.forEach((value) => {
    const order = normalizeOrder(value);
    if (order && !orders.has(order.id)) orders.set(order.id, order);
  });
  return [...orders.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function readStoredOrders(storage, key = ORDER_HISTORY_KEY) {
  try {
    return normalizeOrders(JSON.parse(storage?.getItem(key) || '[]'));
  } catch {
    return [];
  }
}
