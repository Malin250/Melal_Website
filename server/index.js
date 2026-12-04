import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { FRONTEND_ORIGINS, PORT } from './config.js';
import { getProducts } from './services/excelService.js';
import { enrichProductsWithImages } from './services/imageService.js';
import { getOrder, saveOrder, updateOrder } from './services/orderService.js';
import {
  getWhatsAppStatus,
  sendOwnerWhatsAppMessage
} from './services/whatsappService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data: https:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self'",
    "connect-src 'self' https://graph.facebook.com",
    "frame-src https://www.google.com https://www.google.com/maps/"
  ].join('; '));
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || FRONTEND_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    }
  })
);
app.use(express.json({ limit: '32kb' }));

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const notifyAttempts = new Map();
const NOTIFY_WINDOW_MS = 60_000;
const NOTIFY_MAX_ATTEMPTS = 5;

function notifyRateLimit(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  if (notifyAttempts.size > 10_000) {
    for (const [address, attempt] of notifyAttempts) {
      if (now - attempt.startedAt >= NOTIFY_WINDOW_MS) notifyAttempts.delete(address);
    }
  }
  const current = notifyAttempts.get(key);
  if (!current || now - current.startedAt >= NOTIFY_WINDOW_MS) {
    notifyAttempts.set(key, { startedAt: now, count: 1 });
    return next();
  }
  if (current.count >= NOTIFY_MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many order attempts. Please try again shortly.' });
  }
  current.count += 1;
  return next();
}

function cleanText(value, maxLength) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength);
}

function getPublicProduct(product) {
  const { costPrice, quantity, ...publicProduct } = product;
  return {
    ...publicProduct,
    availability: Number(quantity) > 5 ? 'in-stock' : Number(quantity) > 0 ? 'low-stock' : 'confirm'
  };
}

// Serve static files from the React app build directory
app.use(express.static(path.join(__dirname, '../dist')));

app.get('/api/health', (req, res) => {
  try {
    const products = getProducts();
    res.json({ status: 'ok', ready: products.length > 0, service: 'boutique-la-difference-api' });
  } catch {
    res.status(503).json({ status: 'degraded', ready: false, service: 'boutique-la-difference-api' });
  }
});

function applyFiltersAndSorting(products, query) {
  const { category, company, sort, order } = query;

  let result = [...products];

  if (category) {
    const catLower = String(category).toLowerCase();
    result = result.filter((p) => p.category && p.category.toLowerCase() === catLower);
  }

  if (company) {
    const compLower = String(company).toLowerCase();
    result = result.filter((p) => p.company && p.company.toLowerCase() === compLower);
  }

  const sortKey = sort && ['company', 'category', 'price'].includes(sort) ? sort : null;
  const sortOrder = order === 'desc' ? 'desc' : 'asc';

  if (sortKey) {
    result.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];

      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;

      if (typeof av === 'number' && typeof bv === 'number') {
        return sortOrder === 'asc' ? av - bv : bv - av;
      }

      const aStr = String(av).toLowerCase();
      const bStr = String(bv).toLowerCase();
      if (aStr < bStr) return sortOrder === 'asc' ? -1 : 1;
      if (aStr > bStr) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }

  return result;
}

app.get('/api/products', asyncHandler(async (req, res) => {
  try {
    const baseProducts = getProducts().filter((product) => !product.catalogHidden);
    const withImages = enrichProductsWithImages(baseProducts);
    const processed = applyFiltersAndSorting(withImages, req.query).map(getPublicProduct);

    // Debug log for API response size
    // eslint-disable-next-line no-console
    console.log('[server] /api/products count:', processed.length);
    res.json({ products: processed });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error loading products', error);
    res.status(500).json({ error: 'Failed to load products from inventory.' });
  }
}));

