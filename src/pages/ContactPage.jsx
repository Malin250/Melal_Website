import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Clock, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { getWhatsAppUrl, STORE, STORE_HOURS } from '../config/store.js';

function todayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const reducedMotion = useReducedMotion();
  const currentDay = todayIndex();

  const handleWhatsApp = (event) => {
    event.preventDefault();
    const text = `Hello, my name is ${name.trim()}. ${message.trim()}`;
    window.open(getWhatsAppUrl(text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-12 pb-12 sm:space-y-16">
      <section className="relative overflow-hidden rounded-[2rem] bg-[color:var(--ink)] px-7 py-12 text-[color:var(--paper)] shadow-[var(--shadow)] sm:px-11 lg:px-14 lg:py-16">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[42px] border-[color:var(--sky)] opacity-20" />
        <p className="eyebrow text-[color:var(--sky)]">Visit or ask</p>
        <h1 className="mt-5 max-w-3xl text-5xl font-black leading-[.95] tracking-[-.055em] sm:text-6xl">One shop. Two easy ways to reach us.</h1>
        <p className="mt-5 max-w-xl text-sm leading-7 text-[color:var(--paper-muted)]">Come to Zindiro, or write one clear message. Everything else can wait until you need it.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={getWhatsAppUrl()} target="_blank" rel="noreferrer" className="morph-control inline-flex items-center gap-2 rounded-full bg-[color:var(--sky)] px-5 py-3 text-xs font-black text-[color:var(--ink)]"><MessageCircle className="h-4 w-4" />WhatsApp us</a>
          <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="morph-control inline-flex items-center gap-2 rounded-full border border-[color:var(--paper)]/20 px-5 py-3 text-xs font-black"><MapPin className="pin-drop-bounce h-4 w-4" />Directions</a>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <div className="overflow-hidden rounded-[1.7rem] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[var(--shadow)]">
          <div className="relative h-72 sm:h-96">
            <iframe title="Boutique La Différence in Zindiro" src={STORE.mapEmbedUrl} className="h-full w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="morph-control absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-[color:var(--ink)] px-4 py-3 text-xs font-black text-[color:var(--paper)]">Open map <ArrowUpRight className="h-4 w-4" /></a>
          </div>
          <div className="p-6">
            <p className="eyebrow text-[color:var(--brand)]">Zindiro, Kigali</p>
            <h2 className="mt-2 text-2xl font-black text-[color:var(--text)]">{STORE.landmark}</h2>
            <p className="mt-2 text-sm text-[color:var(--text-soft)]">{STORE.addressLine} · {STORE.phoneDisplay}</p>
          </div>
        </div>

        <div className="rounded-[1.7rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <div><p className="eyebrow text-[color:var(--brand)]">Opening hours</p><h2 className="mt-2 text-2xl font-black text-[color:var(--text)]">Open every day</h2></div>
            <Clock className="h-6 w-6 text-[color:var(--brand)]" />
          </div>
          <div className="mt-6 space-y-1">
            {STORE_HOURS.map(({ day, label: hours }, index) => (
              <div key={day} className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs ${index === currentDay ? 'bg-[color:var(--sky)] font-black text-[color:var(--ink)]' : 'text-[color:var(--text-soft)]'}`}>
                <span>{day}{index === currentDay ? ' · Today' : ''}</span><span className="tabular-nums">{hours}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <details className="group rounded-[1.7rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
        <summary className="cursor-pointer list-none text-sm font-black text-[color:var(--text)]">
          Write a specific question
          <span className="ml-2 font-normal text-[color:var(--text-soft)]">Open only if you need it.</span>
          <ChevronDown className="float-right h-5 w-5 transition group-open:rotate-180" />
        </summary>
        <motion.form initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 grid gap-4 border-t border-[color:var(--line)] pt-6 sm:grid-cols-2" onSubmit={handleWhatsApp}>
          <label className="floating-field"><input id="name" name="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder=" " /><span>Your name</span></label>
          <label className="floating-field sm:row-span-2"><textarea id="message" name="message" rows="5" required value={message} onChange={(event) => setMessage(event.target.value)} placeholder=" " /><span>Your message</span></label>
          <button type="submit" className="btn-primary w-fit"><MessageCircle className="h-4 w-4" />Open in WhatsApp</button>
        </motion.form>
      </details>

      <div className="flex items-center justify-between gap-4 rounded-[1.5rem] bg-[color:var(--sky)] p-6 text-[color:var(--ink)]">
        <p className="text-sm font-black sm:text-lg">Prefer to choose products first?</p>
        <Link to="/products" className="morph-control inline-flex items-center gap-2 rounded-full bg-[color:var(--ink)] px-4 py-2.5 text-xs font-black text-[color:var(--paper)]">Catalog <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </div>
  );
}
