import React from 'react';
import { ArrowUpRight, Clock, Facebook, Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

const DIRECTIONS_URL = 'https://www.google.com/maps/place/34CQ%2BG77,+KG+11+Ave,+Kigali/@-1.9286798,30.1381128,17z';
const WHATSAPP_URL = 'https://wa.me/250794018454';

function getHoursForDay(dayIndex) {
  return dayIndex >= 1 && dayIndex <= 4
    ? '8:00 AM – 10:00 PM'
    : '8:00 AM – 10:30 PM';
}

function isOpenNow() {
  const now = new Date();
  const day = now.getDay();
  const asMinutes = now.getHours() * 60 + now.getMinutes();
  const closeMinutes = day >= 1 && day <= 4 ? 22 * 60 : 22 * 60 + 30;
  return asMinutes >= 8 * 60 && asMinutes < closeMinutes;
}

export function Footer() {
  const open = isOpenNow();
  const today = new Date().getDay();
  const tomorrow = (today + 1) % 7;

  return (
    <footer className="storefront-footer mt-20 border-t-[5px] border-[#F28C28] py-10">
      <div className="section-shell grid gap-9 md:grid-cols-[1.25fr_0.8fr_1fr]">
        <div itemScope itemType="https://schema.org/LocalBusiness">
          <div className="flex items-center gap-3">
            <img src="/logo-mark.svg" alt="" className="h-11 w-11 flex-shrink-0 rounded-xl bg-white p-1" />
            <div>
              <h2 className="font-display text-xl leading-tight text-white" itemProp="name">Boutique La Différence</h2>
              <p className="handwritten-note text-xl leading-none text-[#F28C28]">a little chaos, a lot of care</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/75" itemProp="description">
            A neighborhood shop in Zindiro, Kigali. Busy shelves, familiar favourites, and a real local team ready to help.
          </p>
          <meta itemProp="latitude" content="-1.9286798" />
          <meta itemProp="longitude" content="30.1381128" />
          <div className="mt-4 h-32 overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-lg">
            <iframe
              title="Boutique La Différence - Zindiro, Kigali"
              src="https://www.google.com/maps?q=-1.9286798,30.1381128&z=17&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            href={DIRECTIONS_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#F28C28] transition hover:text-white"
          >
            <MapPin className="h-3.5 w-3.5" />
            Get directions
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <div>
          <h3 className="font-display text-lg text-white">Wander the shelves</h3>
          <p className="mt-1 text-xs text-white/60">Find a little of what you need.</p>
          <nav className="mt-4 grid gap-2.5 text-sm" aria-label="Footer navigation">
            <Link to="/products" className="w-fit text-white/80 transition hover:text-[#F28C28]">All products</Link>
            <Link to="/about" className="w-fit text-white/80 transition hover:text-[#F28C28]">Our story</Link>
            <Link to="/contact" className="w-fit text-white/80 transition hover:text-[#F28C28]">Visit or contact us</Link>
            <Link to="/products?category=Drinks%20%26%20Beverages" className="w-fit text-white/80 transition hover:text-[#F28C28]">Drinks & beverages</Link>
            <Link to="/products?category=Cereals%20%26%20Staples" className="w-fit text-white/80 transition hover:text-[#F28C28]">Cereals & staples</Link>
          </nav>
          <div className="mt-5 flex items-center gap-3">
            <a href="#" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-[#F28C28] hover:text-[#F28C28]" aria-label="Visit our Instagram">
              <Instagram className="h-4 w-4" />
            </a>
            <a href="#" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-[#F28C28] hover:text-[#F28C28]" aria-label="Visit our Facebook">
              <Facebook className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg text-white">Come by, or say hello</h3>
          <div className="mt-4 space-y-3 text-sm text-white/80">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#F28C28]" />
              <span itemScope itemType="https://schema.org/PostalAddress">
                <span itemProp="streetAddress">Zindiro</span>, <span itemProp="addressLocality">Kigali</span>, <span itemProp="addressCountry">Rwanda</span>
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#F28C28]" />
              <a href="tel:+250794018454" className="transition hover:text-[#F28C28]" itemProp="telephone">+250 794 018 454</a>
            </p>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">
              <span className={`inline-block h-2 w-2 rounded-full ${open ? 'bg-[#F28C28]' : 'bg-white/45'}`} />
              {open ? 'We are open now' : 'Currently closed'}
            </p>
          </div>
          <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs text-white/65">
            <p className="flex items-center gap-2 text-white/85">
              <Clock className="h-3.5 w-3.5 text-[#F28C28]" />
              Today: {getHoursForDay(today)}
            </p>
            <p className="pl-5">Tomorrow: {getHoursForDay(tomorrow)}</p>
          </div>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F28C28] px-4 py-2.5 text-xs font-extrabold text-[#15392f] transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp the shop
          </a>
        </div>
      </div>

      <div className="section-shell mt-9 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-5 text-xs text-white/55 sm:flex-row">
        <p>© {new Date().getFullYear()} Boutique La Différence. All rights reserved.</p>
        <p className="handwritten-note text-lg text-[#F28C28]">see you around the corner</p>
      </div>
    </footer>
  );
}
