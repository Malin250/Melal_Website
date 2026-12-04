import fs from 'node:fs/promises';
import path from 'node:path';
import { ORDER_STORE_PATH } from '../config.js';

let writeQueue = Promise.resolve();

async function readOrders() {
  try {
    const raw = await fs.readFile(ORDER_STORE_PATH, 'utf8');
    const orders = JSON.parse(raw);
    return Array.isArray(orders) ? orders : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeOrders(orders) {
  await fs.mkdir(path.dirname(ORDER_STORE_PATH), { recursive: true });
  const temporaryPath = `${ORDER_STORE_PATH}.tmp`;
  await fs.writeFile(temporaryPath, JSON.stringify(orders, null, 2), { mode: 0o600 });
  await fs.chmod(temporaryPath, 0o600);
  await fs.rename(temporaryPath, ORDER_STORE_PATH);
}

async function updateOrders(mutator) {
  const operation = writeQueue.then(async () => {
    const orders = await readOrders();
    const result = await mutator(orders);
    await writeOrders(orders);
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

export async function getOrder(orderId) {
  const orders = await readOrders();
  return orders.find((order) => order.orderId === orderId) || null;
}

export function saveOrder(order) {
  return updateOrders((orders) => {
    const existingIndex = orders.findIndex((item) => item.orderId === order.orderId);
    if (existingIndex >= 0) orders[existingIndex] = { ...orders[existingIndex], ...order };
    else orders.push(order);
    return order;
  });
}

export function updateOrder(orderId, updates) {
  return updateOrders((orders) => {
    const index = orders.findIndex((item) => item.orderId === orderId);
    if (index < 0) return null;
    orders[index] = { ...orders[index], ...updates, updatedAt: new Date().toISOString() };
    return orders[index];
  });
}
