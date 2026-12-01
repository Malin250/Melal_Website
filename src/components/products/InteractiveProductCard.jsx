import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Check, ImageOff, Plus } from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: .32, delay: Math.min(.025 * index, .18), ease: [.25, .1, .25, 1] }
  })
};

function formatPrice(price) {
  return Number.isFinite(price) ? `RWF ${price.toLocaleString()}` : 'Ask for price';
}

export function InteractiveProductCard({ product, index, onQuickView, onAddToCart, isAdded, view = 'big-icon' }) {
  const reducedMotion = useReducedMotion();
  const [imageSrc, setImageSrc] = useState(product.imageUrl || product.imageFallbackUrl);
  const imageX = useMotionValue(0);
  const imageY = useMotionValue(0);
  const springX = useSpring(imageX, { stiffness: 210, damping: 22, mass: .55 });
  const springY = useSpring(imageY, { stiffness: 210, damping: 22, mass: .55 });

  useEffect(() => {
    setImageSrc(product.imageUrl || product.imageFallbackUrl);
  }, [product.imageUrl, product.imageFallbackUrl]);

  const handleImageError = () => {
    if (product.imageFallbackUrl && imageSrc !== product.imageFallbackUrl) setImageSrc(product.imageFallbackUrl);
    else setImageSrc('');
  };

  const followPointer = (event) => {
    if (reducedMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    imageX.set(((event.clientX - bounds.left) / bounds.width - .5) * 12);
    imageY.set(((event.clientY - bounds.top) / bounds.height - .5) * 12);
  };

  const returnImage = () => {
    imageX.set(0);
    imageY.set(0);
  };

  const availability = product.availability === 'in-stock'
    ? 'In stock'
    : product.availability === 'low-stock' ? 'Low stock' : 'Confirm in chat';

  const productImage = (className) => imageSrc ? (
    <motion.img
      src={imageSrc}
      alt={product.imageAlt || product.name}
      style={{ x: springX, y: springY }}
      className={`h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.04] ${className}`}
      loading="lazy"
      decoding="async"
      onError={handleImageError}
    />
  ) : (
    <span className="flex h-full flex-col items-center justify-center gap-1 text-[color:var(--text-soft)]"><ImageOff className="h-5 w-5" /><span className="text-[9px] font-bold">No image</span></span>
  );

  const addButton = (compact = false) => (
    <motion.button
      type="button"
      layout
      whileTap={reducedMotion ? undefined : { scale: .91, borderRadius: 12 }}
      onClick={onAddToCart}
      className={`morph-control inline-flex items-center justify-center overflow-hidden rounded-full font-black ${compact ? 'h-9 min-w-9 px-2 text-[10px]' : 'h-10 px-4 text-xs'} ${isAdded ? 'bg-[color:var(--sky)] text-[color:var(--ink)]' : 'bg-[color:var(--ink)] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]'}`}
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

  const shellProps = {
    custom: index,
    initial: reducedMotion ? false : 'hidden',
    whileInView: reducedMotion ? undefined : 'visible',
    viewport: { once: true, amount: .12 },
    variants: cardVariants
  };

  if (view === 'list') {
    return (
      <motion.article {...shellProps} className="group flex items-center gap-3 rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-2.5 shadow-[var(--shadow)]">
        <button type="button" onClick={onQuickView} onMouseMove={followPointer} onMouseLeave={returnImage} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`View ${product.name}`}>
          <span className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">{productImage('p-1.5')}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-[color:var(--text)]">{product.name}</span><span className="mt-1 block text-xs font-bold text-[color:var(--text-soft)]">{formatPrice(product.price)}</span></span>
        </button>
        {addButton(true)}
      </motion.article>
    );
  }

  if (view === 'detailed-list') {
    return (
      <motion.article {...shellProps} className="group grid gap-4 rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow)] sm:grid-cols-[8rem_1fr_auto] sm:items-center">
        <button type="button" onClick={onQuickView} onMouseMove={followPointer} onMouseLeave={returnImage} className="h-32 overflow-hidden rounded-2xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]" aria-label={`View ${product.name}`}>{productImage('p-3')}</button>
        <button type="button" onClick={onQuickView} className="min-w-0 text-left">
          <span className="eyebrow text-[color:var(--brand)]">{product.category || 'Everyday'}</span>
          <span className="mt-2 block text-lg font-black text-[color:var(--text)]">{product.name}</span>
          <span className="mt-1 block text-xs text-[color:var(--text-soft)]">{[product.company, availability].filter(Boolean).join(' · ')}</span>
          <span className="mt-4 block text-base font-black text-[color:var(--text)]">{formatPrice(product.price)}</span>
        </button>
        <div className="sm:justify-self-end">{addButton(false)}</div>
      </motion.article>
    );
  }

  if (view === 'icon') {
    return (
      <motion.article {...shellProps} className="group overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)] p-2 shadow-[var(--shadow)]">
        <button type="button" onClick={onQuickView} onMouseMove={followPointer} onMouseLeave={returnImage} className="block w-full text-left" aria-label={`View ${product.name}`}>
          <span className="block aspect-square overflow-hidden rounded-xl bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">{productImage('p-2')}</span>
          <span className="mt-2 block truncate px-1 text-[11px] font-black text-[color:var(--text)]">{product.name}</span>
          <span className="mt-1 block px-1 text-[10px] font-bold text-[color:var(--text-soft)]">{formatPrice(product.price)}</span>
        </button>
        <div className="mt-2 flex justify-end">{addButton(true)}</div>
      </motion.article>
    );
  }

  return (
    <motion.article {...shellProps} className="group relative overflow-hidden rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)]">
      <button type="button" onClick={onQuickView} onMouseMove={followPointer} onMouseLeave={returnImage} className="block w-full text-left" aria-label={`View ${product.name}`}>
        <div className="relative aspect-square overflow-hidden bg-[color:var(--paper)] dark:bg-[color:var(--surface)]">
          {productImage('p-5')}
          <span className="absolute left-3 top-3 max-w-[75%] truncate rounded-full bg-[color:var(--ink)] px-2.5 py-1 text-[9px] font-black uppercase tracking-[.12em] text-[color:var(--paper)] dark:bg-[color:var(--sky)] dark:text-[color:var(--ink)]">{product.category || 'Everyday'}</span>
          <span className="absolute bottom-3 left-3 rounded-full border border-[color:var(--line)] bg-[color:var(--paper-glass)] px-2 py-1 text-[9px] font-bold text-[color:var(--ink)]">{availability}</span>
        </div>
        <div className="p-4 pb-3"><h2 className="line-clamp-2 min-h-10 text-sm font-black leading-5 text-[color:var(--text)]">{product.name}</h2><p className="mt-3 text-base font-black tracking-tight text-[color:var(--text)]">{formatPrice(product.price)}</p></div>
      </button>
      <div className="px-4 pb-4">{addButton(false)}</div>
    </motion.article>
  );
}
