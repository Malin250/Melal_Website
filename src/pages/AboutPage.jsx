import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, HeartHandshake, MapPin, ShoppingBag, Store } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { PageProductSpotlight } from '../components/effects/PageProductSpotlight.jsx';
import { STORE } from '../config/store.js';
import { useEditorialScroll } from '../utils/useEditorialScroll.js';

export function AboutPage() {
  const rootRef = useRef(null);
  const reducedMotion = useReducedMotion();
  useEditorialScroll(rootRef);

  return (
    <div ref={rootRef} className="page-editorial story-page about-page">
      <section className="page-hero page-hero--about" aria-labelledby="about-heading">
        <div className="page-wrap page-hero-grid">
          <div className="page-hero-copy" data-scroll-reveal>
            <p className="page-kicker"><span /> ROOTED IN ZINDIRO / MADE FOR EVERYDAY</p>
            <h1 id="about-heading">A local shop.<br /><em>A little different.</em></h1>
            <p className="page-hero-description">We keep daily essentials close, prices clear, and every online basket connected to a real person in the store.</p>
            <div className="page-hero-actions">
              <Link to="/products" className="page-button">Explore the shelves <ArrowUpRight size={18} /></Link>
              <a href="#our-place" className="page-text-link">Come meet us <ArrowRight size={15} /></a>
            </div>
            <div className="page-hero-foot"><span><MapPin size={14} /> {STORE.locationLabel.toUpperCase()}</span><span>A NEIGHBORHOOD SHOP WITH A FRESH PERSPECTIVE.</span></div>
          </div>
          <PageProductSpotlight eyebrow="A LITTLE JOY FOR THE EVERYDAY" />
        </div>
        <div className="page-wrap page-hero-bottom"><span>GOOD TASTE. GREAT COMPANY. LA DIFFÉRENCE.</span><span>HERE FOR THE EVERYDAY <ArrowRight size={14} /></span></div>
      </section>

      <div className="page-wrap page-content">
        <section className="page-story-intro" data-scroll-reveal>
          <div><p className="page-section-kicker">01 / WHY WE ARE HERE</p><h2>The everyday shop,<br /><span>with a little more care.</span></h2></div>
          <div className="page-story-copy">
            <p>Boutique La Différence grew with the families, students, and local businesses who made us part of their routine. The promise stays simple: dependable essentials and familiar service.</p>
            <p>Online, that means a catalog you can scan quickly. In person, it means a local team ready to help when you need a shelf checked.</p>
          </div>
        </section>

        <section className="page-values" aria-label="What makes our shop different">
          {[
            { icon: Store, number: '01', title: 'Right here', copy: 'A neighborhood store in Zindiro, open every day.' },
            { icon: ShoppingBag, number: '02', title: 'Useful shelves', copy: 'Groceries, drinks, pantry goods, baby care, and home essentials.' },
            { icon: HeartHandshake, number: '03', title: 'Real help', copy: 'A person confirms your basket, availability, and delivery details.' }
          ].map(({ icon: Icon, number, title, copy }, index) => (
            <motion.article key={title} initial={reducedMotion ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ delay: index * .07 }} className={`page-value-card page-value-card--${index + 1}`}>
              <div className="page-value-top"><span>/{number}</span><Icon size={20} /></div>
              <h3>{title}</h3>
              <p>{copy}</p>
              <span className="page-value-mark" aria-hidden="true">✳</span>
            </motion.article>
          ))}
        </section>

        <section className="page-place" id="our-place" data-scroll-reveal>
          <div className="page-place-map">
            <iframe title="Boutique La Différence location in Zindiro, Kigali" src={STORE.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="page-map-link"><MapPin size={15} /> Find us in Zindiro <ArrowUpRight size={16} /></a>
          </div>
          <div className="page-place-copy">
            <p className="page-section-kicker">02 / OUR LITTLE CORNER OF KIGALI</p>
            <h2>Online feels new.<br /><em>The welcome is familiar.</em></h2>
            <p>Find us at {STORE.addressLine}, {STORE.landmark.toLowerCase()}. Come for the essentials. Stay for a friendly hello.</p>
            <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="page-inline-link">Get directions <ArrowUpRight size={17} /></a>
          </div>
        </section>

        <div className="page-end-cta" data-scroll-reveal>
          <p>GOOD THINGS, CLOSE BY.</p>
          <h2>Your next everyday favorite is waiting.</h2>
          <Link to="/products">Meet the shelves <ArrowRight size={17} /></Link>
        </div>
      </div>
    </div>
  );
}
