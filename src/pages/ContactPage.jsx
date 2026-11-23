import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Clock, Mail, MapPin, MessageCircle, ShoppingBag } from 'lucide-react';

const DIRECTIONS_URL = 'https://www.google.com/maps/place/34CQ%2BG77,+KG+11+Ave,+Kigali/@-1.9286798,30.1381128,17z';
const WHATSAPP_URL = 'https://wa.me/250794018454';
const QUICK_QUESTION_URL = `${WHATSAPP_URL}?text=${encodeURIComponent('Hello! I have a question about a product.')}`;
const MAP_EMBED_URL = 'https://www.google.com/maps?q=-1.9286798,30.1381128&z=17&output=embed';

const DAILY_HOURS = [
  { day: 'Monday', hours: '8:00 AM – 10:00 PM' },
  { day: 'Tuesday', hours: '8:00 AM – 10:00 PM' },
  { day: 'Wednesday', hours: '8:00 AM – 10:00 PM' },
  { day: 'Thursday', hours: '8:00 AM – 10:00 PM' },
  { day: 'Friday', hours: '8:00 AM – 10:30 PM' },
  { day: 'Saturday', hours: '8:00 AM – 10:30 PM' },
  { day: 'Sunday', hours: '8:00 AM – 10:30 PM' }
];

