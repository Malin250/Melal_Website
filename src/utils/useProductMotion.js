import { useLayoutEffect, useRef } from 'react';
import { Flip } from 'gsap/Flip';
import { gsap, ScrollTrigger, isLowPower, refreshMotion } from './motion.js';

gsap.registerPlugin(Flip);

/** One page owns card/image batches and a single parallax update, including new results. */
export function useProductMotion(rootRef, revision) {
  const seen = useRef(new Set());
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const media = gsap.matchMedia();
    media.add({ motion: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' }, (context) => {
      const { conditions } = context;
      // Dynamic callbacks belong to this media lifetime, so changing the motion
      // preference also reverts animations which began after initial setup.
      const simple = conditions.reduced || isLowPower();
      const controls = new Map();
      let active;
      let pending;
      let disposed = false;

      const reveal = batch => context.add(() => {
        if (disposed) return;
        batch.forEach(node => seen.current.add(node.dataset.flipId || node.dataset.productCard));
        const moving = batch.filter(node => !Flip.isFlipping(node));
        const flipping = batch.filter(node => Flip.isFlipping(node));
        if (moving.length) gsap.from(moving, {
          ...(simple ? {} : { y: 28 }), opacity: 0,
          duration: simple ? 0.6 : 0.85, stagger: 0.055, ease: 'power3.out',
          immediateRender: false, clearProps: simple ? 'opacity' : 'transform,opacity'
        });
        // Layout Flip owns the article transform. Newly exposed cards can still
        // fade in without competing with its position/scale interpolation.
        if (flipping.length) gsap.from(flipping, {
          opacity: 0, duration: 0.85, stagger: 0.055, ease: 'power3.out',
          immediateRender: false, clearProps: 'opacity'
        });
        if (!simple) {
          const frames = batch.flatMap(node => [...node.querySelectorAll('.pixel-image')]);
          const images = batch.flatMap(node => [...node.querySelectorAll('.pixel-image__image')]);
          if (frames.length) gsap.from(frames, { clipPath: 'inset(0 0 100% 0)', duration: 0.85, stagger: 0.055, ease: 'expo.out', immediateRender: false, clearProps: 'clipPath' });
          if (images.length) gsap.from(images, { scale: 1.15, duration: 1.05, stagger: 0.055, ease: 'power3.out', immediateRender: false, clearProps: 'transform' });
        }
      });
      const cards = [...root.querySelectorAll('[data-product-card]')].filter(node => !seen.current.has(node.dataset.flipId || node.dataset.productCard));
      const triggers = cards.length ? ScrollTrigger.batch(cards, { start: 'top 96%', once: true, interval: 0.1, batchMax: 6, onEnter: reveal }) : [];
      const otherImages = [...root.querySelectorAll('.pixel-image')].filter(node => !node.closest('[data-product-card], [role="dialog"]'));
      const imageTriggers = simple || !otherImages.length ? [] : ScrollTrigger.batch(otherImages, {
        start: 'top 98%', once: true, batchMax: 6,
        onEnter: batch => context.add(() => {
          if (disposed) return;
          gsap.from(batch, { clipPath: 'inset(0 0 100% 0)', duration: 0.85, stagger: 0.06, ease: 'expo.out', immediateRender: false, clearProps: 'clipPath' });
          const images = batch.map(node => node.querySelector('.pixel-image__image')).filter(Boolean);
          if (images.length) gsap.from(images, { scale: 1.15, duration: 1.05, ease: 'power3.out', immediateRender: false, clearProps: 'transform' });
        })
      });
      let parallax;
      const parallaxFrames = [...root.querySelectorAll('.pixel-image__parallax')];
      if (!simple) {
        // One trigger updates visible frames. Never one parallax trigger per card.
        parallax = ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: () => {
          if (disposed) return;
          parallaxFrames.forEach(frame => {
            const rect = frame.parentElement.getBoundingClientRect();
            if (rect.bottom > 0 && rect.top < window.innerHeight) gsap.set(frame, { y: (rect.top / window.innerHeight - 0.5) * 10 });
          });
        } });
      }

      const getControls = image => {
        if (controls.has(image)) return controls.get(image);
        let entry;
        context.add(() => {
          const glow = image.querySelector('.pixel-image__glow');
          const clearTilt = () => {
            if (!disposed && active !== image) gsap.set(image, { clearProps: 'transform' });
          };
          const options = { duration: 0.6, ease: 'power3.out' };
          gsap.set(image, { transformPerspective: 700 });
          entry = {
            rotateX: gsap.quickTo(image, 'rotationX', { ...options, onComplete: clearTilt }),
            rotateY: gsap.quickTo(image, 'rotationY', { ...options, onComplete: clearTilt }),
            glowX: glow ? gsap.quickTo(glow, 'x', options) : null,
            glowY: glow ? gsap.quickTo(glow, 'y', options) : null,
            glowOpacity: glow ? gsap.quickTo(glow, 'opacity', options) : null
          };
        });
        controls.set(image, entry);
        return entry;
      };
      const reset = () => {
        window.cancelAnimationFrame(pending);
        pending = undefined;
        if (!active) return;
        const entry = controls.get(active);
        active = null;
        entry?.rotateX(0);
        entry?.rotateY(0);
        entry?.glowOpacity?.(0);
      };
      const move = event => {
        if (simple || disposed || pending) return;
        const image = event.target instanceof Element ? event.target.closest('.pixel-image') : null;
        if (!image || image.closest('[role="dialog"]')) return;
        const { clientX, clientY, pointerType } = event;
        pending = window.requestAnimationFrame(() => {
          pending = undefined;
          if (disposed || !image.isConnected) return;
          if (active && active !== image) reset();
          active = image;
          const rect = image.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = clientX - rect.left;
          const y = clientY - rect.top;
          const tilt = pointerType === 'touch' ? 3 : 5;
          const entry = getControls(image);
          // Reuse at most five tweens per image instead of retaining two new
          // context records for every pointer frame.
          entry.rotateY((x / rect.width - 0.5) * tilt);
          entry.rotateX((0.5 - y / rect.height) * tilt);
          entry.glowX?.(x);
          entry.glowY?.(y);
          entry.glowOpacity?.(0.5);
        });
      };
      if (!simple) {
        root.addEventListener('pointermove', move, { passive: true });
        root.addEventListener('pointerdown', move, { passive: true });
        root.addEventListener('pointerleave', reset);
        root.addEventListener('pointerup', reset);
        root.addEventListener('pointercancel', reset);
        window.addEventListener('scroll', reset, { passive: true });
      }
      refreshMotion();
      return () => {
        disposed = true;
        root.removeEventListener('pointermove', move);
        root.removeEventListener('pointerdown', move);
        root.removeEventListener('pointerleave', reset);
        root.removeEventListener('pointerup', reset);
        root.removeEventListener('pointercancel', reset);
        window.removeEventListener('scroll', reset);
        window.cancelAnimationFrame(pending);
        [...triggers, ...imageTriggers].forEach(trigger => trigger.kill());
        parallax?.kill();
        controls.forEach(entry => Object.values(entry).forEach(setter => setter?.tween.kill()));
        controls.clear();
        if (parallaxFrames.length) gsap.set(parallaxFrames, { clearProps: 'transform' });
      };
    }, root);
    return () => media.revert();
  }, [rootRef, revision]);
}
