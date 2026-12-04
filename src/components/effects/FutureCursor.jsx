import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './effects.css';

/** A pointer accent. The platform cursor remains available everywhere. */
export function FutureCursor({ enabled = true }) {
  const rootRef = useRef(null);
  const dotRef = useRef(null);
  const followerRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const dot = dotRef.current;
    const follower = followerRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!enabled || !root || !dot || !follower || !ring || !label || !window.matchMedia) return undefined;

    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let visible = false;
    let interaction = null;
    let labelText = '';
    gsap.set(dot, { xPercent: -50, yPercent: -50, x: -100, y: -100 });
    gsap.set(follower, { x: -100, y: -100 });
    gsap.set(ring, { xPercent: -50, yPercent: -50, scale: 1 });

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
    const ringX = gsap.quickTo(follower, 'x', { duration: 0.38, ease: 'power3.out' });
    const ringY = gsap.quickTo(follower, 'y', { duration: 0.38, ease: 'power3.out' });

    const highlight = (target) => {
      const element = target instanceof Element ? target : null;
      const control = element?.closest('a, button, input, select, textarea, [role="button"], [data-cursor]');
      const nextInteraction = control && !control.matches(':disabled, [aria-disabled="true"]') ? control : null;
      const cursorTarget = nextInteraction ? element?.closest('[data-cursor]') : null;
      const nextLabel = cursorTarget ? (cursorTarget.dataset.cursor || 'Explore').trim().slice(0, 28) : '';
      if (interaction === nextInteraction && labelText === nextLabel) return;
      interaction = nextInteraction;
      labelText = nextLabel;
      root.dataset.interactive = interaction ? 'true' : 'false';
      root.dataset.label = labelText ? 'true' : 'false';
      label.textContent = labelText;
      gsap.to(ring, { scale: interaction ? 1.45 : 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
    };

    const hide = () => {
      visible = false;
      root.dataset.visible = 'false';
      highlight(null);
    };
    const move = (event) => {
      if (!motion.matches || (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen')) {
        hide();
        return;
      }
      if (!visible) {
        // Reset the cached tween start, so returning to the window never flies
        // the accent across the screen from its previous pointer position.
        dotX(event.clientX, event.clientX);
        dotY(event.clientY, event.clientY);
        ringX(event.clientX, event.clientX);
        ringY(event.clientY, event.clientY);
        visible = true;
        root.dataset.visible = 'true';
      } else {
        dotX(event.clientX);
        dotY(event.clientY);
        ringX(event.clientX);
        ringY(event.clientY);
      }
      highlight(event.target);
    };
    const over = (event) => {
      if (motion.matches) highlight(event.target);
    };
    const visibilityChanged = () => {
      if (document.hidden) hide();
    };
    const preferenceChanged = () => {
      if (!motion.matches) hide();
    };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerover', over, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', visibilityChanged);
    motion.addEventListener('change', preferenceChanged);

    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', visibilityChanged);
      motion.removeEventListener('change', preferenceChanged);
      [dotX, dotY, ringX, ringY].forEach((quickTo) => quickTo.tween.kill());
      gsap.killTweensOf([dot, follower, ring]);
      root.dataset.visible = 'false';
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={rootRef} className="future-cursor" data-visible="false" data-interactive="false" data-label="false" aria-hidden="true">
      <span ref={dotRef} className="future-cursor__dot" />
      <span ref={followerRef} className="future-cursor__follower">
        <span ref={ringRef} className="future-cursor__ring" />
        <span ref={labelRef} className="future-cursor__label" />
      </span>
    </div>
  );
}

export default FutureCursor;
