import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';

export function CartSummaryBar({ onOpenCart }) {
  const { totalItems, totalPrice } = useCart();

  return (
    <AnimatePresence>
      {totalItems > 0 && (
        <motion.div
          initial={{ y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 96, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2"
        >
          <button
            type="button"
            onClick={onOpenCart}
            className="morph-control inline-flex items-center gap-3 rounded-full bg-[color:var(--ink)] px-5 py-3 text-[color:var(--paper)] shadow-[var(--shadow)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]"
          >
            {/* Item count badge */}
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[color:var(--sky)] text-xs font-bold text-[color:var(--ink)] dark:bg-[color:var(--ink)] dark:text-[color:var(--paper)]">
              {totalItems}
            </span>

            <span className="text-sm font-semibold">View basket</span>

            {totalPrice > 0 && (
              <>
                <span className="h-3.5 w-px bg-current opacity-25" />
                <span className="text-sm font-bold">
                  RWF {totalPrice.toLocaleString()}
                </span>
              </>
            )}

            <ShoppingCart className="h-4 w-4 opacity-70" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
