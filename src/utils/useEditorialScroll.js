import { useLayoutEffect } from 'react';
import { gsap, isLowPower, refreshMotion } from './motion.js';
import { useTextMotion } from './useTextMotion.js';

export function useEditorialScroll(rootRef) {
  useTextMotion(rootRef);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;

      const artwork = root.querySelector('[data-scroll-parallax]');
      if (artwork) {
        gsap.to(artwork, {
          y: -24,
          ease: 'none',
          scrollTrigger: { trigger: artwork, start: 'top bottom', end: 'bottom top', scrub: 1 }
        });
      }

      refreshMotion();
    }, root);

    return () => media.revert();
  }, [rootRef]);
}
