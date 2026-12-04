import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';

export function CartSummaryBar({ onOpenCart }) {
  const { totalItems, totalPrice, hasUnpricedItems } = useCart();
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {totalItems > 0 && (
        <motion.div
          initial={reducedMotion ? false : { y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reducedMotion ? undefined : { y: 96, opacity: 0 }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
          className="cart-summary-bar pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center"
        >
          <motion.button
            type="button"
            whileHover={reducedMotion ? undefined : { scale: 1.025, y: -2 }}
            whileTap={reducedMotion ? undefined : { scale: .97 }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 28 }}
            onClick={onOpenCart}
            className="basket-summary-button morph-control pointer-events-auto inline-flex max-w-full items-center gap-3 whitespace-nowrap rounded-full bg-[color:var(--ink)] px-5 py-3 text-white shadow-[var(--shadow)]"
          >
            <span className="basket-summary-count inline-flex h-6 w-6 items-center justify-center rounded-full bg-[color:var(--sky)] text-xs font-bold text-[color:var(--text-on-accent)]">
              {totalItems}
            </span>

            <span className="text-sm font-semibold">View basket</span>

            {totalPrice > 0 && (
              <>
                <span className="h-3.5 w-px bg-current opacity-25" />
                <span className="text-sm font-bold">
                  RWF {totalPrice.toLocaleString()}
                  {hasUnpricedItems && <span className="ml-1 text-[10px]">+ pending</span>}
                </span>
              </>
            )}

            <ShoppingCart className="h-4 w-4 opacity-70" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
