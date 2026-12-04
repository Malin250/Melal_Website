import { useEffect } from 'react';
import { gsap, isLowPower } from './motion.js';

export function useChromeMotion(pathname) {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;
      let current;
      let x;
      let y;
      const reset = () => {
        if (!current) return;
        x.tween.kill(); y.tween.kill();
        current.style.removeProperty('transform');
        current = null;
      };
      const move = event => {
        const button = event.target.closest('.fh-button, .catalog-button, .page-button, .fc-footer-cta, .btn-primary');
        if (!button || button.closest('[role="dialog"]') || button.matches(':disabled')) { reset(); return; }
        if (current !== button) {
          reset(); current = button;
          x = gsap.quickTo(button, 'x', { duration: 0.6, ease: 'power3.out' });
          y = gsap.quickTo(button, 'y', { duration: 0.6, ease: 'power3.out' });
        }
        const bounds = button.getBoundingClientRect();
        x((event.clientX - bounds.left - bounds.width / 2) * 0.12);
        y((event.clientY - bounds.top - bounds.height / 2) * 0.12);
      };
      document.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', reset);
      return () => {
        reset();
        document.removeEventListener('pointermove', move);
        document.documentElement.removeEventListener('pointerleave', reset);
      };
    });

    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;
      const pending = new Map();
      const decode = event => {
        const link = event.target.closest('.fc-nav-link');
        if (!link || pending.has(link) || (event.relatedTarget instanceof Node && link.contains(event.relatedTarget))) return;
        const nodes = [...link.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        const text = nodes.map(node => node.textContent);
        const label = link.getAttribute('aria-label');
        if (!label) link.setAttribute('aria-label', link.textContent.trim());
        const state = { value: 0 };
        const restore = () => {
          nodes.forEach((node, index) => { node.textContent = text[index]; });
          if (label === null) link.removeAttribute('aria-label');
          pending.delete(link);
        };
        const tween = gsap.to(state, { value: 1, duration: 0.65, ease: 'power3.out',
          onUpdate: () => nodes.forEach((node, n) => { node.textContent = [...text[n]].map((character, index) => index < text[n].length * state.value || !/[a-z]/i.test(character) ? character : '01X'[Math.floor(Math.random() * 3)]).join(''); }),
          onComplete: restore });
        pending.set(link, { tween, restore });
      };
      document.addEventListener('pointerover', decode, { passive: true });
      document.addEventListener('focusin', decode);
      return () => {
        document.removeEventListener('pointerover', decode);
        document.removeEventListener('focusin', decode);
        pending.forEach(({ tween, restore }) => { tween.kill(); restore(); });
      };
    });
    return () => media.revert();
  }, [pathname]);
}
