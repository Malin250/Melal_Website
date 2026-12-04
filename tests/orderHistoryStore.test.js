import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LAST_ORDER_KEY, MAX_ORDER_HISTORY, ORDER_HISTORY_KEY, normalizeOrder,
  normalizeOrders, pendingOrdersKey, readStoredOrders
} from '../src/utils/orderHistory.js';
import { createOrderHistoryStore } from '../src/utils/orderHistoryStore.js';

const accountA = 'customer-a';
const accountB = 'customer-b';

function order(id = 'order-0001', overrides = {}) {
  return {
    id, createdAt: '2026-12-04T09:00:00.000Z',
    items: [{ id: 'rice-1', name: 'Rice', qty: 2, price: 3000, imageUrl: '/rice.webp' }],
    ...overrides
  };
}

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((accept, fail) => { resolve = accept; reject = fail; });
  return { promise, resolve, reject };
}

// All store work is scheduled through promise continuations. Drain those without
// timers so callbacks can be released in the exact identity order under test.
async function settle() {
  for (let turn = 0; turn < 12; turn += 1) await Promise.resolve();
}

function harness(t, options = {}) {
  let currentUid = options.uid ?? null;
  let online = options.online ?? true;
  const watchers = [];
  const writes = [];
  const removals = [];
  const clears = [];
  const storage = Object.hasOwn(options, 'storage') ? options.storage : memoryStorage();
  const remote = {
    watch(uid, next, error) {
      const listener = { uid, next, error, stopped: false };
      watchers.push(listener);
      return () => { listener.stopped = true; };
    },
    save(uid, value) {
      const pending = deferred();
      writes.push({ uid, value, ...pending });
      return pending.promise;
    },
    remove(uid, id) {
      const pending = deferred();
      removals.push({ uid, id, ...pending });
      return pending.promise;
    },
    clear(uid) {
      const pending = deferred();
      clears.push({ uid, ...pending });
      return pending.promise;
    },
    eraseAccountData(uid) { return this.clear(uid); }
  };
  const store = createOrderHistoryStore({ storage, remote, getCurrentUid: () => currentUid, isOnline: () => online, timeoutMs: 60_000 });
  t.after(() => store.stop());
  store.setIdentity(currentUid, true);
  return {
    store, storage, watchers, writes, removals, clears,
    snapshot: () => store.getSnapshot(),
    setUid(uid) { currentUid = uid; store.setIdentity(uid, true); },
    setAuthUid(uid) { currentUid = uid; },
    setOnline(value) { online = value; store.networkChanged(); },
    listener: () => watchers.at(-1)
  };
}

test('normalization sanitizes display data and recalculates totals and handoff status', () => {
  const normalized = normalizeOrder(order('order-0001', {
    status: 'paid', totalPrice: 1, totalItems: 999, customerName: '  Alice\u0000  ',
    deliveryDetails: '  Blue gate near market\u0007 ',
    items: [
      { id: 'rice', name: '  Rice\u0007 ', qty: 2, price: '3000', imageUrl: 'javascript:alert(1)', imageFallbackUrl: '//other.example/image.png' },
      { id: 'soap', name: 'Soap', qty: 1, price: -20, imageUrl: 'https://shop.example/soap.webp', imageFallbackUrl: '/fallback.webp' }
    ]
  }));
  assert.equal(normalized.status, 'whatsapp-handoff');
  assert.equal(normalized.customerName, 'Alice');
  assert.equal(normalized.deliveryDetails, 'Blue gate near market');
  assert.equal(normalized.totalPrice, 6000);
  assert.equal(normalized.totalItems, 3);
  assert.equal(normalized.hasUnpricedItems, true);
  assert.equal(normalized.items[0].name, 'Rice');
  assert.equal(normalized.items[0].imageUrl, '');
  assert.equal(normalized.items[0].imageFallbackUrl, '');
  assert.equal(normalized.items[1].price, null);
  assert.equal(normalized.items[1].imageUrl, 'https://shop.example/soap.webp');
  assert.equal(normalized.items[1].imageFallbackUrl, '/fallback.webp');
});

