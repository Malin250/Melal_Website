import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, MessageCircle, ShoppingBag, ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { playHaptic } from '../../utils/audioHaptics.js';

const WHATSAPP_URL = 'https://wa.me/250794018454';

function navItemClass(isActive) {
  return `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[9px] font-bold transition ${
    isActive
      ? 'bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-900/40 dark:text-emerald-100'
      : 'text-[#687b73] hover:text-[#0F5C45] dark:text-slate-300 dark:hover:text-white'
  }`;
}

export function MobileBottomNav({ onOpenCart }) {
  const { totalItems } = useCart();

  return (
    <nav
      aria-label="Quick navigation"
      className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-[#dce9e3] bg-white/95 px-2 pt-2 shadow-[0_-8px_28px_-20px_rgba(15,61,47,0.45)] backdrop-blur-xl md:hidden dark:border-slate-800 dark:bg-[#101a16]/95"
    >
      <div className="mx-auto flex max-w-lg items-center gap-1">
        <NavLink to="/" end className={({ isActive }) => navItemClass(isActive)}>
          <Home className="h-[18px] w-[18px]" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/products" className={({ isActive }) => navItemClass(isActive)}>
          <ShoppingBag className="h-[18px] w-[18px]" />
          <span>Shelves</span>
        </NavLink>
        <button
          type="button"
          onClick={() => {
            playHaptic('click');
            onOpenCart();
          }}
          className={`${navItemClass(false)} relative`}
          aria-label={`Open basket${totalItems ? `, ${totalItems} items` : ''}`}
        >
          <span className="relative">
            <ShoppingCart className="h-[18px] w-[18px]" />
            {totalItems > 0 && (
              <span className="absolute -right-2 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F28C28] px-1 text-[9px] font-extrabold text-[#15392f]">
                {totalItems > 99 ? '99+' : totalItems}
              </span>
            )}
          </span>
          <span>Basket</span>
        </button>
        <NavLink
          to="/contact"
          className={({ isActive }) => navItemClass(isActive)}
          aria-label="Contact the shop"
        >
          <MessageCircle className="h-[18px] w-[18px]" />
          <span>Contact</span>
        </NavLink>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[9px] font-bold text-[#0F5C45] transition hover:bg-[#fff3e5] dark:text-emerald-200 dark:hover:bg-slate-800"
          aria-label="Chat with Boutique La Différence on WhatsApp"
        >
          <MessageCircle className="h-[18px] w-[18px] text-[#F28C28]" />
          <span>Chat</span>
        </a>
      </div>
    </nav>
  );
}
