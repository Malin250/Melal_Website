import React, { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Expand, MessageCircle, X } from 'lucide-react';
import { STORY_PHASES } from '../data/storyArchive.js';
import { getWhatsAppUrl } from '../config/store.js';
import '../styles/story.css';

const STORY_PHOTOS = STORY_PHASES.flatMap((phase) => phase.photos);
const HERO_PHOTOS = [
  { label: 'Then', photo: STORY_PHASES[0].photos[3], alt: 'Groceries and bottles on the first wooden shelves' },
  { label: 'Now', photo: STORY_PHASES[3].photos[4], alt: 'The stocked aisle inside Boutique La Différence today' },
];
const FEATURED_PHOTOS = [
  STORY_PHASES[0].photos[1], STORY_PHASES[0].photos[5],
  STORY_PHASES[1].photos[1], STORY_PHASES[1].photos[4],
  STORY_PHASES[2].photos[7], STORY_PHASES[2].photos[13],
  STORY_PHASES[3].photos[3], STORY_PHASES[3].photos[8],
];

function Photo({ photo, onSelect }) {
  return (
    <figure className="story-photo">
      <button className="story-photo-button" type="button" onClick={() => onSelect(STORY_PHOTOS.indexOf(photo))} aria-label={`View ${photo.caption}`}>
        <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
        <span className="story-photo-overlay"><span>{photo.caption}</span><ArrowUpRight size={17} /></span>
      </button>
    </figure>
  );
}

export function AboutPage() {
  const [selected, setSelected] = useState(-1);
  const [showAll, setShowAll] = useState(false);
  const reducedMotion = useReducedMotion();
  const photos = STORY_PHOTOS;
  const photoViewerOpen = selected >= 0;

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
    <div className="story-evolution-page">
      <section className="story-hero section-shell" aria-labelledby="story-title">
        <div className="story-hero-copy">
          <p className="story-kicker">Boutique La Différence · Zindiro</p>
          <h1 id="story-title">We started with a few wooden shelves.</h1>
          <p>As our shop grew, we made room for more of the things our neighbors need. Today we restock groceries and household essentials every day.</p>
          <p>Send us your list on WhatsApp. We’ll check stock, confirm prices and arrange pickup in Zindiro or local delivery. You’ll know the rider fee and timing before you pay.</p>
          <div className="story-actions">
            <Link className="story-primary" to="/products">Shop the catalog <ArrowRight size={17} aria-hidden="true" /></Link>
            <a className="story-scroll-link" href="#shop-evolution">Browse the photos <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="story-comparison">
          {HERO_PHOTOS.map(({ label, photo, alt }) => (
            <figure key={label}>
              <img src={photo.src} alt={alt} fetchPriority="high" />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="story-archive section-shell" id="shop-evolution" aria-labelledby="gallery-title">
        <div className="story-archive-heading">
          <h2 id="gallery-title">Inside the Shop: Then &amp; Now</h2>
          <button type="button" aria-expanded={showAll} aria-controls="story-gallery" onClick={() => setShowAll(!showAll)}>
            <Expand size={16} aria-hidden="true" />{showAll ? 'Show highlights' : `View all ${photos.length} photos`}
          </button>
        </div>
        <div className="story-gallery" id="story-gallery">
          {(showAll ? photos : FEATURED_PHOTOS).map((photo) => (
            <Photo key={photo.src} photo={photo} onSelect={setSelected} />
          ))}
        </div>
      </section>

      <section className="story-ending section-shell" aria-labelledby="story-visit">
        <div>
          <h2 id="story-visit">Visit us in Zindiro</h2>
          <p>Opposite Fortebet Zindiro, next to the bus stop for Kimironko.</p>
          <p>Open 8:00 AM to midnight.</p>
        </div>
        <a className="story-primary" href={getWhatsAppUrl('Hi Boutique La Différence, I’d like to place an order. Can you confirm availability and prices for these items?')} target="_blank" rel="noreferrer">
          <MessageCircle size={18} aria-hidden="true" /> Order on WhatsApp
        </a>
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
