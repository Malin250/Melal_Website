import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Asterisk, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getStoreStatus, getWhatsAppUrl, STORE, STORE_HOURS } from '../../config/store.js';

export function Footer() {
  const [status, setStatus] = useState(getStoreStatus);

  useEffect(() => {
    const interval = window.setInterval(() => setStatus(getStoreStatus()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <footer className="fc-footer" itemScope itemType="https://schema.org/LocalBusiness">
      <div className="fc-shell">
        <div className="fc-footer-intro">
          <div><p className="fc-kicker"><span className="fc-tiny-star" aria-hidden="true">✳</span> Good things. Just around the corner.</p><h2>Your everyday.<br /><span>A little different.</span></h2></div>
          <Link to="/products" className="fc-footer-cta"><span>Meet your<br />next basket</span><ArrowUpRight size={32} strokeWidth={1.4} aria-hidden="true" /></Link>
        </div>
        <div className="fc-footer-details">
          <div className="fc-footer-about"><span className="fc-footer-label">The neighborhood shop</span><p itemProp="description">From the things you need to the little things you love. Explore the shelves, make a list, and say hello to our team in {STORE.locationLabel}.</p><a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" className="fc-footer-contact"><MessageCircle size={16} aria-hidden="true" />Let&apos;s talk on WhatsApp<ArrowUpRight size={16} aria-hidden="true" /></a></div>
          <nav className="fc-footer-links" aria-label="Footer navigation"><span className="fc-footer-label">Take a look</span><Link to="/products">The catalog<ArrowUpRight size={14} aria-hidden="true" /></Link><Link to="/orders">Your orders<ArrowUpRight size={14} aria-hidden="true" /></Link><Link to="/about">Our story<ArrowUpRight size={14} aria-hidden="true" /></Link><Link to="/contact">Come say hello<ArrowUpRight size={14} aria-hidden="true" /></Link><Link to="/privacy">Privacy policy<ArrowUpRight size={14} aria-hidden="true" /></Link><Link to="/terms">Terms and conditions<ArrowUpRight size={14} aria-hidden="true" /></Link></nav>
          <div className="fc-footer-visit"><span className="fc-footer-label">Find us here</span><a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="fc-footer-address" itemProp="address"><MapPin size={17} aria-hidden="true" /><span>{STORE.addressLine}<small>{STORE.landmark}</small></span><ArrowUpRight size={16} aria-hidden="true" /></a><a href={`tel:${STORE.phoneInternational}`} className="fc-footer-phone" itemProp="telephone">{STORE.phoneDisplay}</a><div className="fc-footer-hours"><p><span className={status.open ? 'fc-status-dot fc-is-open' : 'fc-status-dot'} aria-hidden="true" />{status.open ? 'Open now' : 'Closed now'}<span>Today · {status.schedule.label}</span></p><details><summary>See the week</summary><dl>{STORE_HOURS.map(({ day, label }) => <div key={day}><dt>{day}</dt><dd>{label}</dd></div>)}</dl></details></div></div>
        </div>
        <div className="fc-footer-wordmark" aria-label={STORE.name} itemProp="name"><span>La Différence</span><Asterisk strokeWidth={1.2} aria-hidden="true" /></div>
        <div className="fc-footer-bottom"><p>© {new Date().getFullYear()} {STORE.name}</p><p>Rooted in {STORE.locationLabel}<span aria-hidden="true"> ↗</span></p><Link to="/">Back to the good stuff <ArrowUpRight size={13} aria-hidden="true" /></Link></div>
      </div>
    </footer>
  );
}
