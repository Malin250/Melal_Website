import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, isLowPower } from '../../utils/motion.js';
import { useChromeMotion } from '../../utils/useChromeMotion.js';
import './motion.css';

export function MotionLayer({ blocked }) {
  const progressRef = useRef(null);
  const lenisRef = useRef(null);
  const { pathname } = useLocation();
  useChromeMotion(pathname);

  useEffect(() => {
    const media = gsap.matchMedia();
    document.documentElement.dataset.motionTier = isLowPower() ? 'light' : 'full';
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;
      let disposed = false;
      let destroy;
      import('lenis').then(({ default: Lenis }) => {
        if (disposed) return;
        const lenis = new Lenis({
          duration: 0.85, smoothWheel: true, syncTouch: false,
          prevent: node => Boolean(node.closest('input, textarea, select, [role="dialog"], [data-lenis-prevent], .fc-search-overlay, .cart-drawer-scroll, .overflow-y-auto'))
        });
        lenisRef.current = lenis;
        const tick = time => lenis.raf(time * 1000);
        const off = lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tick);
        document.documentElement.classList.add('motion-smooth');
        const sync = () => {
          const input = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
          if (document.body.style.overflow === 'hidden' || input) lenis.stop();
          else lenis.start();
        };
        const observer = new MutationObserver(sync);
        observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
        document.addEventListener('focusin', sync);
        document.addEventListener('focusout', sync);
        sync();
        destroy = () => {
          observer.disconnect();
          document.removeEventListener('focusin', sync);
          document.removeEventListener('focusout', sync);
          gsap.ticker.remove(tick);
          off?.();
          lenis.destroy();
          lenisRef.current = null;
          document.documentElement.classList.remove('motion-smooth');
        };
      }).catch(() => { /* Native scrolling remains fully usable if enhancement fails. */ });
      return () => { disposed = true; destroy?.(); };
    });
    return () => media.revert();
  }, []);

  useEffect(() => {
    if (blocked) lenisRef.current?.stop();
    else lenisRef.current?.start();
  }, [blocked]);

  useEffect(() => {
    if (pathname !== '/products') lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    let frame;
    const update = () => {
      frame = undefined;
      const range = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${range > 0 ? Math.min(1, window.scrollY / range) : 0})`;
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();
    return () => {
      resize.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname]);

  return <div className="motion-progress" aria-hidden="true"><span ref={progressRef} /></div>;
}
