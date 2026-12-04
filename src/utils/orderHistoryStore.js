import {
  LAST_ORDER_KEY, MAX_ORDER_HISTORY, ORDER_HISTORY_KEY, normalizeOrder,
  normalizeOrders, pendingOrdersKey, readStoredOrders
} from './orderHistory.js';

function syncError(error) {
  if (error?.code === 'permission-denied' || error?.code === 'firestore/permission-denied') {
    return 'Account history is unavailable. Please try again later. You can still order on WhatsApp.';
  }
  return 'Could not sync your history. Check your connection and retry. You can still order on WhatsApp.';
}

// A separate store makes identity changes, late callbacks and offline retries testable.
// Only guest records use the shared history key. Account outboxes are scoped by UID.
export function createOrderHistoryStore({ storage, remote, getCurrentUid, isOnline = () => true, timeoutMs = 12000 }) {
  let snapshot = { uid: null, ready: false, orders: [], loading: true, error: '', syncState: 'loading', pendingCount: 0, busy: false };
  const listeners = new Set();
  let generation = 0;
  let unsubscribe;
  let loadingTimer;
  let remoteOrders = [];
  let pending = new Map();
  const memoryOutboxes = new Map();
  let inFlight = new Map();
  let serverSeen = false;
  let outboxWritable = true;
  let erasingAccountData = false;

  const emit = (update) => {
    snapshot = { ...snapshot, ...update };
    listeners.forEach((listener) => listener());
  };
  const active = (version, uid) => generation === version && snapshot.uid === uid && (getCurrentUid() || null) === uid;
  const visible = () => normalizeOrders([...pending.values(), ...remoteOrders]).slice(0, MAX_ORDER_HISTORY);
  const persistPending = () => {
    try {
      if (!pending.size) storage?.removeItem(pendingOrdersKey(snapshot.uid));
      else storage?.setItem(pendingOrdersKey(snapshot.uid), JSON.stringify([...pending.values()]));
      outboxWritable = Boolean(storage);
    } catch {
      outboxWritable = false;
    }
  };
  const stateForPending = () => !isOnline() ? 'offline' : pending.size ? 'syncing' : serverSeen ? 'synced' : 'loading';
  const publishPending = (update = {}) => emit({ orders: visible(), pendingCount: pending.size, syncState: stateForPending(), ...update });

  const flushPending = () => {
    const uid = snapshot.uid;
    if (!uid || snapshot.busy || !snapshot.ready || !isOnline() || !active(generation, uid)) return;
    const version = generation;
    pending.forEach((order, id) => {
      if (inFlight.has(id)) return;
      // Promise.resolve().then also catches synchronous SDK/configuration failures.
      const task = Promise.resolve().then(() => {
        if (!active(version, uid)) return false;
        return remote.save(uid, order).then(() => true);
      }).then((saved) => {
        if (!saved || !active(version, uid)) return;
        // Retain a confirmed write until its listener snapshot arrives.
        remoteOrders = normalizeOrders([order, ...remoteOrders]);
        pending.delete(id);
        persistPending();
        publishPending({ error: pending.size ? snapshot.error : '' });
      }).catch((error) => {
        if (!active(version, uid)) return;
        publishPending({ loading: false, error: outboxWritable ? syncError(error) : 'History could not sync or be saved on this device. Keep this page open and retry.', syncState: 'error' });
      }).finally(() => inFlight.delete(id));
      inFlight.set(id, task);
    });
  };

  const start = (uid, ready = true) => {
    uid = uid || null;
    // Retry/reconnect must preserve unsynced orders even if storage is blocked.
    if (snapshot.uid) memoryOutboxes.set(snapshot.uid, pending);
    generation += 1;
    const version = generation;
    unsubscribe?.();
    unsubscribe = undefined;
    clearTimeout(loadingTimer);
    remoteOrders = [];
    pending = new Map();
    inFlight = new Map();
    erasingAccountData = false;
    serverSeen = false;
    outboxWritable = true;
    if (!uid) {
      emit({ uid, ready, orders: readStoredOrders(storage).slice(0, MAX_ORDER_HISTORY), loading: !ready, error: '', syncState: ready ? 'guest' : 'loading', pendingCount: 0, busy: false });
      return;
    }
    pending = new Map(normalizeOrders([
      ...(memoryOutboxes.get(uid)?.values() || []),
      ...readStoredOrders(storage, pendingOrdersKey(uid))
    ]).map((order) => [order.id, order]));
    memoryOutboxes.set(uid, pending);
    emit({ uid, ready, orders: visible(), loading: true, error: '', syncState: isOnline() ? 'loading' : 'offline', pendingCount: pending.size, busy: false });
    if (!ready || !active(version, uid)) return;
    loadingTimer = setTimeout(() => {
      if (active(version, uid) && !serverSeen) publishPending({ loading: false, error: syncError(), syncState: isOnline() ? 'error' : 'offline' });
    }, timeoutMs);
    try {
      unsubscribe = remote.watch(uid, (orders, metadata = {}) => {
        if (!active(version, uid)) return;
        remoteOrders = normalizeOrders(orders);
        if (!metadata.fromCache) {
          serverSeen = true;
          clearTimeout(loadingTimer);
        }
        publishPending({
          loading: !serverSeen && !remoteOrders.length && !pending.size,
          error: !isOnline() ? 'You are offline. Account history will sync when you reconnect.' : pending.size ? snapshot.error : '',
          syncState: !isOnline() ? 'offline' : pending.size || metadata.hasPendingWrites ? 'syncing' : serverSeen ? 'synced' : 'loading'
        });
      }, (error) => {
        if (!active(version, uid)) return;
        clearTimeout(loadingTimer);
        publishPending({ loading: false, error: syncError(error), syncState: 'error' });
      });
      flushPending();
    } catch (error) {
      clearTimeout(loadingTimer);
      publishPending({ loading: false, error: syncError(error), syncState: 'error' });
    }
  };

  const saveGuest = (order) => {
    const orders = normalizeOrders([order, ...readStoredOrders(storage), ...snapshot.orders]).slice(0, MAX_ORDER_HISTORY);
    let saved = false;
    try {
      if (!storage) throw new Error('Storage unavailable');
      storage.setItem(ORDER_HISTORY_KEY, JSON.stringify(orders));
      saved = true;
      // Legacy repeat-basket storage remains guest-only.
      storage.setItem(LAST_ORDER_KEY, JSON.stringify(order.items));
    } catch { /* Keep checkout available even when browser storage is blocked. */ }
    emit({ orders, error: saved ? '' : 'Your basket opened in WhatsApp, but history could not be saved in this browser.', syncState: 'guest' });
    return saved;
  };

  const save = (value) => {
    if (erasingAccountData) {
      emit({ error: 'Account data is being removed. Please wait before saving another order.' });
      return false;
    }
    const order = normalizeOrder(value);
    if (!order) {
      emit({ error: 'Your basket opened in WhatsApp, but this order could not be saved to history.' });
      return false;
    }
    const uid = getCurrentUid() || null;
    if (snapshot.uid !== uid || !snapshot.ready) start(uid, true);
    if (!uid) return saveGuest(order);
    pending.set(order.id, order);
    persistPending();
    publishPending({ loading: false, error: outboxWritable ? '' : 'Your order is waiting to sync. Keep this page open: browser storage is unavailable.' });
    flushPending();
    return true;
  };

  const mutate = async (id) => {
    const uid = snapshot.uid;
    const version = generation;
    if (!snapshot.ready || snapshot.busy || !active(version, uid)) return false;
    if (pending.size) {
      emit({ error: 'Wait for your saved orders to finish syncing before deleting history.' });
      return false;
    }
    if (!uid) {
      const orders = id ? snapshot.orders.filter((order) => order.id !== id) : [];
      try {
        if (!storage) throw new Error('Storage unavailable');
        if (orders.length) {
          storage.setItem(ORDER_HISTORY_KEY, JSON.stringify(orders));
          storage.setItem(LAST_ORDER_KEY, JSON.stringify(orders[0].items));
        } else {
          storage.removeItem(ORDER_HISTORY_KEY);
          storage.removeItem(LAST_ORDER_KEY);
        }
        emit({ orders, error: '' });
        return true;
      } catch {
        emit({ error: 'Your history could not be removed from this browser. Please try again.' });
        return false;
      }
    }
    if (!isOnline()) {
      emit({ error: 'Reconnect before deleting account history.', syncState: 'offline' });
      return false;
    }
    emit({ busy: true, error: '' });
    let timer;
    try {
      await Promise.race([
        Promise.resolve().then(() => id ? remote.remove(uid, id) : remote.clear(uid)),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Timed out')), timeoutMs); })
      ]);
      if (!active(version, uid)) return false;
      remoteOrders = id ? remoteOrders.filter((order) => order.id !== id) : [];
      publishPending({ error: '' });
      return true;
    } catch (error) {
      if (active(version, uid)) emit({ error: syncError(error) });
      return false;
    } finally {
      clearTimeout(timer);
      if (active(version, uid)) {
        emit({ busy: false });
        flushPending();
      }
    }
  };

  const eraseAccountData = async (uid) => {
    const version = generation;
    if (!uid || snapshot.uid !== uid || !active(version, uid) || snapshot.busy) return false;
    if (!isOnline()) {
      emit({ error: 'Reconnect before deleting your account data.', syncState: 'offline' });
      return false;
    }
    emit({ busy: true, error: '' });
    erasingAccountData = true;
    try {
      // Pause new sends and wait for already-started writes before clearing
      // Firestore, so an in-flight save cannot recreate an order afterward.
      await Promise.allSettled([...inFlight.values()]);
      if (!active(version, uid)) return false;
      await remote.eraseAccountData(uid);
      if (!active(version, uid)) return false;
      // Pending account orders are private to this UID and must not reappear
      // if the customer signs in again in this browser session.
      storage?.removeItem(pendingOrdersKey(uid));
      pending.clear();
      inFlight.clear();
      memoryOutboxes.delete(uid);
      remoteOrders = [];
      publishPending({ error: '', loading: false });
      return true;
    } catch (error) {
      if (active(version, uid)) emit({ error: syncError(error) });
      return false;
    } finally {
      erasingAccountData = false;
      if (active(version, uid)) emit({ busy: false });
    }
  };

  return {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getSnapshot: () => snapshot,
    setIdentity(uid, ready) {
      if (snapshot.uid !== (uid || null) || snapshot.ready !== ready) start(uid, ready);
    },
    save,
    remove: (id) => mutate(id),
    clear: () => mutate(),
    eraseAccountData,
    retry() { start(getCurrentUid() || null, snapshot.ready); },
    storageChanged(key) {
      if (key === null || key === ORDER_HISTORY_KEY || (snapshot.uid && key === pendingOrdersKey(snapshot.uid))) {
        start(getCurrentUid() || null, snapshot.ready);
      }
    },
    networkChanged() {
      if (!snapshot.uid) return;
      if (isOnline()) {
        if (snapshot.busy) return;
        start(snapshot.uid, snapshot.ready);
      } else publishPending({ error: 'You are offline. Account history will sync when you reconnect.', syncState: 'offline' });
    },
    stop() {
      generation += 1;
      unsubscribe?.();
      clearTimeout(loadingTimer);
      // StrictMode remounts effects on the same store instance.
      snapshot = { ...snapshot, ready: false };
    }
  };
}
