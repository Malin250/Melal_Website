import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bike, Check, ChevronDown, Copy, MapPin, MessageCircle, Phone, Store } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { getWhatsAppUrl, STORE } from '../config/store.js';
import { useEditorialScroll } from '../utils/useEditorialScroll.js';

export function ContactPage() {
  const rootRef = useRef(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const reducedMotion = useReducedMotion();
  const [copyStatus, setCopyStatus] = useState('');
  const { hash, key } = useLocation();

  useEffect(() => {
    if (hash !== '#pickup-delivery') return;
    const frame = requestAnimationFrame(() => document.getElementById('pickup-delivery')?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);
  useEditorialScroll(rootRef);

  useEffect(() => {
    if (!copyStatus) return;
    const timer = setTimeout(() => setCopyStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(STORE.phoneInternational);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Select the number to copy it.');
    }
  };

  const handleWhatsApp = (event) => {
    event.preventDefault();
    const text = `Hello, my name is ${name.trim()}. ${message.trim()}`;
    window.open(getWhatsAppUrl(text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div ref={rootRef} className="visit-page">
      <section className="page-wrap visit-hero" aria-labelledby="visit-heading">
          <div>
            <h1 id="visit-heading">Find us in Zindiro.</h1>
            <p className="visit-intro">Opposite Fortebet Zindiro, next to the Kimironko-bound bus stop · <strong>Open daily 8:00 AM – 12:00 AM</strong></p>
            <div className="visit-actions">
              <a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" className="visit-button"><MessageCircle size={18} aria-hidden="true" /> WhatsApp us</a>
              <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="visit-button visit-directions"><MapPin size={18} aria-hidden="true" /> Open in Google Maps</a>
            </div>
            <div className="visit-phone">
              <a href={`tel:${STORE.phoneInternational}`}><Phone size={16} aria-hidden="true" />{STORE.phoneDisplay}</a>
              <button type="button" onClick={copyPhone} aria-label="Copy phone number">
                {copyStatus === 'Copied' ? <Check size={17} /> : <Copy size={17} />}
              </button>
            </div>
            <span className="visit-copy-status" role="status">{copyStatus}</span>
          </div>
          <div className="visit-hero-photo">
            <img src="/images/shop/shop-overview-camera.webp" alt="Inside Boutique La Différence in Zindiro" />
          </div>
      </section>

      <div className="page-wrap">
        <section id="pickup-delivery" aria-labelledby="pickup-heading">
          <h2 id="pickup-heading">Pickup &amp; Delivery</h2>
          <div className="visit-options">
            <article>
              <h3><Store size={22} aria-hidden="true" /> Zindiro Pickup</h3>
              <p>Choose pickup at checkout. We’ll confirm stock, prices and when your order will be ready on WhatsApp.</p>
              <Link to="/products">Browse products <ArrowRight size={16} aria-hidden="true" /></Link>
            </article>
            <article>
              <h3><Bike size={22} aria-hidden="true" /> Local Delivery</h3>
              <p>Send us your location on WhatsApp. We’ll confirm coverage, the rider fee and delivery time before you pay.</p>
              <a href={getWhatsAppUrl('Hi, can you confirm delivery availability, the rider fee and timing for my location? My area is ')} target="_blank" rel="noreferrer">
                Check delivery on WhatsApp <MessageCircle size={16} aria-hidden="true" />
              </a>
            </article>
          </div>
        </section>

        <div className="visit-map" id="visit-details">
          <iframe title="Boutique La Différence in Zindiro" src={STORE.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>

        <details className="visit-question" data-scroll-reveal>
          <summary>
            <strong>Message the shop</strong>
            <ChevronDown className="visit-question-chevron" size={20} />
          </summary>
          <motion.form initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="visit-question-form" onSubmit={handleWhatsApp}>
            <label className="floating-field"><input id="name" name="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder=" " /><span>Your name</span></label>
            <label className="floating-field"><textarea id="message" name="message" rows="5" required value={message} onChange={(event) => setMessage(event.target.value)} placeholder=" " /><span>Your message</span></label>
            <button type="submit" className="visit-button">Open in WhatsApp <MessageCircle size={16} /></button>
          </motion.form>
        </details>

      </div>
    </div>
  );
}
