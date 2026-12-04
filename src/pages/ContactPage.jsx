import React, { useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Clock, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { PageProductSpotlight } from '../components/effects/PageProductSpotlight.jsx';
import { getWhatsAppUrl, STORE, STORE_HOURS } from '../config/store.js';
import { useEditorialScroll } from '../utils/useEditorialScroll.js';

function todayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

export function ContactPage() {
  const rootRef = useRef(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const reducedMotion = useReducedMotion();
  const currentDay = todayIndex();
  useEditorialScroll(rootRef);

  const handleWhatsApp = (event) => {
    event.preventDefault();
    const text = `Hello, my name is ${name.trim()}. ${message.trim()}`;
    window.open(getWhatsAppUrl(text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div ref={rootRef} className="page-editorial story-page visit-page">
      <section className="page-hero page-hero--visit" aria-labelledby="visit-heading">
        <div className="page-wrap page-hero-grid">
          <div className="page-hero-copy" data-scroll-reveal>
            <p className="page-kicker"><span /> COME BY / SAY HELLO</p>
            <h1 id="visit-heading">One shop.<br /><em>Easy to reach.</em></h1>
            <p className="page-hero-description">Come to Zindiro, or send one clear message. We’ll help with the rest, whenever you need us.</p>
            <div className="page-hero-actions">
              <a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" className="page-button"><MessageCircle size={16} /> WhatsApp us</a>
              <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="page-text-link">Get directions <ArrowUpRight size={16} /></a>
            </div>
            <div className="page-hero-foot"><span><MapPin size={14} /> {STORE.locationLabel.toUpperCase()}</span><span>OPEN EVERY DAY, RIGHT HERE.</span></div>
          </div>
          <PageProductSpotlight eyebrow="A LITTLE SOMETHING TO TAKE HOME" productId="DRK-015" />
        </div>
        <div className="page-wrap page-hero-bottom"><span>WE’RE JUST AROUND THE CORNER.</span><a href="#visit-details">PLAN YOUR VISIT <ArrowRight size={14} /></a></div>
      </section>

      <div className="page-wrap page-content">
        <section className="visit-details" id="visit-details">
          <article className="visit-map-card" data-scroll-reveal>
            <div className="visit-map">
              <iframe title="Boutique La Différence in Zindiro" src={STORE.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="page-map-link">Open map <ArrowUpRight size={16} /></a>
            </div>
            <div className="visit-address">
              <p className="page-section-kicker">01 / FIND THE SHOP</p>
              <h2>{STORE.landmark}</h2>
              <p>{STORE.addressLine}<br /><a href={`tel:${STORE.phoneInternational}`}>{STORE.phoneDisplay}</a></p>
            </div>
          </article>

          <article className="visit-hours-card" data-scroll-reveal>
            <div className="visit-hours-heading">
              <div><p className="page-section-kicker">02 / WHEN WE’RE HERE</p><h2>Open every day.</h2></div>
              <Clock size={23} aria-hidden="true" />
            </div>
            <div className="visit-hours-list">
              {STORE_HOURS.map(({ day, label: hours }, index) => (
                <div key={day} className={index === currentDay ? 'is-today' : ''}>
                  <span>{day}{index === currentDay ? ' · Today' : ''}</span><span>{hours}</span>
                </div>
              ))}
            </div>
            <p className="visit-hours-note">Local time · Kigali, Rwanda</p>
          </article>
        </section>

        <details className="visit-question" data-scroll-reveal>
          <summary>
            <span><span className="page-section-kicker">03 / A QUESTION FOR THE TEAM?</span><strong>Write us a specific message.</strong></span>
            <ChevronDown className="visit-question-chevron" size={20} />
          </summary>
          <motion.form initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="visit-question-form" onSubmit={handleWhatsApp}>
            <label className="floating-field"><input id="name" name="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder=" " /><span>Your name</span></label>
            <label className="floating-field"><textarea id="message" name="message" rows="5" required value={message} onChange={(event) => setMessage(event.target.value)} placeholder=" " /><span>Your message</span></label>
            <button type="submit" className="page-button">Open in WhatsApp <MessageCircle size={16} /></button>
          </motion.form>
        </details>

        <div className="page-end-cta" data-scroll-reveal>
          <p>READY WHEN YOU ARE.</p>
          <h2>Pick a few good things for your basket.</h2>
          <Link to="/products">Explore the catalog <ArrowRight size={17} /></Link>
        </div>
      </div>
    </div>
  );
}
