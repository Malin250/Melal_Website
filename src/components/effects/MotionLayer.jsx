import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, isLowPower } from '../../utils/motion.js';
import { useChromeMotion } from '../../utils/useChromeMotion.js';
import './motion.css';

export function MotionLayer({ blocked }) {
  const progressRef = useRef(null);
  const lenisRef = useRef(null);
  const wipeRef = useRef(null);
  const previousPath = useRef(null);
  const [section, setSection] = useState('Discover');
  const { pathname } = useLocation();
  useChromeMotion(pathname);

  useEffect(() => {
    if (previousPath.current === null || previousPath.current === pathname) { previousPath.current = pathname; return undefined; }
    previousPath.current = pathname;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
        if (isLowPower()) return;
        gsap.timeline().fromTo(wipeRef.current, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'power3.inOut' })
          .to(wipeRef.current, { clipPath: 'inset(0 0 0 100%)', duration: 0.6, ease: 'expo.out' });
      });
    return () => media.revert();
  }, [pathname]);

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
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    let frame;
    const update = () => {
      frame = undefined;
      const range = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${range > 0 ? Math.min(1, window.scrollY / range) : 0})`;
      const sections = [...document.querySelectorAll('main section[aria-labelledby], main header[aria-labelledby]')];
      const current = sections.filter(node => node.getBoundingClientRect().top < window.innerHeight * 0.45).at(-1) || sections[0];
      const heading = current && document.getElementById(current.getAttribute('aria-labelledby'));
      setSection(heading?.textContent?.replace(/\s+/g, ' ').slice(0, 32) || ({ '/products': 'The catalog', '/orders': 'Your orders', '/contact': 'Visit us', '/about': 'Our story' }[pathname] || 'Discover'));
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

  return <><div className="motion-progress" aria-hidden="true"><span ref={progressRef} /></div><div className="motion-section" aria-hidden="true"><span />{section}</div><div className="motion-atmosphere" aria-hidden="true" /><div ref={wipeRef} className="motion-route-wipe" aria-hidden="true" /></>;
}
