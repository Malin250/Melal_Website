import { useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Flip } from 'gsap/Flip';
import { useCart } from '../../context/CartContext.jsx';
import { allowsMotion, gsap, isLowPower } from '../../utils/motion.js';
import './basket-motion.css';

gsap.registerPlugin(Flip);

let cancelThemeReveal;

/** The preference update always runs, even when a browser cannot animate its snapshot. */
export function animateThemeChange(origin, commit) {
  cancelThemeReveal?.();
  if (!allowsMotion() || isLowPower()) {
    commit();
    return;
  }

  const bounds = origin?.getBoundingClientRect();
  const x = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2;
  const y = bounds ? bounds.top + bounds.height / 2 : 0;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const clips = [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`];
  let committed = false;
  const commitOnce = () => {
    if (committed) return;
    committed = true;
    flushSync(commit);
  };

  if (document.startViewTransition && document.documentElement.animate) {
    let transition;
    let animation;
    const finish = () => {
      if (cancelThemeReveal && cancelThemeReveal !== cancel) return;
      document.documentElement.classList.remove('basket-theme-changing');
      if (cancelThemeReveal === cancel) cancelThemeReveal = undefined;
    };
    const cancel = () => {
      animation?.cancel();
      transition?.skipTransition();
      finish();
    };
    try {
      document.documentElement.classList.add('basket-theme-changing');
      transition = document.startViewTransition(commitOnce);
      cancelThemeReveal = cancel;
      transition.ready.then(() => {
        if (!allowsMotion()) return transition.skipTransition();
        animation = document.documentElement.animate(
          { clipPath: clips },
          { duration: 760, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' },
        );
        return animation.finished.catch(() => {});
      }).catch(() => {}).finally(finish);
      transition.finished.catch(finish);
      return;
    } catch {
      cancel();
      commitOnce();
      return;
    }
  }

  // A decorative, click-through fallback keeps the actual toggle synchronous.
  commitOnce();
  const overlay = document.createElement('div');
  overlay.className = 'basket-theme-wipe';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.appendChild(overlay);
  const finish = () => {
    overlay.remove();
    if (cancelThemeReveal === cancel) cancelThemeReveal = undefined;
  };
  const timeline = gsap.timeline({ onComplete: finish });
  const cancel = () => { timeline.kill(); finish(); };
  cancelThemeReveal = cancel;
  timeline.fromTo(overlay, { clipPath: clips[0], opacity: 0.5 }, { clipPath: clips[1], duration: 0.65, ease: 'expo.out' })
    .to(overlay, { opacity: 0, duration: 0.6, ease: 'power3.out' }, 0.22);
}

/** Decorative feedback only: the original click reaches the cart immediately. */
export function BasketMotion() {
  const { totalItems } = useCart();
  const previousCount = useRef(totalItems);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const flights = new Map();
    const context = gsap.context(() => {});
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (isLowPower()) return undefined;
      const handleAdd = (event) => {
        const button = event.target instanceof Element ? event.target.closest('button') : null;
        if (!button || button.disabled || flights.size >= 2) return;
        const label = button.getAttribute('aria-label') || '';
        if (!/^add .+ to basket$/i.test(label) && !/^add to basket$/i.test(button.textContent.trim())) return;
        const source = button.closest('article, [role="dialog"], li')?.querySelector('.pixel-image__image, img:not(.pixel-image__preview)');
        const target = document.querySelector('[data-basket-target] svg');
        if (!source?.complete || !source.naturalWidth || !target) return;
        const bounds = source.getBoundingClientRect();
        const destination = target.getBoundingClientRect();
        if (!bounds.width || !bounds.height || destination.bottom < 0 || destination.top > window.innerHeight) return;
        const clone = source.cloneNode();
        clone.className = 'basket-flight-image';
        clone.removeAttribute('id');
        clone.removeAttribute('loading');
        clone.removeAttribute('srcset');
        clone.alt = '';
        clone.setAttribute('aria-hidden', 'true');
        Object.assign(clone.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
        document.body.appendChild(clone);
        const remove = () => { flights.delete(clone); clone.remove(); };
        try {
          context.add(() => {
            const state = Flip.getState(clone);
            // scale:true fits the destination with transforms, never animated dimensions.
            Flip.fit(clone, target, { scale: true });
            const flight = Flip.from(state, { scale: true, duration: 0.8, ease: 'power3.inOut', onComplete: remove });
            flight.to(clone, { opacity: 0, duration: 0.2 }, 0.6);
            flights.set(clone, flight);
          });
        } catch {
          remove();
        }
      };
      document.addEventListener('click', handleAdd, true);
      return () => {
        document.removeEventListener('click', handleAdd, true);
        flights.forEach((flight, clone) => { flight.kill(); clone.remove(); });
        flights.clear();
      };
    });
    return () => { media.revert(); context.revert(); cancelThemeReveal?.(); };
  }, [pathname]);

  useLayoutEffect(() => {
    const previous = previousCount.current;
    previousCount.current = totalItems;
    if (previous === totalItems) return undefined;
    const count = document.querySelector('[data-basket-count]');
    const value = count?.querySelector('[data-basket-count-value]');
    const icon = document.querySelector('[data-basket-target] svg');
    if (!value) return undefined;
    let outgoing;
    const media = gsap.matchMedia();
    media.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (context) => {
      const { conditions } = context;
      context.add(() => {
        if (!conditions.motion || isLowPower()) {
          gsap.from(value, { opacity: 0.6, duration: 0.6, immediateRender: false, clearProps: 'opacity' });
          return;
        }
        outgoing = document.createElement('span');
        outgoing.className = 'basket-count-previous';
        outgoing.textContent = previous;
        outgoing.setAttribute('aria-hidden', 'true');
        count.appendChild(outgoing);
        const direction = totalItems > previous ? 1 : -1;
        gsap.to(outgoing, { yPercent: -direction * 110, opacity: 0, duration: 0.6, ease: 'power3.out', onComplete: () => outgoing?.remove() });
        gsap.from(value, { yPercent: direction * 110, opacity: 0, duration: 0.6, ease: 'power3.out', immediateRender: false, clearProps: 'transform,opacity' });
        if (icon) gsap.fromTo(icon, { scale: 1 }, { scale: 1.22, duration: 0.3, repeat: 1, yoyo: true, ease: 'power3.out', clearProps: 'transform' });
      });
      return () => outgoing?.remove();
    });
    return () => { media.revert(); outgoing?.remove(); };
  }, [totalItems]);

  return null;
}
