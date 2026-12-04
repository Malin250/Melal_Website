import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const testDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'bld-orders-'));
process.env.ORDER_STORE_PATH = path.join(testDirectory, 'orders.json');
const { getOrder, saveOrder, updateOrder } = await import('./orderService.js');

test.after(async () => {
  await fs.rm(testDirectory, { recursive: true, force: true });
});

test('persists an order and updates its notification status', async () => {
  const order = {
    orderId: 'bld-test-001',
    items: [{ id: 'BSC-001', name: 'Test biscuit', qty: 1, price: 500 }],
    totalPrice: 500,
    status: 'notification_pending',
    createdAt: new Date().toISOString()
  };

  await saveOrder(order);
  assert.equal((await getOrder(order.orderId)).status, 'notification_pending');
  const fileMode = (await fs.stat(path.join(testDirectory, 'orders.json'))).mode & 0o777;
  assert.equal(fileMode, 0o600, 'persisted customer order data is owner-readable only');

  await updateOrder(order.orderId, { status: 'notification_sent', messageId: 'wamid.test' });
  const saved = await getOrder(order.orderId);
  assert.equal(saved.status, 'notification_sent');
  assert.equal(saved.messageId, 'wamid.test');
});