test('malformed orders cannot enter history; repeated IDs render once, newest date first', () => {
  for (const invalid of [
    null, order('../bad-id'), order('order-0001', { createdAt: 'invalid' }),
    order('order-0001', { items: [] }),
    order('order-0001', { items: [{ id: 'rice', name: 'Rice', qty: 0, price: 30 }] }),
    order('order-0001', { items: [{ id: 'rice', name: 'Rice', qty: 1.5, price: 30 }] }),
    order('order-0001', { items: Array.from({ length: 51 }, () => ({ id: 'rice', name: 'Rice', qty: 1, price: 30 })) })
  ]) assert.equal(normalizeOrder(invalid), null);
  const recent = order('order-0002', { createdAt: '2026-12-04T10:00:00Z' });
  assert.deepEqual(normalizeOrders([order(), recent, order(), null]).map(({ id }) => id), ['order-0002', 'order-0001']);
  assert.deepEqual(readStoredOrders(memoryStorage({ [ORDER_HISTORY_KEY]: '{broken' })), []);
  assert.deepEqual(readStoredOrders({ getItem() { throw new Error('blocked'); } }), []);
});

test('account deletion clears every remote order and the UID-scoped pending outbox', async (t) => {
  const pendingOrder = order('pending-0001');
  const storage = memoryStorage({ [pendingOrdersKey(accountA)]: JSON.stringify([pendingOrder]) });
  const h = harness(t, { uid: accountA, storage });
  h.listener().next([order('cloud-0001')], { fromCache: false });
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), [pendingOrder.id, 'cloud-0001']);

  await settle();
  h.writes[0].resolve();
  await settle();
  const deletion = h.store.eraseAccountData(accountA);
  await settle();
  assert.equal(h.clears.length, 1);
  assert.equal(h.clears[0].uid, accountA);
  h.clears[0].resolve();
  assert.equal(await deletion, true);
  assert.equal(storage.getItem(pendingOrdersKey(accountA)), null);
  assert.deepEqual(h.snapshot().orders, []);
});

test('account deletion waits for in-flight saves before clearing remote data', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('pending-0002'));
  await settle();
  const deletion = h.store.eraseAccountData(accountA);
  await settle();
  assert.equal(h.clears.length, 0);
  h.writes[0].resolve();
  await settle();
  assert.equal(h.clears.length, 1);
  h.clears[0].resolve();
  assert.equal(await deletion, true);
  assert.equal(h.clears.length, 1);
});

test('guest and account histories stay separate through login, account switching, and logout', (t) => {
  const guest = order('guest-0001');
  const h = harness(t, { storage: memoryStorage({ [ORDER_HISTORY_KEY]: JSON.stringify([guest]), [LAST_ORDER_KEY]: JSON.stringify(guest.items) }) });
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), [guest.id]);
  h.setUid(accountA);
  assert.deepEqual(h.snapshot().orders, []);
  h.listener().next([order('alice-0001')]);
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['alice-0001']);
  h.setUid(accountB);
  assert.deepEqual(h.snapshot().orders, []);
  h.listener().next([order('bobby-0001')]);
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['bobby-0001']);
  h.setUid(null);
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), [guest.id]);
  assert.equal(h.writes.length, 0, 'logging in does not silently import shared guest history');
  assert.equal(JSON.parse(h.storage.getItem(ORDER_HISTORY_KEY))[0].id, guest.id);
});

