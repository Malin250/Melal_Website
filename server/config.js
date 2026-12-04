import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PORT = process.env.PORT || 5000;
const configuredProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
export const TRUST_PROXY_HOPS = Number.isInteger(configuredProxyHops) && configuredProxyHops >= 0
  ? configuredProxyHops
  : 0;

export const INVENTORY_FILE_PATH =
  process.env.INVENTORY_FILE_PATH || path.join(__dirname, '/../data', 'inventory_categorized.xlsx');

export const IMAGE_CACHE_PATH =
  process.env.IMAGE_CACHE_PATH || path.join(__dirname, '/cache', 'imageCache.json');

export const ORDER_STORE_PATH =
  process.env.ORDER_STORE_PATH || path.join(__dirname, '/data', 'orders.json');

export const WHATSAPP_OWNER_NUMBER = process.env.WHATSAPP_OWNER_NUMBER || '';
export const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
export const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';

export const FRONTEND_ORIGINS = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

