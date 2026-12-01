import React from 'react';
import { ArrowUpRight, Clock, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getStoreStatus, getWhatsAppUrl, STORE } from '../../config/store.js';

export function Footer() {
  const { open, schedule } = getStoreStatus();

  return (
    <footer className="storefront-footer mt-24 px-4 py-5 sm:px-6 lg:px-8">
      <div className="section-shell grid gap-3 overflow-hidden rounded-[2rem] border border-[color:var(--paper)]/10 p-3 md:grid-cols-[1.2fr_.8fr]" itemScope itemType="https://schema.org/LocalBusiness">
        <section className="relative overflow-hidden rounded-[1.5rem] bg-[color:var(--paper)] p-7 text-[color:var(--ink)] sm:p-9">
          <p className="eyebrow">Boutique La Différence</p>
          <h2 className="mt-4 max-w-xl text-4xl font-black leading-[.96] tracking-[-.05em] sm:text-5xl" itemProp="name">A simpler way into the neighborhood shop.</h2>
          <p className="mt-5 max-w-lg text-sm leading-6 opacity-70" itemProp="description">Browse the catalog, build one basket, then talk to a real person in Zindiro.</p>
          <div className="mt-8 flex flex-wrap gap-2">
            <Link to="/products" className="morph-control rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-black text-[color:var(--paper)]">Open catalog</Link>
            <a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" className="morph-control inline-flex items-center gap-2 rounded-full border border-[color:var(--ink)]/15 px-4 py-2.5 text-xs font-black"><MessageCircle className="h-4 w-4" />WhatsApp</a>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
          <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="group flex min-h-40 items-center justify-between rounded-[1.5rem] bg-[color:var(--sky)] p-6 text-[color:var(--ink)]">
            <span>
              <MapPin className="pin-drop-bounce h-7 w-7" />
              <span className="mt-3 block text-[10px] font-black uppercase tracking-[.16em]">Zindiro, Kigali</span>
              <span className="mt-1 block text-xl font-black">Find the shop</span>
            </span>
            <ArrowUpRight className="h-5 w-5 transition group-hover:-translate-y-1 group-hover:translate-x-1" />
          </a>
          <div className="flex min-h-32 items-center justify-between rounded-[1.5rem] border border-[color:var(--paper)]/12 p-6">
            <span>
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.16em] text-[color:var(--sky)]"><Clock className="h-4 w-4" />Today</span>
              <span className="mt-2 block text-xl font-black text-[color:var(--paper)]">{open ? 'Open now' : 'Closed now'}</span>
              <span className="mt-1 block text-xs">{schedule.label}</span>
            </span>
            <span className={`h-3 w-3 rounded-full ${open ? 'bg-[color:var(--sky)]' : 'border border-[color:var(--paper)]/40'}`} />
          </div>
        </section>

        <div className="flex flex-col gap-2 px-2 py-3 text-[10px] uppercase tracking-[.14em] sm:flex-row sm:items-center sm:justify-between md:col-span-2">
          <p>© {new Date().getFullYear()} Boutique La Différence</p>
          <nav className="flex gap-4" aria-label="Footer navigation"><Link to="/orders">Orders</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link></nav>
        </div>
      </div>
    </footer>
  );
}