test('old listeners and listener errors cannot populate a logged-out or different account screen', (t) => {
  const h = harness(t, { uid: accountA });
  const firstA = h.listener();
  h.setUid(accountB);
  const firstB = h.listener();
  firstB.next([order('bobby-0001')]);
  firstA.next([order('alice-0001')]);
  firstA.error({ code: 'permission-denied' });
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['bobby-0001']);
  assert.equal(h.snapshot().error, '');
  h.setUid(null);
  firstB.next([order('bobby-0002')]);
  firstB.error(new Error('late error'));
  assert.deepEqual(h.snapshot().orders, []);
  assert.equal(h.snapshot().syncState, 'guest');
  assert.equal(h.snapshot().error, '');
  assert.equal(firstA.stopped, true);
  assert.equal(firstB.stopped, true);
});

test('A to B to A does not reactivate the first A listener', (t) => {
  const h = harness(t, { uid: accountA });
  const staleA = h.listener();
  h.setUid(accountB);
  h.setUid(accountA);
  h.listener().next([order('alice-new1')]);
  staleA.next([order('alice-old1')]);
  staleA.error(new Error('old listener failed'));
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['alice-new1']);
  assert.equal(h.snapshot().error, '');
});

test('auth identity changing before the next render already blocks stale listener data', (t) => {
  const h = harness(t, { uid: accountA });
  h.setAuthUid(accountB);
  h.listener().next([order('alice-0001')]);
  assert.deepEqual(h.snapshot().orders, []);
});

test('late write confirmation after A to B to A cannot acknowledge the new retry', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  const originalWrite = h.writes[0];
  h.setUid(accountB);
  h.listener().next([order('bobby-0001')]);
  assert.equal(h.snapshot().pendingCount, 0);
  originalWrite.resolve();
  await settle();
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['bobby-0001']);
  // Returning to A retries only A's durable outbox.
  h.setUid(accountA);
  await settle();
  assert.equal(h.writes.length, 2);
  assert.equal(h.snapshot().pendingCount, 1);
  assert.equal(h.writes[1].uid, accountA);
  h.writes[1].resolve();
  await settle();
  assert.equal(h.snapshot().pendingCount, 0);
  assert.equal(h.storage.getItem(pendingOrdersKey(accountA)), null);
});

test('an unresolved original write cannot clear an outbox after A to B to A', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  h.setUid(accountB);
  h.setUid(accountA);
  await settle();
  assert.equal(h.writes.length, 2);
  h.writes[0].resolve();
  await settle();
  assert.equal(h.snapshot().pendingCount, 1);
  assert.equal(JSON.parse(h.storage.getItem(pendingOrdersKey(accountA)))[0].id, 'alice-0001');
  h.writes[1].resolve();
  await settle();
  assert.equal(h.snapshot().pendingCount, 0);
});

test('a rejected old write cannot publish an error after logout', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  h.setUid(null);
  h.writes[0].reject({ code: 'permission-denied' });
  await settle();
  assert.equal(h.snapshot().error, '');
  assert.equal(h.snapshot().syncState, 'guest');
  assert.equal(h.snapshot().pendingCount, 0);
  assert.equal(JSON.parse(h.storage.getItem(pendingOrdersKey(accountA)))[0].id, 'alice-0001');
});

test('sign-out before a queued write starts prevents dispatch using the old identity', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  h.setUid(null);
  await settle();
  assert.equal(h.writes.length, 0);
  assert.deepEqual(h.snapshot().orders, []);
  assert.equal(JSON.parse(h.storage.getItem(pendingOrdersKey(accountA)))[0].id, 'alice-0001');
});

test('a rejected original A write cannot change the retried A session', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  h.setUid(accountB);
  h.setUid(accountA);
  await settle();
  h.writes[0].reject(new Error('stale attempt failed'));
  await settle();
  assert.equal(h.snapshot().pendingCount, 1);
  assert.equal(h.snapshot().error, '');
  h.writes[1].resolve();
  await settle();
  assert.equal(h.snapshot().pendingCount, 0);
});

