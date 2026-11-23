import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, HeartHandshake, MapPin, MessageCircle, ShoppingBag, Sparkles, Store } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

const DIRECTIONS_URL = 'https://www.google.com/maps/place/34CQ%2BG77,+KG+11+Ave,+Kigali/@-1.9286798,30.1381128,17z';
const MAP_EMBED_URL = 'https://www.google.com/maps?q=-1.9286798,30.1381128&z=17&output=embed';
const WHATSAPP_URL = 'https://wa.me/250794018454';

export function AboutPage() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-12 pb-12">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#0B4536] text-white shadow-[0_26px_70px_-52px_rgba(20,50,34,0.8)]">
        <div className="pointer-events-none absolute -left-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -left-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative grid lg:grid-cols-[1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-12"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#F28C28]">Rooted in Zindiro · Kigali</p>
            <h1 className="mt-5 max-w-xl font-display text-4xl leading-[1.02] tracking-[-0.04em] sm:text-6xl">
              A neighborhood shop, <span className="text-[#F28C28]">thoughtfully done.</span>
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-6 text-emerald-50/80 sm:text-base sm:leading-7">
              We bring the familiarity of a local shop together with an organised, welcoming place to find groceries, pantry staples, baby care, and personal-care essentials.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-[#F28C28] px-5 py-3 text-sm font-extrabold text-[#15392f] transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]">
                Explore the shop <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">
                <MapPin className="h-4 w-4 text-[#F28C28]" /> Get directions <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>

          <div className="relative min-h-[330px] p-4 pt-0 sm:min-h-[390px] sm:p-6 sm:pt-0 lg:min-h-[500px] lg:pl-0 lg:pt-6">
            <div className="absolute inset-4 top-0 overflow-hidden rounded-[1.5rem] border border-white/15 bg-[#f1efe6] shadow-[0_24px_70px_-32px_rgba(0,0,0,0.65)] sm:inset-6 sm:top-0 lg:inset-y-6 lg:left-0 lg:right-6">
              <iframe
                title="Boutique La Différence location in Zindiro, Kigali"
                src={MAP_EMBED_URL}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0B4536]/95 px-4 py-3 text-white shadow-lg backdrop-blur sm:inset-x-4 sm:bottom-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F28C28]">
                    <Store className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-100/70">Come by</span>
                    <span className="block truncate text-xs font-semibold sm:text-sm">Zindiro, Kigali, Rwanda</span>
                  </span>
                </div>
                <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" aria-label="Open directions to Boutique La Différence" className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#F28C28] text-[#203c2c] transition hover:scale-105">
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div className="lg:pt-10">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0F5C45]">A little about us</p>
          <h2 className="mt-3 max-w-md font-display text-3xl leading-tight tracking-[-0.03em] text-[#24392c] dark:text-white sm:text-4xl">
            The everyday shop, with a little more care.
          </h2>
        </div>
        <div className="space-y-4 text-sm leading-7 text-[#59645b] dark:text-slate-300 lg:-mt-2">
          <p>
            Boutique La Différence began as a neighborhood shop, growing as families, students, and local businesses made us part of their daily routine. We keep the focus simple: fair pricing, dependable essentials, and a genuinely welcoming atmosphere.
          </p>
          <p>
            Today, our shelves span snacks and confectionery, beverages, pantry goods, hot drinks, baby care, cereals, and personal care. Whether you are browsing online or visiting in person, our local team is here to help.
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: MapPin,
            eyebrow: 'Close to home',
            title: 'Proudly in Zindiro',
            text: 'A neighborhood store serving Kigali with convenient access near the SP station and reliable daily hours.'
          },
          {
            icon: ShoppingBag,
            eyebrow: 'Everyday essentials',
            title: 'Curated Shelves',
            text: 'Explore our updated selection across seven departments: fresh breakfast, pantry staples, and baby care.'
          },
          {
            icon: HeartHandshake,
            eyebrow: 'Personal service',
            title: 'Real Local Team',
            text: 'Build your basket online and our storekeepers will confirm every detail with you directly on WhatsApp.'
          },
          {
            icon: Sparkles,
            eyebrow: 'Seamless & Fair',
            title: 'Transparent MoMo',
            text: 'Clear pricing in Rwandan Francs with fast MTN Mobile Money, Airtel Money, and Cash on Delivery.'
          }
        ].map((item, index) => (
          <article key={item.title} className={`rounded-[1.5rem] border border-[#e8e7df] bg-[#fffefa] p-5 dark:border-slate-800 dark:bg-slate-900 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${index % 2 === 1 ? 'sm:translate-y-2' : ''}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9F3EF] text-[#0F5C45] dark:bg-emerald-950 dark:text-emerald-300">
              <item.icon className="h-4 w-4" />
            </span>
            <p className="mt-5 text-[9px] font-bold uppercase tracking-[0.15em] text-[#0F5C45] dark:text-emerald-300">{item.eyebrow}</p>
            <h3 className="mt-1 font-display text-xl text-[#26392c] dark:text-white">{item.title}</h3>
            <p className="mt-2 text-xs leading-5 text-[#6c766c] dark:text-slate-400">{item.text}</p>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-5 rounded-[1.75rem] bg-[#f0f1e8] px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8 dark:bg-slate-900 lg:mx-6 lg:-mt-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F5C45]">Your neighborhood pantry</p>
          <h2 className="mt-1 font-display text-2xl tracking-tight text-[#24392c] dark:text-white sm:text-3xl">Come in, or start your basket online.</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-[#0F5C45] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#0F5C45]">
            Browse products <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[#d7ddcf] bg-white/75 px-4 py-3 text-xs font-bold text-[#0F5C45] transition hover:bg-white">
            <MessageCircle className="h-4 w-4 text-[#25D366]" /> WhatsApp us
          </a>
        </div>
      </section>
    </div>
  );
}
