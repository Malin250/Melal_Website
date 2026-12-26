import React, { createContext, useContext, useReducer, useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { hasProductPrice } from '../utils/productPrice.js';
import { useAuth } from './AuthContext.jsx';
import { auth } from '../../firebase.js';
import { createOrderHistoryStore } from '../utils/orderHistoryStore.js';
import { watchAccountOrders, saveAccountOrder, deleteAccountOrder, clearAccountOrders } from '../services/orderHistory.js';
import { eraseAccountData } from '../services/accountData.js';

const CartContext = createContext(null);

const STORAGE_KEY = 'bld-cart';

function loadCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* storage full – silently ignore */
  }
}

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { id, name, imageUrl, imageFallbackUrl, price, quantity = 1 } = action.payload;
      const amount = Math.min(100, Math.max(1, Math.floor(Number(quantity) || 1)));
      const existing = state.find((item) => item.id === id);
      if (existing) {
        return state.map((item) =>
          item.id === id ? { ...item, qty: Math.min(100, item.qty + amount) } : item
        );
      }
      return [...state, { id, name, imageUrl, imageFallbackUrl, price, qty: amount }];
    }
    case 'REMOVE_ITEM':
      return state.filter((item) => item.id !== action.payload);
    case 'UPDATE_QTY':
      return state.map((item) =>
        item.id === action.payload.id
          ? { ...item, qty: Math.min(100, Math.max(1, action.payload.qty)) }
          : item
      );
    case 'CLEAR':
      return [];
    case 'REPLACE':
      return Array.isArray(action.payload) ? action.payload : state;
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [items, dispatch] = useReducer(cartReducer, null, loadCart);
  const [history] = useState(() => createOrderHistoryStore({
    storage: browserStorage(),
    remote: { watch: watchAccountOrders, save: saveAccountOrder, remove: deleteAccountOrder, clear: clearAccountOrders, eraseAccountData },
    getCurrentUid: () => auth.currentUser?.uid || null,
    isOnline: () => navigator.onLine !== false
  }));
  const historySnapshot = useSyncExternalStore(history.subscribe, history.getSnapshot);
  const uid = user?.uid || null;
  // Gate in render as well as in callbacks: no frame can display another account.
  const currentScope = historySnapshot.uid === uid && (auth.currentUser?.uid || null) === uid;
  const orderHistory = currentScope && !authLoading ? historySnapshot.orders : [];
  const historyLoading = authLoading || !currentScope || historySnapshot.loading;

  useLayoutEffect(() => {
    history.setIdentity(uid, !authLoading);
    return () => history.stop();
  }, [history, uid, authLoading]);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  useEffect(() => {
    const syncBrowserStorage = (event) => {
      history.storageChanged(event.key);
      if (event.key === STORAGE_KEY) dispatch({ type: 'REPLACE', payload: loadCart() });
    };
    const syncNetwork = () => history.networkChanged();
    window.addEventListener('storage', syncBrowserStorage);
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('storage', syncBrowserStorage);
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, [history]);

  const addItem = (product, quantity = 1) =>
    dispatch({ type: 'ADD_ITEM', payload: { ...product, quantity } });

  const removeItem = (id) =>
    dispatch({ type: 'REMOVE_ITEM', payload: id });

  const updateQty = (id, qty) =>
    dispatch({ type: 'UPDATE_QTY', payload: { id, qty } });

  const clearCart = () => {
    saveCart([]);
    dispatch({ type: 'CLEAR' });
  };

  const repeatOrder = (orderId) => {
    const current = history.getSnapshot();
    if (!current.ready || current.uid !== (auth.currentUser?.uid || null)) return;
    const order = current.orders.find((entry) => entry.id === orderId);
    if (!order?.items?.length) return;
    order.items.forEach((item) => {
      for (let index = 0; index < Math.min(Number(item.qty) || 1, 100); index += 1) {
        dispatch({ type: 'ADD_ITEM', payload: item });
      }
    });
  };

  const repeatLastOrder = () => repeatOrder(history.getSnapshot().orders[0]?.id);

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce((sum, i) => sum + (hasProductPrice(i.price) ? Number(i.price) * i.qty : 0), 0);
  const hasUnpricedItems = items.some((item) => !hasProductPrice(item.price));
  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        repeatLastOrder,
        hasLastOrder: orderHistory.length > 0,
        totalItems,
        totalPrice,
        hasUnpricedItems,
        orderHistory,
        saveOrder: history.save,
        repeatOrder,
        deleteOrder: history.remove,
        clearOrderHistory: history.clear,
        eraseAccountData: history.eraseAccountData,
        historyLoading,
        historyError: currentScope ? historySnapshot.error : '',
        historySyncState: currentScope && !authLoading ? historySnapshot.syncState : 'loading',
        historyBusy: currentScope && historySnapshot.busy,
        pendingOrderCount: currentScope ? historySnapshot.pendingCount : 0,
        retryHistorySync: history.retry
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
