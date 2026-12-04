import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, CircleDot, Expand, X } from 'lucide-react';
import { STORY_PHASES } from '../data/storyArchive.js';
import { gsap, ScrollTrigger, isLowPower, refreshMotion } from '../utils/motion.js';
import '../styles/story.css';

const STORY_PHOTOS = STORY_PHASES.flatMap((phase, phaseIndex) => phase.photos.map((photo) => ({ ...photo, phaseIndex })));
const STORY_STOPS = STORY_PHASES.flatMap((phase, phaseIndex) => {
  const count = Math.min(3, phase.photos.length);
  return Array.from({ length: count }, (_, index) => {
    const photoIndex = count === 1 ? 0 : Math.round(index * (phase.photos.length - 1) / (count - 1));
    const photo = phase.photos[photoIndex];
    const globalIndex = STORY_PHASES.slice(0, phaseIndex).reduce((sum, item) => sum + item.photos.length, 0) + photoIndex;
    return { phase, phaseIndex, photo, globalIndex };
  });
});

function Photo({ photo, index, className = '', eager = false, onSelect }) {
  return (
    <figure className={`story-photo ${className}`}>
      <button className="story-photo-button" type="button" onClick={() => onSelect(index)} aria-label={`View ${photo.caption}`}>
        <img src={photo.src} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={refreshMotion} />
        <span className="story-photo-overlay"><span>{photo.caption}</span><ArrowUpRight size={17} /></span>
      </button>
    </figure>
  );
}

