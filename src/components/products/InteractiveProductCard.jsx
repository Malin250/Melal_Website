import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ImageOff, Plus } from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: 0.04 * i, ease: [0.25, 0.1, 0.25, 1] }
  })
};

export function InteractiveProductCard({
  product,
  index,
  onQuickView,
  onAddToCart,
  isAdded
}) {
  const reducedMotion = useReducedMotion();
  const [imageSrc, setImageSrc] = useState(product.imageUrl || product.imageFallbackUrl);

  useEffect(() => {
    setImageSrc(product.imageUrl || product.imageFallbackUrl);
  }, [product.imageUrl, product.imageFallbackUrl]);

  const handleImageError = () => {
    if (product.imageFallbackUrl && imageSrc !== product.imageFallbackUrl) {
      setImageSrc(product.imageFallbackUrl);
    } else {
      setImageSrc('');
    }
  };

  return (
    <motion.article
      custom={index}
      initial={reducedMotion ? false : 'hidden'}
      whileInView={reducedMotion ? undefined : 'visible'}
      viewport={{ once: true, amount: 0.15 }}
      variants={cardVariants}
      className="group relative overflow-hidden rounded-[1.5rem] border border-[#dce9e3] bg-white shadow-[0_12px_30px_-25px_rgba(15,61,47,0.42)] transition-all duration-300 hover:-translate-y-1 hover:border-[#F28C28]/60 hover:shadow-[0_22px_44px_-28px_rgba(15,61,47,0.42)] dark:border-slate-800 dark:bg-slate-900"
    >
      <button
        type="button"
        onClick={onQuickView}
        className="block w-full text-left"
      >
        <div className="relative overflow-hidden">
          <motion.div
            whileHover={reducedMotion ? undefined : { scale: 1.03 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative aspect-square w-full bg-[#f7faf8] dark:bg-slate-800"
          >
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={product.imageAlt || product.name}
                className="h-full w-full object-contain p-4"
                loading="lazy"
                decoding="async"
                onError={handleImageError}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-slate-400">
                <ImageOff className="h-7 w-7" strokeWidth={1.5} />
                <span className="text-[11px] font-medium">Product image unavailable</span>
              </div>
            )}
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <span className={`absolute left-3 top-3 rounded-full border border-[#dce9e3] bg-white/95 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#0F5C45] shadow-sm backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/85 dark:text-emerald-200 ${product.imageStatus ? 'right-24 truncate' : 'right-3'}`}>
            {product.category || 'Uncategorised'}
          </span>
          {product.imageStatus === 'illustration' && (
            <span className="absolute right-3 top-3 rounded-xl bg-white/90 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-[#526b59] shadow-sm">
              Illustration
            </span>
          )}
          {product.imageStatus === 'closest' && (
            <span className="absolute right-3 top-3 rounded-xl bg-amber-50/95 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-amber-800 shadow-sm">
              Similar pack
            </span>
          )}
        </div>

        <div className="p-4">
            <h2 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-[#15392f] dark:text-white">
            {product.name}
          </h2>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-base font-bold tracking-tight text-[#0F5C45] dark:text-white">
              {Number.isFinite(product.price)
                ? `RWF ${product.price.toLocaleString()}`
                : 'N/A'}
            </p>
          </div>
        </div>
      </button>

      <div className="px-4 pb-4">
        <motion.button
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
          whileHover={reducedMotion ? undefined : { y: -1 }}
          onClick={onAddToCart}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition-all duration-200 ${
            isAdded
              ? 'bg-[#F28C28] text-[#15392f]'
              : 'bg-[#fff3e5] text-[#15392f] hover:bg-[#F28C28] hover:text-[#15392f] dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-600 dark:hover:text-white'
          }`}
        >
          {/* Animate UI-style micro interaction for cart feedback */}
          <AnimatePresence mode="wait" initial={false}>
            {isAdded ? (
              <motion.span
                key="added"
                initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
                transition={{ duration: 0.16 }}
                className="inline-flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" />
                Added!
              </motion.span>
            ) : (
              <motion.span
                key="add"
                initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
                transition={{ duration: 0.16 }}
                className="inline-flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to Cart
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </motion.article>
  );
}
