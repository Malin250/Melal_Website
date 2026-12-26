import React from 'react';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getWhatsAppUrl, STORE, STORE_HOURS } from '../../config/store.js';
import './footer.css';

export function Footer() {
  return <footer className="shop-footer" itemScope itemType="https://schema.org/LocalBusiness">
    <div className="shop-footer-contact-bar">
      <div className="shop-footer-wrap">
        <div><span>Contact us</span><a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" aria-label="Contact La Différence on WhatsApp"><MessageCircle size={20} aria-hidden="true" /></a><a href={`tel:${STORE.phoneInternational}`} aria-label={`Call ${STORE.phoneDisplay}`}><Phone size={18} aria-hidden="true" /></a></div>
        <a href={STORE.directionsUrl} target="_blank" rel="noreferrer"><MapPin size={18} aria-hidden="true" />{STORE.locationLabel}<span className="shop-footer-directions">Get directions</span></a>
      </div>
    </div>
    <div className="shop-footer-wrap">
      <div className="shop-footer-help"><p>Questions about a product or an order?</p><a href={getWhatsAppUrl()} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" />Chat on WhatsApp</a></div>
      <div className="shop-footer-columns">
        <section aria-labelledby="footer-service"><h2 id="footer-service">Customer service</h2><p className="shop-footer-muted">Opening hours</p><p>Monday – Thursday: 8 AM – 10 PM<br />Friday – Sunday: 8 AM – 10:30 PM</p><details><summary>View daily hours</summary><dl>{STORE_HOURS.map(({ day, label }) => <div key={day}><dt>{day}</dt><dd>{label}</dd></div>)}</dl></details><a href={`tel:${STORE.phoneInternational}`} itemProp="telephone">Phone: {STORE.phoneDisplay}</a><a href={getWhatsAppUrl()} target="_blank" rel="noreferrer">WhatsApp: {STORE.phoneDisplay}</a></section>
        <nav aria-labelledby="footer-about"><h2 id="footer-about">About La Différence</h2><Link to="/about">Our story</Link><Link to="/contact">Visit the shop</Link><Link to="/contact">Contact us</Link><Link to="/products">Shop products</Link></nav>
        <nav aria-labelledby="footer-terms"><h2 id="footer-terms">Terms & policies</h2><Link to="/terms">Terms & conditions</Link><Link to="/privacy">Privacy policy</Link><Link to="/contact#pickup-delivery">Pickup & delivery</Link></nav>
        <nav aria-labelledby="footer-help"><h2 id="footer-help">Get help</h2><Link to="/orders">Order history</Link><Link to="/account">Your account</Link><a href={getWhatsAppUrl('Hello, I need help with an order.')} target="_blank" rel="noreferrer">Help with an order</a><a href={STORE.directionsUrl} target="_blank" rel="noreferrer">Find us in Zindiro</a></nav>
      </div>
    </div>
    <div className="shop-footer-bottom"><Link to="/" className="shop-footer-wordmark" itemProp="name">La Différence<span>.</span></Link><p>© {new Date().getFullYear()} {STORE.name}</p></div>
  </footer>;
}