test('failed writes retry only the signed-in customer outbox', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  h.writes[0].reject(new Error('offline'));
  await settle();
  h.setUid(accountB);
  h.store.save(order('bobby-0001'));
  await settle();
  h.writes[1].reject(new Error('offline'));
  await settle();
  h.store.retry();
  await settle();
  assert.deepEqual(h.writes.map(({ uid }) => uid), [accountA, accountB, accountB]);
  assert.equal(h.writes[2].value.id, 'bobby-0001');
  h.writes[2].resolve();
  await settle();
  assert.equal(h.storage.getItem(pendingOrdersKey(accountB)), null);
  assert.equal(JSON.parse(h.storage.getItem(pendingOrdersKey(accountA)))[0].id, 'alice-0001');
  h.setUid(accountA);
  await settle();
  assert.equal(h.writes[3].uid, accountA);
  assert.equal(h.writes[3].value.id, 'alice-0001');
  h.writes[3].resolve();
  await settle();
});

test('offline account checkout is kept locally and syncs on reconnect', async (t) => {
  const h = harness(t, { uid: accountA, online: false });
  assert.equal(h.store.save(order('alice-0001')), true);
  await settle();
  assert.equal(h.writes.length, 0);
  assert.equal(h.snapshot().syncState, 'offline');
  assert.equal(h.snapshot().pendingCount, 1);
  assert.equal(JSON.parse(h.storage.getItem(pendingOrdersKey(accountA)))[0].id, 'alice-0001');
  h.setOnline(true);
  await settle();
  assert.equal(h.writes.length, 1);
  h.writes[0].resolve();
  await settle();
  h.listener().next([order('alice-0001')]);
  assert.equal(h.snapshot().syncState, 'synced');
  assert.equal(h.snapshot().pendingCount, 0);
});

test('retry and reconnect preserve an unsynced account order when browser storage is blocked', async (t) => {
  const blockedStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  };
  const h = harness(t, { uid: accountA, online: false, storage: blockedStorage });
  assert.equal(h.store.save(order('alice-0001')), true);
  assert.equal(h.snapshot().pendingCount, 1);
  assert.match(h.snapshot().error, /Keep this page open/i);
  h.store.retry();
  assert.equal(h.snapshot().pendingCount, 1, 'retry must retain orders that could not be persisted');
  h.setOnline(true);
  await settle();
  assert.equal(h.writes.length, 1, 'reconnecting must upload the in-memory checkout');
  assert.equal(h.writes[0].value.id, 'alice-0001');
  h.writes[0].resolve();
  await settle();
  assert.equal(h.snapshot().pendingCount, 0);
});

test('blocked guest storage reports failure without throwing or requiring sign-in', (t) => {
  const h = harness(t, { storage: {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('blocked'); }
  } });
  assert.doesNotThrow(() => assert.equal(h.store.save(order('guest-0001')), false));
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['guest-0001']);
  assert.match(h.snapshot().error, /could not be saved/i);
  assert.equal(h.writes.length, 0);
});

test('pending account saves prevent destructive mutations until sync completes', async (t) => {
  const h = harness(t, { uid: accountA });
  h.store.save(order('alice-0001'));
  await settle();
  assert.equal(await h.store.remove('alice-0001'), false);
  assert.equal(await h.store.clear(), false);
  assert.equal(h.removals.length, 0);
  assert.equal(h.clears.length, 0);
  assert.match(h.snapshot().error, /finish syncing/i);
  assert.equal(h.snapshot().pendingCount, 1);
});

test('clear account history clears the account remotely and never touches guest history', async (t) => {
  const guest = order('guest-0001');
  const h = harness(t, { uid: accountA, storage: memoryStorage({ [ORDER_HISTORY_KEY]: JSON.stringify([guest]) }) });
  const accountOrders = Array.from({ length: MAX_ORDER_HISTORY + 1 }, (_, index) => order(`alice-${String(index).padStart(4, '0')}`));
  h.listener().next(accountOrders);
  assert.equal(h.snapshot().orders.length, MAX_ORDER_HISTORY);
  const clearing = h.store.clear();
  await settle();
  assert.equal(h.clears.length, 1);
  assert.equal(h.clears[0].uid, accountA, 'clear targets the full account collection, not just rendered records');
  assert.equal(h.snapshot().busy, true);
  h.clears[0].resolve();
  assert.equal(await clearing, true);
  assert.deepEqual(h.snapshot().orders, []);
  assert.equal(h.snapshot().busy, false);
  assert.equal(JSON.parse(h.storage.getItem(ORDER_HISTORY_KEY))[0].id, guest.id);
});

