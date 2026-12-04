import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  test('Firestore ownership and order validation (requires the Firestore emulator)', {
    skip: 'Run with Firebase emulators:exec; see docs/firebase-setup.md.'
  }, () => {});
} else {
  const { initializeApp, deleteApp } = await import('firebase/app');
  const { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, serverTimestamp, setDoc, updateDoc } = await import('firebase/firestore');
  const projectId = 'demo-melal-website';
  const emulatorAddress = process.env.FIRESTORE_EMULATOR_HOST;
  const emulatorUrl = new URL(`http://${emulatorAddress}`);
  const contexts = new Map();
  const assertSucceeds = async (operation) => { await operation; };
  const assertFails = async (operation) => {
    await assert.rejects(operation, (error) => error.code === 'permission-denied');
  };
  const context = (uid) => {
    const key = uid || 'guest';
    if (!contexts.has(key)) {
      const app = initializeApp({ projectId, apiKey: 'demo-api-key', appId: `demo-${key}` }, `rules-test-${key}`);
      const database = getFirestore(app);
      connectFirestoreEmulator(database, emulatorUrl.hostname, Number(emulatorUrl.port), uid ? {
        mockUserToken: { sub: uid }
      } : undefined);
      contexts.set(key, { app, database });
    }
    return contexts.get(key).database;
  };

  const makeItem = (index = 0) => ({
    id: `product-${index}`,
    name: 'Rice 1 kg',
    imageUrl: '',
    imageFallbackUrl: '/images/product-placeholder.svg',
    price: 2000,
    qty: 1
  });
  const makeOrder = (id = 'order-12345678', updates = {}) => ({
    id,
    createdAt: '2026-12-04T10:30:00.000Z',
    status: 'whatsapp-handoff',
    items: [makeItem()],
    totalPrice: 2000,
    totalItems: 1,
    hasUnpricedItems: false,
    customerName: 'A customer',
    neighborhood: 'Zindiro',
    deliveryDetails: '',
    deliveryWindow: '30–45 minutes',
    deliveryFare: 'Free',
    savedAt: serverTimestamp(),
    ...updates
  });
  const orderRef = (database, uid = 'alice', orderId = 'order-12345678') => doc(database, 'users', uid, 'orders', orderId);

  before(() => {
    assert.match(emulatorAddress, /^(127\.0\.0\.1|localhost):\d+$/, 'Rule tests may only connect to a local emulator.');
  });
  beforeEach(async () => {
    const response = await fetch(`${emulatorUrl.origin}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: 'DELETE' });
    assert.equal(response.ok, true, `Could not clear the local emulator: ${await response.text()}`);
  });
  after(async () => { await Promise.all([...contexts.values()].map(({ app }) => deleteApp(app))); });

  test('owner can create, list, read, update and delete their own orders', async () => {
    const database = context('alice');
    const reference = orderRef(database);
    await assertSucceeds(setDoc(reference, makeOrder()));
    await assertSucceeds(getDoc(reference));
    await assertSucceeds(getDocs(query(collection(database, 'users', 'alice', 'orders'), orderBy('createdAt', 'desc'), limit(50))));
    await assertSucceeds(updateDoc(reference, { customerName: 'Alice', savedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(reference));
  });

  test('another account cannot read, list, create, overwrite or delete an owner order', async () => {
    const alice = context('alice');
    const bob = context('bob');
    await assertSucceeds(setDoc(orderRef(alice), makeOrder()));
    await assertFails(getDoc(orderRef(bob)));
    await assertFails(getDocs(collection(bob, 'users', 'alice', 'orders')));
    await assertFails(setDoc(orderRef(bob, 'alice', 'order-another'), makeOrder('order-another')));
    await assertFails(setDoc(orderRef(bob), makeOrder()));
    await assertFails(deleteDoc(orderRef(bob)));
    await assertSucceeds(setDoc(orderRef(bob, 'bob'), makeOrder()));
  });

  test('signed-out clients cannot read, list, create or delete orders', async () => {
    const alice = context('alice');
    const guest = context();
    await assertSucceeds(setDoc(orderRef(alice), makeOrder()));
    await assertFails(getDoc(orderRef(guest)));
    await assertFails(getDocs(collection(guest, 'users', 'alice', 'orders')));
    await assertFails(setDoc(orderRef(guest), makeOrder()));
    await assertFails(deleteDoc(orderRef(guest)));
    await assertFails(getDoc(doc(guest, 'users', 'alice', 'preferences', 'deliveryLocation')));
  });

  test('profile documents and unrelated collections are denied even to the owner', async () => {
    const database = context('alice');
    await assertFails(setDoc(doc(database, 'users', 'alice'), { name: 'Alice' }));
    await assertFails(getDoc(doc(database, 'users', 'alice')));
    await assertFails(setDoc(doc(database, 'orders', 'public-order'), makeOrder('public-order')));
    await assertFails(getDoc(doc(database, 'orders', 'public-order')));
  });

  test('customers can manage one validated preferred delivery location under their own UID', async () => {
    const alice = context('alice');
    const bob = context('bob');
    const location = doc(alice, 'users', 'alice', 'preferences', 'deliveryLocation');
    await assertSucceeds(setDoc(location, { neighborhoodId: 'kimironko', details: 'Near the market', updatedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(location));
    await assertSucceeds(updateDoc(location, { details: 'Blue gate by the market', updatedAt: serverTimestamp() }));
    await assertFails(getDoc(doc(bob, 'users', 'alice', 'preferences', 'deliveryLocation')));
    await assertFails(setDoc(doc(bob, 'users', 'alice', 'preferences', 'deliveryLocation'), {
      neighborhoodId: 'kimironko', details: '', updatedAt: serverTimestamp()
    }));
    await assertFails(setDoc(doc(alice, 'users', 'alice', 'preferences', 'other'), {
      neighborhoodId: 'kimironko', details: '', updatedAt: serverTimestamp()
    }));
    await assertFails(setDoc(location, { neighborhoodId: 'outside-rwanda', details: '', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(location, { neighborhoodId: 'other', details: 'x'.repeat(181), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(location, { neighborhoodId: 'other', details: '', updatedAt: serverTimestamp(), phone: '0780000000' }));
    await assertSucceeds(deleteDoc(location));
  });

  test('50-item orders fit within the rules evaluation budget', async () => {
    const database = context('alice');
    const items = Array.from({ length: 50 }, (_, index) => makeItem(index));
    const id = 'order-50-items-123';
    await assertSucceeds(setDoc(orderRef(database, 'alice', id), makeOrder(id, { items, totalItems: 50, totalPrice: 100000 })));
  });

  test('null prices and empty image strings are allowed', async () => {
    const database = context('alice');
    await assertSucceeds(setDoc(orderRef(database), makeOrder(undefined, {
      items: [{ ...makeItem(), price: null, imageUrl: '', imageFallbackUrl: '' }],
      totalPrice: 0,
      hasUnpricedItems: true
    })));
  });

  test('invalid root fields, bounds, IDs and client timestamps are rejected', async () => {
    const database = context('alice');
    const invalidUpdates = [
      { id: 'different-id' },
      { createdAt: 'not-a-date' },
      { status: 'completed' },
      { totalPrice: -1 },
      { totalPrice: '2000' },
      { totalItems: 0 },
      { totalItems: 5001 },
      { totalItems: 1.5 },
      { hasUnpricedItems: 'false' },
      { customerName: 'x'.repeat(81) },
      { neighborhood: 'x'.repeat(121) },
      { deliveryDetails: 'x'.repeat(181) },
      { deliveryWindow: 45 },
      { deliveryFare: 1000 },
      { savedAt: new Date('2020-01-01T00:00:00Z') },
      { extraField: true }
    ];
    for (const updates of invalidUpdates) {
      await assertFails(setDoc(orderRef(database), makeOrder(undefined, updates)));
    }
    const missingField = makeOrder();
    delete missingField.customerName;
    await assertFails(setDoc(orderRef(database), missingField));
    const longId = 'x'.repeat(81);
    await assertFails(setDoc(orderRef(database, 'alice', longId), makeOrder(longId)));
  });

  test('invalid item lists, counts and first-item quantities are rejected', async () => {
    const database = context('alice');
    const invalidItems = [
      [],
      'not-a-list',
      [null],
      [{ ...makeItem(), qty: 0 }],
      [{ ...makeItem(), qty: 101 }],
      [{ ...makeItem(), qty: 1.5 }],
      Array.from({ length: 51 }, (_, index) => makeItem(index))
    ];
    for (const [index, items] of invalidItems.entries()) {
      const id = `invalid-items-${String(index).padStart(4, '0')}`;
      await assertFails(setDoc(orderRef(database, 'alice', id), makeOrder(id, { items })));
    }
  });

  test('the original order reference and creation time cannot be changed', async () => {
    const database = context('alice');
    await assertSucceeds(setDoc(orderRef(database), makeOrder()));
    await assertFails(updateDoc(orderRef(database), { id: 'replacement-id', savedAt: serverTimestamp() }));
    await assertFails(updateDoc(orderRef(database), { createdAt: '2026-12-05T10:30:00.000Z', savedAt: serverTimestamp() }));
  });
}