function getDailyHours(dayIndex) {
  const index = dayIndex === 0 ? 6 : dayIndex - 1;
  return DAILY_HOURS[index].hours;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  function handleWhatsApp(event) {
    event.preventDefault();
    const text = encodeURIComponent(`Hello, my name is ${name.trim()}. ${message.trim()}`);
    window.open(`${WHATSAPP_URL}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

  const todayIndex = new Date().getDay();
  const tomorrowIndex = (todayIndex + 1) % 7;
  const todayName = DAILY_HOURS[todayIndex === 0 ? 6 : todayIndex - 1].day;

  const quickActions = [
    {
      icon: ShoppingBag,
      eyebrow: 'Ready to shop?',
      title: 'Browse the shelves',
      description: 'Explore snacks, beverages, pantry staples, baby care, and personal-care essentials.',
      href: '/products',
      label: 'Shop products',
      internal: true,
      layout: 'sm:col-span-7 lg:col-span-5 lg:mt-4'
    },
    {
      icon: MessageCircle,
      eyebrow: 'Need a quick answer?',
      title: 'Ask us on WhatsApp',
      description: 'Send a ready-to-go message about a product.',
      href: QUICK_QUESTION_URL,
      label: 'Start a chat',
      layout: 'sm:col-span-5 lg:col-span-3 lg:-mt-3'
    },
    {
      icon: MapPin,
      eyebrow: 'Prefer to visit?',
      title: 'Find us in Zindiro',
      description: 'Open directions to Boutique La Différence.',
      href: DIRECTIONS_URL,
      label: 'Get directions',
      layout: 'sm:col-span-12 lg:col-span-4 lg:mt-1'
    }
  ];

  return (
    <div className="space-y-8 pb-12 sm:space-y-10">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#0B4536] px-6 py-9 text-white shadow-[0_26px_70px_-52px_rgba(20,50,34,0.8)] sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(17rem,0.72fr)] lg:items-center">
          <div className="max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#F28C28]">Here to help · Zindiro, Kigali</p>
            <h1 className="mt-4 font-display text-4xl leading-[1.02] tracking-[-0.04em] sm:text-6xl">
              How can we <span className="text-[#F28C28]">make your day easier?</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-50/80 sm:text-base sm:leading-7">
              Shop online, ask us a quick question, or come by the store. Choose the easiest way for you.
            </p>
          </div>
          <aside className="relative rounded-[1.4rem] border border-white/20 bg-white/[0.08] p-5 shadow-xl backdrop-blur-sm sm:p-6 lg:mt-10 lg:rotate-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#F28C28]">A real local team</p>
            <p className="mt-2 font-display text-2xl leading-tight text-white">Around the corner in Zindiro.</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
              <span className="text-xs text-emerald-50/80">{getDailyHours(todayIndex)} · daily hours</span>
              <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#F28C28] px-3 py-2 text-[10px] font-extrabold text-[#15392f] transition hover:-translate-y-0.5 hover:bg-[#ff9d3e]">
                Find the shop <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      <section className="-mt-5 grid gap-3 px-2 sm:grid-cols-12 sm:px-4" aria-label="Choose how to get in touch">
        {quickActions.map((action) => {
          const Icon = action.icon;
          const content = (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9F3EF] text-[#0F5C45]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="mt-4 block text-[9px] font-bold uppercase tracking-[0.15em] text-[#0F5C45] dark:text-emerald-300">{action.eyebrow}</span>
              <span className="mt-1 block font-display text-xl text-[#26392c] dark:text-white">{action.title}</span>
              <span className="mt-2 block min-h-10 text-xs leading-5 text-[#6c766c] dark:text-slate-400">{action.description}</span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C45] dark:text-emerald-300">
                {action.label}
                {action.internal ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
              </span>
            </>
          );
          const className = `group rounded-[1.5rem] border border-[#e8e7df] bg-[#fffefa] p-5 shadow-[0_16px_40px_-32px_rgba(25,45,35,0.4)] transition duration-300 hover:-translate-y-1 hover:border-[#cbd9c7] hover:shadow-[0_22px_44px_-30px_rgba(25,45,35,0.4)] dark:border-slate-800 dark:bg-slate-900 ${action.layout}`;

          return action.internal ? (
            <Link key={action.title} to={action.href} className={className}>{content}</Link>
          ) : (
            <a key={action.title} href={action.href} target="_blank" rel="noreferrer" className={className}>{content}</a>
          );
        })}
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div id="store-hours" className="rounded-[1.5rem] border border-[#e8e7df] bg-[#fffefa] p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#26392c] dark:text-white">
              <Clock className="h-4 w-4 text-[#0F5C45]" /> Store hours
            </h2>
            <span className="rounded-full bg-[#E9F3EF] px-3 py-1 text-[10px] font-bold text-[#0F5C45]">Open 7 days</span>
          </div>
          <div className="mt-4 space-y-1">
            {DAILY_HOURS.map(({ day, hours }) => {
              const isToday = day === todayName;
              return (
                <div key={day} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${isToday ? 'bg-[#E9F3EF] font-bold text-[#0F5C45]' : 'text-[#59645b] odd:bg-[#f7f7f2] dark:text-slate-300 dark:odd:bg-slate-800/40'}`}>
                  <span>{day}{isToday ? ' · Today' : ''}</span>
                  <span className="tabular-nums">{hours}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 border-t border-[#eceee8] pt-3 text-xs text-[#667166] dark:text-slate-400">
            <p><span className="font-semibold text-[#334638] dark:text-slate-200">Today:</span> {getDailyHours(todayIndex)}</p>
            <p className="mt-1"><span className="font-semibold text-[#334638] dark:text-slate-200">Tomorrow:</span> {getDailyHours(tomorrowIndex)}</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.5rem] border border-[#e8e7df] bg-[#fffefa] dark:border-slate-800 dark:bg-slate-900 lg:-mt-2">
          <div className="p-5 sm:p-6">
            <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#0F5C45]">Come see us</p>
            <h2 className="mt-1 font-display text-2xl text-[#26392c] dark:text-white">Find us in Zindiro.</h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#59645b] dark:text-slate-300">
              <span className="inline-flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-[#0F5C45]" /> KG 27 Ave, Zindiro, Kigali</span>
              <a href="tel:+250794018454" className="font-semibold hover:text-[#0F5C45]">+250 794 018 454</a>
              <a href="mailto:boutiqueladifference250@gmail.com" className="inline-flex items-center gap-1.5 font-semibold hover:text-[#0F5C45]"><Mail className="h-3.5 w-3.5" /> Email us</a>
            </div>
          </div>
          <div className="relative h-48 bg-[#f1efe6] sm:h-56">
            <iframe
              title="Boutique La Différence location in Zindiro, Kigali"
              src={MAP_EMBED_URL}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-xl bg-[#0B4536] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#0F5C45]">
              Directions <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Kigali Neighborhood Delivery Guide */}
      <section className="rounded-[1.5rem] border border-[#0F5C45]/20 bg-gradient-to-br from-[#E9F3EF]/60 to-[#fff8f0] p-5 dark:border-white/10 dark:from-emerald-950/30 dark:to-slate-900 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5C45] dark:text-emerald-300">Fast Doorstep Dispatch</p>
            <h2 className="mt-0.5 font-display text-2xl text-[#26392c] dark:text-white">Kigali Neighborhood Courier Guide</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800 px-3 py-1 text-xs font-bold text-[#0F5C45] dark:text-emerald-300 border border-[#0F5C45]/15 dark:border-white/10">
            🛵 Dedicated Moto Couriers
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { zone: 'Zindiro & Bumbogo', time: '15–20 mins', fare: 'Free (orders > 10k RWF)', highlight: true },
            { zone: 'Kimironko & Kibagabaga', time: '20–30 mins', fare: 'Est. ~1,000 RWF' },
            { zone: 'Nyarutarama & Remera', time: '30–40 mins', fare: 'Est. ~1,500 RWF' },
            { zone: 'Kacyiru, Kiyovu & City Center', time: '40–55 mins', fare: 'Est. ~2,000 RWF' }
          ].map((item) => (
            <div key={item.zone} className={`rounded-xl p-3.5 border transition ${item.highlight ? 'bg-[#0F5C45] text-white border-[#0F5C45]' : 'bg-white dark:bg-slate-800/80 text-[#26392c] dark:text-white border-[#0F5C45]/10 dark:border-white/10'}`}>
              <p className={`text-xs font-bold ${item.highlight ? 'text-emerald-100' : 'text-[#0F5C45] dark:text-emerald-300'}`}>{item.zone}</p>
              <p className="mt-1 font-display text-lg leading-tight">{item.time}</p>
              <p className={`mt-1 text-[11px] font-medium ${item.highlight ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>{item.fare}</p>
            </div>
          ))}
        </div>
      </section>

      <details className="group rounded-[1.5rem] border border-[#e8e7df] bg-[#fffefa] p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <summary className="cursor-pointer list-none text-sm font-bold text-[#26392c] marker:hidden dark:text-white">
          Have a different question? <span className="font-normal text-[#6c766c] dark:text-slate-400">Write us a custom WhatsApp message.</span>
          <ChevronDown className="float-right h-4 w-4 text-[#0F5C45] transition group-open:rotate-180" />
        </summary>
        <form className="mt-5 grid gap-4 border-t border-[#eceee8] dark:border-white/10 pt-5 sm:grid-cols-2" onSubmit={handleWhatsApp}>
          <div className="sm:col-span-2">
            <span className="block text-[11px] font-bold text-[#0F5C45] dark:text-emerald-300 uppercase tracking-wider mb-2">
              Quick Question Topics:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Do you currently have fresh milk & bread in stock?',
                'Can I get an order delivered to Kimironko this afternoon?',
                'I would like to inquire about bulk prices for an upcoming event.',
                'Do you have Rwandan specialty coffee (Dormans / Gorilla)?'
              ].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setMessage(topic)}
                  className="rounded-full border border-[#0F5C45]/20 bg-[#F4F8F6] dark:bg-slate-800 dark:border-white/10 px-3 py-1 text-xs text-[#0F5C45] dark:text-emerald-200 hover:bg-[#E9F3EF] transition"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
          <label className="text-xs font-medium text-[#59645b] dark:text-slate-300">
            Your name
            <input id="name" name="name" type="text" required value={name} onChange={(event) => setName(event.target.value)} className="input-base mt-1" placeholder="Your full name" />
          </label>
          <label className="text-xs font-medium text-[#59645b] dark:text-slate-300 sm:row-span-2">
            Your message
            <textarea id="message" name="message" rows="4" required value={message} onChange={(event) => setMessage(event.target.value)} className="input-base mt-1" placeholder="How can we help you?" />
          </label>
          <button type="submit" className="btn-primary mt-1 inline-flex w-fit items-center justify-center gap-2 self-start">
            <MessageCircle className="h-4 w-4" /> Open in WhatsApp
          </button>
        </form>
      </details>
    </div>
  );
}
