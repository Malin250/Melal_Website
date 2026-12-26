import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { PixelProductImage } from '../effects/PixelProductImage.jsx';
import { PriceEnquiry } from './PriceEnquiry.jsx';
import { hasProductPrice, formatProductPrice as formatPrice } from '../../utils/productPrice.js';


export function InteractiveProductCard({ product, onQuickView, onAddToCart, isAdded, view = 'big-icon' }) {
  const reducedMotion = useReducedMotion();

  const availability = 'Confirm availability';

  const productImage = (className) => (
    <PixelProductImage product={product} className={className} />
  );

  const addButton = (compact = false) => !hasProductPrice(product.price) ? <PriceEnquiry product={product} /> : (
    <motion.button
      type="button"
      whileHover={reducedMotion ? undefined : { scale: 1.035 }}
      whileTap={reducedMotion ? undefined : { scale: .91 }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 25 }}
      onClick={onAddToCart}
      className={`morph-control inline-flex items-center justify-center overflow-hidden rounded-full font-black ${compact ? 'min-h-11 min-w-11 px-2 text-[10px]' : 'min-h-11 px-4 text-xs'} ${isAdded ? 'bg-[color:var(--sky)] text-[color:var(--text-on-accent)]' : 'bg-[color:var(--ink)] text-white'}`}
      aria-label={isAdded ? `${product.name} added to basket` : `Add ${product.name} to basket`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isAdded ? (
          <motion.span key="added" initial={{ opacity: 0, scale: .7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5" />{!compact && 'Added'}</motion.span>
        ) : (
          <motion.span key="add" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="inline-flex items-center gap-1"><Plus className="h-3.5 w-3.5" />{!compact && 'Add to basket'}</motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );



  if (view === 'list') {
    return (
      <article data-product-card data-flip-id={product.id} className="group flex items-center gap-3 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-2.5 shadow-[var(--shadow)]">
        <button type="button" onClick={onQuickView} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`View ${product.name}`}>
          <span className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">{productImage('p-1.5')}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-[color:var(--text)]">{product.name}</span><span className="mt-1 block text-xs font-bold text-[color:var(--text-soft)]"><span data-count={Number(product.price) > 0 ? product.price : undefined} data-count-prefix="RWF ">{formatPrice(product.price)}</span></span></span>
        </button>
        {addButton(true)}
      </article>
    );
  }

  if (view === 'detailed-list') {
    return (
      <article data-product-card data-flip-id={product.id} className="group grid gap-4 rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow)] sm:grid-cols-[8rem_1fr_auto] sm:items-center">
        <motion.button type="button" onClick={onQuickView} whileHover={reducedMotion ? undefined : { scale: 1.025 }} whileTap={reducedMotion ? undefined : { scale: .985 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }} className="h-32 overflow-hidden rounded-2xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]" aria-label={`View ${product.name}`}>{productImage('p-3')}</motion.button>
        <button type="button" onClick={onQuickView} className="min-w-0 text-left">
          <span className="eyebrow text-[color:var(--brand)]">{product.category || 'Products'}</span>
          <span className="mt-2 block text-lg font-black text-[color:var(--text)]">{product.name}</span>
          <span className="mt-1 block text-xs text-[color:var(--text-soft)]">{[product.company, availability].filter(Boolean).join(' · ')}</span>
          <span className="mt-4 block text-base font-black text-[color:var(--text)]"><span data-count={Number(product.price) > 0 ? product.price : undefined} data-count-prefix="RWF ">{formatPrice(product.price)}</span></span>
        </button>
        <div className="sm:justify-self-end">{addButton(false)}</div>
      </article>
    );
  }

  if (view === 'icon') {
    return (
      <article data-product-card data-flip-id={product.id} className="group overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-2 shadow-[var(--shadow)]">
        <motion.button type="button" onClick={onQuickView} whileHover={reducedMotion ? undefined : { scale: 1.025 }} whileTap={reducedMotion ? undefined : { scale: .985 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }} className="block w-full text-left" aria-label={`View ${product.name}`}>
          <span className="block aspect-square overflow-hidden rounded-xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">{productImage('p-2')}</span>
          <span className="mt-2 block truncate px-1 text-[11px] font-black text-[color:var(--text)]">{product.name}</span>
          <span className="mt-1 block px-1 text-[10px] font-bold text-[color:var(--text-soft)]"><span data-count={Number(product.price) > 0 ? product.price : undefined} data-count-prefix="RWF ">{formatPrice(product.price)}</span></span>
        </motion.button>
        <div className="mt-2 flex justify-end">{addButton(true)}</div>
      </article>
    );
  }

  return (
    <article data-product-card data-flip-id={product.id} className="group relative overflow-hidden rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)]">
      <motion.button type="button" onClick={onQuickView} whileHover={reducedMotion ? undefined : { scale: 1.018 }} whileTap={reducedMotion ? undefined : { scale: .99 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }} className="block w-full text-left" aria-label={`View ${product.name}`}>
        <div className="relative aspect-square overflow-hidden bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">
          {productImage('p-5')}
          <span className="absolute left-3 top-3 max-w-[75%] truncate rounded-full bg-[color:var(--ink)] px-2.5 py-1 text-[9px] font-black uppercase tracking-[.12em] text-white dark:bg-[color:var(--sky)] dark:text-[color:var(--text-on-accent)]">{product.category || 'Products'}</span>
          <span className="absolute bottom-3 left-3 rounded-full border border-[color:var(--line)] bg-[color:var(--paper-glass)] px-2 py-1 text-[9px] font-bold text-[color:var(--ink)]">{availability}</span>
        </div>
        <div className="p-4 pb-3"><h2 className="line-clamp-2 min-h-10 text-sm font-black leading-5 text-[color:var(--text)]">{product.name}</h2><p className="mt-3 text-base font-black tracking-tight text-[color:var(--text)]"><span data-count={Number(product.price) > 0 ? product.price : undefined} data-count-prefix="RWF ">{formatPrice(product.price)}</span></p></div>
      </motion.button>
      <div className="px-4 pb-4">{addButton(false)}</div>
    </article>
  );
}