test('offline account deletion is refused without losing visible history', async (t) => {
  const h = harness(t, { uid: accountA });
  h.listener().next([order('alice-0001')]);
  h.setOnline(false);
  assert.equal(await h.store.remove('alice-0001'), false);
  assert.equal(await h.store.clear(), false);
  assert.equal(h.removals.length, 0);
  assert.equal(h.clears.length, 0);
  assert.equal(h.snapshot().orders[0].id, 'alice-0001');
});

for (const operation of ['remove', 'clear']) {
  for (const outcome of ['resolve', 'reject']) {
    test(`late ${operation} ${outcome} cannot change a different account or its busy state`, async (t) => {
      const h = harness(t, { uid: accountA });
      h.listener().next([order('alice-0001')]);
      const mutation = operation === 'remove' ? h.store.remove('alice-0001') : h.store.clear();
      await settle();
      const request = operation === 'remove' ? h.removals[0] : h.clears[0];
      assert.equal(request.uid, accountA);
      h.setUid(accountB);
      h.listener().next([order('bobby-0001')]);
      const before = h.snapshot();
      request[outcome](new Error('late failure'));
      assert.equal(await mutation, false);
      assert.deepEqual(h.snapshot(), before);
      assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['bobby-0001']);
      assert.equal(h.snapshot().error, '');
    });
  }
}

test('A to B to A does not let an old deletion remove a newly loaded record', async (t) => {
  const h = harness(t, { uid: accountA });
  h.listener().next([order('alice-0001')]);
  const removing = h.store.remove('alice-0001');
  await settle();
  h.setUid(accountB);
  h.setUid(accountA);
  h.listener().next([order('alice-0001'), order('alice-0002')]);
  h.removals[0].resolve();
  assert.equal(await removing, false);
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['alice-0001', 'alice-0002']);
});

test('checkout while a cloud clear is pending waits and then saves the new order', async (t) => {
  const h = harness(t, { uid: accountA });
  h.listener().next([order('alice-old1')]);
  const clearing = h.store.clear();
  await settle();
  h.store.save(order('alice-new1'));
  await settle();
  assert.equal(h.writes.length, 0);
  h.clears[0].resolve();
  assert.equal(await clearing, true);
  await settle();
  assert.deepEqual(h.snapshot().orders.map(({ id }) => id), ['alice-new1']);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].value.id, 'alice-new1');
  h.writes[0].resolve();
  await settle();
});

test('guest deletion updates the repeat basket, and clear removes it', async (t) => {
  const older = order('guest-old1', { createdAt: '2026-12-03T09:00:00Z', items: [{ id: 'soap', name: 'Soap', qty: 1, price: 1000 }] });
  const newer = order('guest-new1');
  const h = harness(t, { storage: memoryStorage({ [ORDER_HISTORY_KEY]: JSON.stringify([newer, older]), [LAST_ORDER_KEY]: JSON.stringify(newer.items) }) });
  assert.equal(await h.store.remove(newer.id), true);
  assert.deepEqual(JSON.parse(h.storage.getItem(LAST_ORDER_KEY)), normalizeOrder(older).items);
  assert.equal(await h.store.clear(), true);
  assert.equal(h.storage.getItem(ORDER_HISTORY_KEY), null);
  assert.equal(h.storage.getItem(LAST_ORDER_KEY), null);
  assert.deepEqual(h.snapshot().orders, []);
});