app.post('/api/notify-owner', notifyRateLimit, asyncHandler(async (req, res) => {
  const { items, neighborhood, customerName, orderId } = req.body || {};

  if (!/^[a-zA-Z0-9-]{8,80}$/.test(String(orderId || ''))) {
    return res.status(400).json({ error: 'A valid order reference is required.' });
  }

  const previousOrder = await getOrder(orderId);
  if (previousOrder?.status === 'notification_sent') {
    return res.json({ ok: true, duplicate: true, orderId });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No items provided.' });
  }

  if (items.length > 50) {
    return res.status(400).json({ error: 'Too many items.' });
  }

  let inventory;
  try {
    inventory = new Map(getProducts().flatMap((product) => (
      [product.id, ...(product.aliasSkus || [])].map((id) => [String(id), product])
    )));
  } catch (error) {
    console.error('[notify-owner] inventory unavailable:', error);
    return res.status(503).json({ error: 'The catalog is temporarily unavailable.' });
  }
  const canonicalItems = [];
  for (const item of items) {
    const product = inventory.get(String(item?.id));
    const qty = Number(item?.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({ error: 'The order contains an invalid product or quantity.' });
    }
    if (Number(product.quantity) > 0 && qty > Number(product.quantity)) {
      return res.status(409).json({ error: `${product.name} has insufficient stock.` });
    }
    canonicalItems.push({
      id: String(product.id),
      name: cleanText(product.name, 160),
      qty,
      price: Number(product.price) > 0 ? Number(product.price) : null
    });
  }

  const totalPrice = canonicalItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const hasUnpricedItems = canonicalItems.some((item) => item.price === null);
  const safeNeighborhood = cleanText(neighborhood, 120);
  const safeCustomerName = cleanText(customerName, 80);

  await saveOrder({
    orderId,
    items: canonicalItems,
    totalPrice,
    hasUnpricedItems,
    neighborhood: safeNeighborhood,
    customerName: safeCustomerName,
    status: 'notification_pending',
    createdAt: new Date().toISOString()
  });

  const lines = [
    '🔔 *New Order Received*',
    `🧾 Order reference: ${orderId}`,
    '',
    '📦 *Items:*'
  ];

  canonicalItems.forEach((item) => {
    const lineTotal = Number(item.price) > 0
      ? ` — RWF ${(Number(item.price) * item.qty).toLocaleString()}`
      : ' — price to confirm';
    lines.push(`  • ${item.name} × ${item.qty}${lineTotal}`);
  });

  lines.push('');
  if (Number(totalPrice) > 0) {
    lines.push(`💰 *${hasUnpricedItems ? 'Priced items subtotal' : 'Total'}:* RWF ${Number(totalPrice).toLocaleString()}`);
  }
  if (hasUnpricedItems) lines.push('Missing prices and final total must be confirmed with the customer.');
  if (safeCustomerName) lines.push(`👤 Customer: ${safeCustomerName}`);
  if (safeNeighborhood) lines.push(`📍 Destination: ${safeNeighborhood}`);
  lines.push('', '— Boutique La Difference POS');

  const messageBody = lines.join('\n');

  try {
    const messageId = await sendOwnerWhatsAppMessage(messageBody);
    await updateOrder(orderId, { status: 'notification_sent', messageId });
    return res.json({ ok: true, messageId, orderId });
  } catch (err) {
    await updateOrder(orderId, { status: 'notification_failed' });
    // eslint-disable-next-line no-console
    console.error('[notify-owner] Meta WhatsApp send error:', err);
    return res.status(503).json({
      error: 'Failed to send WhatsApp notification.'
    });
  }
}));

app.get('/api/whatsapp/status', (req, res) => {
  res.json(getWhatsAppStatus());
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  // eslint-disable-next-line no-console
  console.error('[server] unhandled request error:', error);
  return res.status(500).json({ error: 'Unexpected server error.' });
});

// Any other request that doesn't match an API route should serve the React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API server listening on http://localhost:${PORT}`);
});

