import React, { createContext, useContext, useReducer, useEffect, useState } from 'react';
import { hasProductPrice } from '../utils/productPrice.js';

const CartContext = createContext(null);

const STORAGE_KEY = 'bld-cart';
const LAST_ORDER_KEY = 'bld-last-order';
const ORDER_HISTORY_KEY = 'bld-order-history-v1';
const MAX_ORDER_HISTORY = 50;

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

function loadLastOrder() {
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function loadOrderHistory() {
  try {
    const raw = window.localStorage.getItem(ORDER_HISTORY_KEY);
    const orders = raw ? JSON.parse(raw) : [];
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { id, name, imageUrl, imageFallbackUrl, price } = action.payload;
      const existing = state.find((item) => item.id === id);
      if (existing) {
        return state.map((item) =>
          item.id === id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...state, { id, name, imageUrl, imageFallbackUrl, price, qty: 1 }];
    }
    case 'REMOVE_ITEM':
      return state.filter((item) => item.id !== action.payload);
    case 'UPDATE_QTY':
      return state.map((item) =>
        item.id === action.payload.id
          ? { ...item, qty: Math.max(1, action.payload.qty) }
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
  const [items, dispatch] = useReducer(cartReducer, null, loadCart);
  const [hasLastOrder, setHasLastOrder] = useState(() => loadLastOrder().length > 0);
  const [orderHistory, setOrderHistory] = useState(loadOrderHistory);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  useEffect(() => {
    const syncBrowserStorage = (event) => {
      if (event.key === ORDER_HISTORY_KEY) setOrderHistory(loadOrderHistory());
      if (event.key === STORAGE_KEY) dispatch({ type: 'REPLACE', payload: loadCart() });
      if (event.key === LAST_ORDER_KEY) setHasLastOrder(loadLastOrder().length > 0);
    };
    window.addEventListener('storage', syncBrowserStorage);
    return () => window.removeEventListener('storage', syncBrowserStorage);
  }, []);

  const addItem = (product) =>
    dispatch({ type: 'ADD_ITEM', payload: product });

  const removeItem = (id) =>
    dispatch({ type: 'REMOVE_ITEM', payload: id });

  const updateQty = (id, qty) =>
    dispatch({ type: 'UPDATE_QTY', payload: { id, qty } });

  const clearCart = () => {
    saveCart([]);
    dispatch({ type: 'CLEAR' });
  };

  const saveLastOrder = () => {
    try {
      window.localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(items));
      setHasLastOrder(items.length > 0);
    } catch {
      /* storage full – ignore repeat-basket convenience */
    }
  };

  const repeatLastOrder = () => {
    loadLastOrder().forEach((item) => {
      for (let index = 0; index < Math.min(Number(item.qty) || 1, 100); index += 1) {
        dispatch({ type: 'ADD_ITEM', payload: item });
      }
    });
  };

  const saveOrder = (order) => {
    try {
      const nextHistory = [order, ...loadOrderHistory().filter((entry) => entry.id !== order.id)]
        .slice(0, MAX_ORDER_HISTORY);
      window.localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(nextHistory));
      window.localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order.items));
      setOrderHistory(nextHistory);
      setHasLastOrder(order.items.length > 0);
      return true;
    } catch {
      return false;
    }
  };

  const repeatOrder = (orderId) => {
    const order = loadOrderHistory().find((entry) => entry.id === orderId);
    if (!order?.items?.length) return;
    order.items.forEach((item) => {
      for (let index = 0; index < Math.min(Number(item.qty) || 1, 100); index += 1) {
        dispatch({ type: 'ADD_ITEM', payload: item });
      }
    });
  };

  const deleteOrder = (orderId) => {
    const nextHistory = loadOrderHistory().filter((entry) => entry.id !== orderId);
    try {
      window.localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      return false;
    }
    setOrderHistory(nextHistory);
    return true;
  };

  const clearOrderHistory = () => {
    try {
      window.localStorage.removeItem(ORDER_HISTORY_KEY);
      setOrderHistory([]);
      return true;
    } catch {
      return false;
    }
  };

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  const hasUnpricedItems = items.some((item) => !hasProductPrice(item.price));
  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        saveLastOrder,
        repeatLastOrder,
        hasLastOrder,
        totalItems,
        totalPrice,
        hasUnpricedItems,
        orderHistory,
        saveOrder,
        repeatOrder,
        deleteOrder,
        clearOrderHistory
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
