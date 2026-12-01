import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, HeartHandshake, MapPin, ShoppingBag, Store } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { STORE } from '../config/store.js';

export function AboutPage() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-16 pb-12 sm:space-y-24">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[color:var(--ink)] text-[color:var(--paper)] shadow-[var(--shadow)]">
        <div className="grid lg:grid-cols-[1.05fr_.95fr]">
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col justify-center px-7 py-12 sm:px-11 lg:px-14 lg:py-16">
            <p className="eyebrow text-[color:var(--sky)]">Rooted in Zindiro</p>
            <h1 className="mt-5 max-w-xl text-5xl font-black leading-[.95] tracking-[-.055em] sm:text-6xl">A local shop, made easier to reach.</h1>
            <p className="mt-6 max-w-lg text-sm leading-7 text-[color:var(--paper-muted)]">We keep daily essentials close, prices clear, and every online basket connected to a real person in the store.</p>
            <Link to="/products" className="morph-control mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-[color:var(--sky)] px-5 py-3 text-xs font-black text-[color:var(--ink)]">Open the catalog <ArrowRight className="h-4 w-4" /></Link>
          </motion.div>
          <div className="relative min-h-[350px] p-4 lg:min-h-[500px] lg:pl-0">
            <div className="h-full overflow-hidden rounded-[1.6rem] border border-[color:var(--paper)]/15 bg-[color:var(--paper)]">
              <iframe title="Boutique La Différence location in Zindiro, Kigali" src={STORE.mapEmbedUrl} className="h-full min-h-[350px] w-full lg:min-h-[500px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
            <a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="morph-control absolute bottom-8 left-8 right-8 flex items-center justify-between rounded-2xl bg-[color:var(--ink)]/90 px-4 py-3 text-[color:var(--paper)] backdrop-blur lg:left-4">
              <span className="flex items-center gap-3"><MapPin className="pin-drop-bounce h-5 w-5 text-[color:var(--sky)]" /><span><span className="block text-[9px] font-black uppercase tracking-[.14em] text-[color:var(--sky)]">Come by</span><span className="text-xs font-bold">Zindiro, Kigali</span></span></span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[.7fr_1.3fr]">
        <div>
          <p className="eyebrow text-[color:var(--brand)]">Why we are here</p>
          <h2 className="section-heading mt-4">The everyday shop, with a little more care.</h2>
        </div>
        <div className="space-y-5 text-sm leading-7 text-[color:var(--text-soft)]">
          <p>Boutique La Différence grew with the families, students, and local businesses who made us part of their routine. The promise stays simple: dependable essentials and familiar service.</p>
          <p>Online, that means a catalog you can scan quickly. In person, it means a local team ready to help when you need a shelf checked.</p>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          { icon: Store, title: 'Right here', copy: 'A neighborhood store in Zindiro, open every day.' },
          { icon: ShoppingBag, title: 'Useful shelves', copy: 'Groceries, drinks, pantry goods, baby care, and home essentials.' },
          { icon: HeartHandshake, title: 'Real help', copy: 'A person confirms the basket, availability, and delivery details.' }
        ].map(({ icon: Icon, title, copy }, index) => (
          <motion.article key={title} initial={reducedMotion ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }} className="rounded-[1.5rem] border border-[color:var(--line)] bg-[color:var(--surface)] p-6 shadow-[var(--shadow)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color:var(--sky)] text-[color:var(--ink)]"><Icon className="h-5 w-5" /></span>
            <h3 className="mt-6 text-xl font-black text-[color:var(--text)]">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-[color:var(--text-soft)]">{copy}</p>
          </motion.article>
        ))}
      </section>
    </div>
  );
}