export function AboutPage() {
  const root = useRef(null);
  const timeline = useRef(null);
  const [selected, setSelected] = useState(-1);
  const [activeStop, setActiveStop] = useState(0);
  const reducedMotion = useReducedMotion();
  const photos = STORY_PHOTOS;
  const photoViewerOpen = selected >= 0;

  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return undefined;
    const media = gsap.matchMedia(page);
    media.add('(min-width: 0px)', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReduced) {
        gsap.fromTo('.story-hero-copy > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'power3.out' });
        gsap.fromTo('.story-hero-photo', { y: 38, rotate: (i) => i === 0 ? -5 : 4, opacity: 0 }, { y: 0, rotate: (i) => i === 0 ? -3 : 2, opacity: 1, duration: 1, stagger: 0.13, ease: 'power3.out' });
        gsap.utils.toArray('.story-reveal').forEach((element) => gsap.fromTo(element, { y: 30, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        }));
      }
      const steps = gsap.utils.toArray('[data-story-stop]');
      const triggers = steps.map((step, index) => ScrollTrigger.create({
        trigger: step,
        start: 'top 58%',
        end: 'bottom 42%',
        onEnter: () => setActiveStop(index),
        onEnterBack: () => setActiveStop(index),
      }));
      if (!prefersReduced && !isLowPower() && timeline.current) {
        gsap.fromTo('.story-thread-progress-fill', { scaleY: 0 }, {
          scaleY: 1, ease: 'none',
          scrollTrigger: { trigger: timeline.current, start: 'top center', end: 'bottom center', scrub: 0.4 },
        });
      }
      return () => triggers.forEach((trigger) => trigger.kill());
    });
    refreshMotion();
    return () => media.revert();
  }, []);

  useLayoutEffect(() => {
    if (!photoViewerOpen) return undefined;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event) => {
      if (event.key === 'Escape') setSelected(-1);
      if (event.key === 'ArrowRight') setSelected((i) => (i + 1) % photos.length);
      if (event.key === 'ArrowLeft') setSelected((i) => (i - 1 + photos.length) % photos.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; previous?.focus?.(); };
  }, [photoViewerOpen, photos.length]);

  const changePhoto = (direction) => setSelected((i) => (i + direction + photos.length) % photos.length);

  return (
    <div className="story-evolution-page" ref={root}>
      <section className="story-hero">
        <div className="story-hero-grid section-shell">
          <div className="story-hero-copy">
            <p className="story-kicker"><span /> A NEIGHBORHOOD SHOP, IN MOTION</p>
            <h1>Good things<br />keep <em>growing.</em></h1>
            <p className="story-hero-intro">A living archive of the shelves, little discoveries, and everyday essentials that shaped Boutique La Différence.</p>
            <a className="story-scroll-link" href="#shop-evolution">Follow the evolution <ArrowDown size={16} /></a>
            <div className="story-hero-foot"><span><CircleDot size={13} /> 4 CHAPTERS</span><span>{photos.length} MOMENTS FROM THE ARCHIVE</span></div>
          </div>
          <div className="story-hero-art" aria-label="Scenes from the shop archive">
            {[STORY_PHASES[0].photos[0], STORY_PHASES[2].photos[4], STORY_PHASES[3].photos[2]].map((photo, i) => (
              <div className={`story-hero-photo story-hero-photo--${i + 1}`} key={photo.src}><img src={photo.src} alt={photo.alt} fetchPriority={i === 0 ? 'high' : 'auto'} /></div>
            ))}
            <span className="story-hero-stamp">LOCAL<br />ROOTS<br /><small>FRESH FINDS</small></span>
            <span className="story-hero-index">ARCHIVE / 001—{String(photos.length).padStart(3, '0')}</span>
          </div>
        </div>
        <div className="story-hero-ribbon section-shell"><span>SMALL BEGINNINGS</span><i /><span>EVERYDAY DISCOVERIES</span><i /><span>ALWAYS MOVING FORWARD</span></div>
      </section>

      <section className="story-opening section-shell story-reveal" id="shop-evolution">
        <div><p className="story-overline">THE SHOP, OVER TIME</p><h2>From first shelves<br />to a fuller <em>everyday.</em></h2></div>
        <p>Move through the shop’s visual journey. These moments are arranged by what the shelves and spaces show: more room, more range, and more of the things neighbors come in for.</p>
      </section>

      <section className="story-thread-section" aria-label="Shop evolution timeline" ref={timeline}>
        <div className="story-thread-heading section-shell"><p className="story-overline">THE SHOP, FRAME BY FRAME</p><h2>One shop. <em>Always growing.</em></h2><p>Scroll to follow the shelves as the shop finds room for more.</p></div>
        <div className="story-thread-layout section-shell">
          <div className="story-thread-stage">
            <div className="story-thread-image-wrap">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img key={STORY_STOPS[activeStop].photo.src} src={STORY_STOPS[activeStop].photo.src} alt={STORY_STOPS[activeStop].photo.alt} initial={reducedMotion ? false : { opacity: 0, scale: 1.025 }} animate={{ opacity: 1, scale: 1 }} exit={reducedMotion ? undefined : { opacity: 0, scale: .99 }} transition={{ duration: reducedMotion ? 0 : .42, ease: [.2, .7, .2, 1] }} onLoad={refreshMotion} />
              </AnimatePresence>
              <span className="story-thread-photo-count">{String(activeStop + 1).padStart(2, '0')} <i>/</i> {String(STORY_STOPS.length).padStart(2, '0')}</span>
            </div>
            <div className="story-thread-caption"><span>{STORY_STOPS[activeStop].phase.eyebrow}</span><strong>{STORY_STOPS[activeStop].photo.caption.split(' · ')[0]}</strong></div>
          </div>
          <div className="story-thread-steps">
            <div className="story-thread-rail" aria-hidden="true"><span className="story-thread-progress-fill" /></div>
            {STORY_STOPS.map((stop, index) => (
              <article className={`story-thread-step${activeStop === index ? ' is-active' : ''}`} data-story-stop key={stop.photo.src}>
                <span className="story-thread-dot">{String(index + 1).padStart(2, '0')}</span>
                <p className="story-overline">{stop.phase.eyebrow}</p>
                <h3>{stop.photo.caption.split(' · ')[0]}</h3>
                <p>{stop.phase.copy}</p>
                <button type="button" className="story-thread-view" onClick={() => setSelected(stop.globalIndex)}>View this moment <Expand size={14} /></button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="story-archive section-shell">
        <div className="story-archive-heading story-reveal"><div><p className="story-overline">THE PHOTO ARCHIVE</p><h2>Every frame has<br />a little <em>history.</em></h2></div><p>Tap any photo to take a closer look. Browse each chapter in the order the shop visibly grew.</p></div>
        {STORY_PHASES.map((phase, phaseIndex) => (
          <section className="story-phase story-reveal" key={phase.key}>
            <header className="story-phase-header"><div><span className="story-phase-number">{phase.number}</span><div><p className="story-overline">{phase.eyebrow}</p><h3>{phase.title}</h3></div></div><p>{phase.copy}</p></header>
            <div className="story-gallery">{phase.photos.map((photo, i) => {
              const photoIndex = STORY_PHASES.slice(0, phaseIndex).reduce((sum, p) => sum + p.photos.length, 0) + i;
              return <Photo key={photo.src} photo={photo} index={photoIndex} onSelect={setSelected} className={`story-gallery-item story-gallery-item--${i % 7}`} />;
            })}</div>
          </section>
        ))}
      </section>

      <section className="story-ending section-shell story-reveal">
        <p className="story-overline">THE STORY IS STILL UNFOLDING</p><h2>Come see what’s<br /><em>on the shelves.</em></h2><p>Discover the everyday favorites and new finds waiting at Boutique La Différence.</p>
        <Link className="story-ending-primary" to="/products">Explore the shop <ArrowUpRight size={16} /></Link>
      </section>

      <AnimatePresence>
        {selected >= 0 && <motion.div className="story-lightbox" role="dialog" aria-modal="true" aria-label={`Photo ${selected + 1} of ${photos.length}`} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reducedMotion ? undefined : { opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(-1); }}>
          <button className="story-lightbox-close" type="button" onClick={() => setSelected(-1)} aria-label="Close photo viewer"><X /></button>
          <button className="story-lightbox-arrow story-lightbox-arrow--left" type="button" onClick={() => changePhoto(-1)} aria-label="Previous photo"><ArrowLeft /></button>
          <figure><AnimatePresence mode="wait" initial={false}><motion.img key={photos[selected].src} src={photos[selected].src} alt={photos[selected].alt} initial={reducedMotion ? false : { opacity: 0, scale: .985 }} animate={{ opacity: 1, scale: 1 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: reducedMotion ? 0 : .24 }} /></AnimatePresence><figcaption><span>{photos[selected].caption}</span><span>{String(selected + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span></figcaption><a className="story-lightbox-original" href={photos[selected].src} target="_blank" rel="noreferrer">Open full image <ArrowUpRight size={14} /></a></figure>
          <button className="story-lightbox-arrow story-lightbox-arrow--right" type="button" onClick={() => changePhoto(1)} aria-label="Next photo"><ArrowRight /></button>
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}
