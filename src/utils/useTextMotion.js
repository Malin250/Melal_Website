import { useLayoutEffect } from 'react';
import { SplitText } from 'gsap/SplitText';
import { gsap, ScrollTrigger, isLowPower, refreshMotion } from './motion.js';
import '../styles/text-motion.css';

gsap.registerPlugin(SplitText);

const HEADINGS = 'h1, h2, [data-split-text]';
const REVEALS = '[data-reveal], [data-scroll-reveal], [data-motion-reveal]';
const LABELS = '[data-decode], nav a, .fh-kicker, .catalog-kicker, .catalog-section-kicker, .page-kicker, .page-section-kicker';
const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function interactiveContent(element) {
  return element.closest('article, [data-product-card], [role="dialog"]')
    || element.querySelector('input, textarea, select, button, a');
}

/** Progressive enhancement: the rendered text stays readable until a tween runs. */
export function useTextMotion(rootRef, revision = '') {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const media = gsap.matchMedia();
    const splitInstances = [];
    const restore = [];
    const cleanups = [];
    let disposed = false;

    media.add({
      reduced: '(prefers-reduced-motion: reduce)',
      standard: '(prefers-reduced-motion: no-preference)'
    }, (context) => {
        const { conditions } = context;
        const minimal = conditions.reduced || isLowPower();
        const headings = Array.from(root.querySelectorAll(HEADINGS)).filter((element) => !interactiveContent(element));
        const sections = Array.from(root.querySelectorAll(REVEALS))
          .filter((element) => !element.closest('[data-product-card]'));

        // A from tween is created only when its batch reaches the viewport.
        // A failed animation therefore never leaves offscreen content hidden.
        if (sections.length) ScrollTrigger.batch(sections, {
          start: 'top 92%',
          once: true,
          interval: 0.08,
          batchMax: minimal ? 6 : 4,
          onEnter: (batch) => context.add(() => {
            gsap.from(batch, {
              opacity: minimal ? 0.45 : 0,
              ...(minimal ? {} : { y: 28, clipPath: 'inset(0 0 100% 0)' }),
              immediateRender: false,
              duration: minimal ? 0.6 : 0.85,
              stagger: minimal ? 0 : 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity,clipPath'
            });
          })
        });

        if (!minimal) headings.forEach((element) => {
          // SplitText manages the original aria-label and hides visual fragments
          // from assistive technology; reverting restores the original markup.
          const originalMarkup = element.innerHTML;
          const originalLabel = element.getAttribute('aria-label');
          try {
            const split = SplitText.create(element, {
              type: 'lines,words',
              mask: 'lines',
              linesClass: 'motion-line',
              wordsClass: 'motion-word',
              autoSplit: true,
              aria: 'auto',
              onSplit: (self) => gsap.from(self.words, {
                yPercent: 110,
                opacity: 0,
                immediateRender: false,
                duration: 0.85,
                stagger: { amount: 0.22 },
                ease: 'expo.out',
                clearProps: 'transform,opacity',
                onInterrupt: () => self.words.forEach(word => { word.style.removeProperty('transform'); word.style.removeProperty('opacity'); }),
                scrollTrigger: {
                  trigger: element,
                  start: 'top 92%',
                  once: true
                }
              })
            });
            splitInstances.push(split);
          } catch {
            // Unsupported text keeps its original, visible React markup.
            element.innerHTML = originalMarkup;
            if (originalLabel === null) element.removeAttribute('aria-label');
            else element.setAttribute('aria-label', originalLabel);
          }
        });

        const counters = Array.from(root.querySelectorAll('[data-count]'))
          .filter((element) => Number.isFinite(Number(element.dataset.count)));
        counters.forEach((element) => {
          const original = element.textContent;
          const originalCount = element.dataset.count;
          const originalLabel = element.getAttribute('aria-label');
          if (!originalLabel) element.setAttribute('aria-label', original);
          restore.push(() => {
            // React may already have rendered a new count before effect cleanup.
            if (element.dataset.count === originalCount) element.textContent = original;
            if (originalLabel === null) element.removeAttribute('aria-label');
            else element.setAttribute('aria-label', originalLabel);
          });
        });
        if (!minimal && counters.length) ScrollTrigger.batch(counters, {
          start: 'top 95%',
          once: true,
          onEnter: (batch) => context.add(() => {
            batch.forEach((element) => {
              const target = Number(element.dataset.count);
              const countKey = element.dataset.count;
              const original = element.textContent;
              const value = { number: 0 };
              gsap.to(value, {
                number: target,
                duration: 0.9,
                ease: 'power3.out',
                onUpdate: () => {
                  if (disposed || element.dataset.count !== countKey) return;
                  const number = Math.round(value.number).toLocaleString('en-RW');
                  element.textContent = `${element.dataset.countPrefix || ''}${number}${element.dataset.countSuffix || ''}`;
                },
                onComplete: () => {
                  if (element.dataset.count === countKey) element.textContent = original;
                }
              });
            });
          })
        });

        if (!minimal) {
          const accents = Array.from(root.querySelectorAll('h1 em, h2 em'));
          accents.forEach((element) => element.classList.add('motion-accent'));
          if (accents.length) ScrollTrigger.batch(accents, {
            start: 'top 92%', once: true,
            onEnter: (batch) => batch.forEach((element) => element.classList.add('motion-accent--active'))
          });
          cleanups.push(() => accents.forEach((element) => element.classList.remove('motion-accent', 'motion-accent--active')));

          Array.from(root.querySelectorAll(LABELS)).forEach((element) => {
            if (element.closest('[data-product-card], [role="dialog"]')) return;
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) {
              const node = walker.currentNode;
              if (node.textContent.trim() && !node.parentElement.closest('[aria-hidden="true"]')) {
                nodes.push({ node, original: node.textContent });
              }
            }
            if (!nodes.length || nodes.map(({ original }) => original).join('').trim().length > 90) return;
            const originalLabel = element.getAttribute('aria-label');
            if (!originalLabel) element.setAttribute('aria-label', element.textContent.trim());
            let tween;
            const decode = () => {
              if (disposed) return;
              tween?.kill();
              const progress = { value: 0 };
              tween = gsap.to(progress, {
                value: 1, duration: 0.65, ease: 'power3.out',
                onUpdate: () => nodes.forEach(({ node, original }) => {
                  const resolved = Math.floor(original.length * progress.value);
                  node.textContent = Array.from(original, (character, index) => (
                    index < resolved || !/[a-z0-9]/i.test(character)
                      ? character : CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)]
                  )).join('');
                }),
                onComplete: () => nodes.forEach(({ node, original }) => { node.textContent = original; })
              });
            };
            element.addEventListener('pointerenter', decode, { passive: true });
            element.addEventListener('focusin', decode);
            cleanups.push(() => {
              tween?.kill();
              element.removeEventListener('pointerenter', decode);
              element.removeEventListener('focusin', decode);
              nodes.forEach(({ node, original }) => { node.textContent = original; });
              if (originalLabel === null) element.removeAttribute('aria-label');
              else element.setAttribute('aria-label', originalLabel);
            });
          });
        }
        refreshMotion();
        return () => {
          cleanups.splice(0).forEach((cleanup) => cleanup());
          splitInstances.splice(0).forEach((split) => split.revert());
          restore.splice(0).forEach((reset) => reset());
        };
      }, root);

    return () => {
      disposed = true;
      media.revert();
    };
  }, [rootRef, revision]);
}
