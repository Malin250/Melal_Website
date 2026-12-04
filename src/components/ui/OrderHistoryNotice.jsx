import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

export function OrderHistoryNotice() {
  const { user } = useAuth();
  const { historyError, pendingOrderCount, historySyncState } = useCart();
  const location = useLocation();
  const [dismissed, setDismissed] = useState('');
  const noticeKey = `${user?.uid || 'guest'}:${historyError}:${pendingOrderCount}`;
  if (!historyError || location.pathname === '/orders' || dismissed === noticeKey) return null;
  if (!pendingOrderCount && !(historySyncState === 'guest' && historyError.includes('opened in WhatsApp'))) return null;

  return (
    <aside role="status" className="fc-order-history-toast fixed bottom-24 left-4 right-4 z-[70] mx-auto max-w-lg rounded-xl border border-[color:var(--line)] bg-[color:var(--bg-card)] p-4 text-base text-[color:var(--text)] shadow-xl">
      <button type="button" onClick={() => setDismissed(noticeKey)} className="float-right ml-3 rounded p-1" aria-label="Dismiss history notice"><X size={20} /></button>
      <p>{historyError}</p>
      <Link to="/orders" className="mt-2 inline-block font-bold underline">View order history</Link>
    </aside>
  );
}
