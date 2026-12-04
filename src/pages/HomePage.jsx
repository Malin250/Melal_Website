import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Check, MapPin, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { gsap, ScrollTrigger, isLowPower, refreshMotion } from '../utils/motion.js';
import { useTextMotion } from '../utils/useTextMotion.js';
import { useProductMotion } from '../utils/useProductMotion.js';
import { useCart } from '../context/CartContext.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { playHaptic } from '../utils/audioHaptics.js';
import { STORE } from '../config/store.js';
import '../styles/homepage.css';

const AISLES = [
  { name: 'Snack happy.', detail: 'A little crunch. A lot of joy.', category: 'Biscuits, Snacks & Confectionery', id: 'BSC-076', color: 'amber', number: '01' },
  { name: 'Sip something.', detail: 'Find your next refreshment.', category: 'Drinks & Beverages', id: 'DRK-015', color: 'green', number: '02' },
  { name: 'Spread the good.', detail: 'Small staples. Big possibilities.', category: 'Spreads, Sauces & Pantry', id: 'SPR-016', color: 'card', number: '03' },
  { name: 'Make a moment.', detail: 'Your tea and coffee ritual.', category: 'Tea, Coffee & Hot Beverages', id: 'TEA-003', color: 'neutral', number: '04' }
];
const PICKS = ['BSC-076', 'DRK-064', 'SPR-016', 'BSC-065'];
const price = value => Number(value) > 0 ? `RWF ${Number(value).toLocaleString()}` : 'Ask for price';
const productUrl = product => `/products?search=${encodeURIComponent(product.name)}`;

function PixelStar({ className = '' }) {
  return <span className={`fh-pixel-star ${className}`} aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</span>;
}

function ProductCard({ product, index, onAdd, added }) {
  return (
    <article className="fh-product" data-product-card={product.id}>
      <Link className="fh-product-image" to={productUrl(product)} data-cursor="Discover" aria-label={`View ${product.name}`}>
        <span className="fh-product-index">THE EVERYDAY EDIT / 0{index + 1}</span>
        <PixelProductImage product={product} />
        <span className="fh-image-arrow"><ArrowUpRight size={20} /></span>
      </Link>
      <div className="fh-product-info">
        <p>{(product.category || 'Everyday finds').split(',')[0]}</p>
        <h3><Link to={productUrl(product)}>{product.name}</Link></h3>
        <div><span data-count={Number(product.price) > 0 ? product.price : undefined} data-count-prefix="RWF ">{price(product.price)}</span><button type="button" onClick={() => onAdd(product)} className={added ? 'is-added' : ''} aria-label={added ? `${product.name} added to basket` : `Add ${product.name} to basket`}>{added ? <Check size={19} /> : <Plus size={19} />}</button></div>
      </div>
    </article>
  );
}

export function HomePage({ onOpenCart }) {
  const rootRef = useRef(null);
  const addTimer = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [addedId, setAddedId] = useState(null);
  const { addItem, totalItems } = useCart();

  useEffect(() => {
    let active = true;
    loadProductCatalog().then(({ products: catalog }) => {
      if (active) setProducts(catalog);
    }).catch(() => {
      if (active) setCatalogError('Our shelves are taking a moment to load. Please try the catalog again shortly.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.clearTimeout(addTimer.current); };
  }, []);

  const productById = useMemo(() => new Map(products.map(product => [product.id, product])), [products]);
  const featured = useMemo(() => {
    const chosen = PICKS.map(id => productById.get(id)).filter(Boolean);
    return chosen.length ? chosen : products.filter(product => product.imageStatus === 'matched').slice(0, 4);
  }, [productById, products]);
  const heroSnack = productById.get('BSC-076') || featured[0];
  const heroDrink = productById.get('DRK-015') || featured[1];
  const categoryCount = new Set(products.map(product => product.category)).size;

  useTextMotion(rootRef, loading);
  useProductMotion(rootRef, loading);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const media = gsap.matchMedia();
    media.add({
      standard: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 1024px) and (min-height: 760px)'
    }, ({ conditions }) => {
        if (!conditions.standard) return undefined;
        gsap.from(root.querySelectorAll('[data-hero-detail]'), {
          y: isLowPower() ? 0 : 18, opacity: 0, duration: 0.8,
          stagger: 0.08, ease: 'power3.out', immediateRender: false,
          clearProps: 'transform,opacity'
        });
        if (isLowPower()) return undefined;
        const hero = root.querySelector('.fh-hero');
        const canPin = conditions.desktop && hero.getBoundingClientRect().height + 96 <= window.innerHeight;
        const scene = gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: 'top top+=96',
            end: canPin ? '+=420' : 'bottom top',
            pin: canPin,
            pinSpacing: true,
            scrub: 0.8,
            invalidateOnRefresh: true
          }
        });
        scene.to(root.querySelector('.fh-hero-copy'), { yPercent: -8, ease: 'none' }, 0)
          .to(root.querySelector('[data-hero-stage]'), { yPercent: -12, ease: 'none' }, 0)
          .to(root.querySelector('[data-orbit]'), { rotate: 24, ease: 'none' }, 0)
          .to(root.querySelector('.fh-hero-motion-background'), { yPercent: 14, ease: 'none' }, 0);

        gsap.to(root.querySelector('[data-scroll-type]'), {
          xPercent: -14,
          ease: 'none',
          scrollTrigger: { trigger: root.querySelector('.fh-statement'), start: 'top bottom', end: 'bottom top', scrub: 0.8 }
        });
        const strip = root.querySelector('[data-velocity-marquee]');
        const marquee = gsap.to(strip, { xPercent: -50, duration: 42, repeat: -1, ease: 'none' });
        const velocity = ScrollTrigger.create({
          trigger: root, start: 'top bottom', end: 'bottom top',
          onUpdate: (self) => {
            gsap.to(marquee, {
              timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 650, 3),
              duration: 0.6, ease: 'power3.out', overwrite: true
            });
          },
          onScrubComplete: () => gsap.to(marquee, { timeScale: 1, duration: 0.8, overwrite: true })
        });
        // A final update after scrolling stops returns the strip to a calm pace.
        const settle = () => gsap.to(marquee, { timeScale: 1, duration: 0.85, ease: 'power3.out', overwrite: true });
        ScrollTrigger.addEventListener('scrollEnd', settle);
        refreshMotion();
        return () => {
          ScrollTrigger.removeEventListener('scrollEnd', settle);
          velocity.kill();
          gsap.killTweensOf(marquee);
          marquee.kill();
        };
      }, root);
    return () => media.revert();
  }, [loading]);

  const handleAdd = product => {
    playHaptic('pop');
    addItem(product);
    setAddedId(product.id);
    window.clearTimeout(addTimer.current);
    addTimer.current = window.setTimeout(() => setAddedId(null), 1500);
  };

  const scrollToAisles = () => {
    rootRef.current?.querySelector('#discover-aisles')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return (
    <div ref={rootRef} className="future-home">
      <section className="fh-hero" aria-labelledby="home-heading">
        <div className="fh-hero-motion-background" aria-hidden="true" />
        <div className="fh-hero-grid fh-wrap">
          <div className="fh-hero-copy">
            <p className="fh-kicker" data-hero-detail><span className="fh-status-dot" /> YOUR NEIGHBORHOOD. A NEW ENERGY.</p>
            <h1 id="home-heading">Everyday.<br />But <em>better.</em></h1>
            <p className="fh-hero-description" data-hero-detail>Your favorite snacks. Your next good find.<br />A whole world of everyday, right here in Zindiro.</p>
            <div className="fh-hero-actions" data-hero-detail>
              <Link to="/products" className="fh-button fh-button--primary">Explore the shelves <ArrowUpRight size={20} /></Link>
              <button type="button" className="fh-text-button" onClick={scrollToAisles}>Find your thing <ArrowDown size={16} /></button>
            </div>
            <div className="fh-hero-footnote" data-hero-detail><span><MapPin size={14} /> ZINDIRO, KIGALI</span><span>A LOCAL SHOP. A FRESH PERSPECTIVE.</span></div>
          </div>
          <div className="fh-hero-stage" data-hero-stage>
            <div className="fh-orbit" data-orbit aria-hidden="true"><span /><i /></div>
            <span className="fh-stage-caption" aria-hidden="true">GOOD THINGS IN YOUR ORBIT</span>
            <PixelStar className="fh-hero-star" />
            {heroSnack ? <Link to={productUrl(heroSnack)} className="fh-orbit-product fh-orbit-product--snack" data-cursor="Take a look"><span className="fh-orbit-label">A LITTLE CRUNCH</span><PixelProductImage product={heroSnack} eager /><span className="fh-orbit-bottom"><span>{heroSnack.name}</span><ArrowUpRight size={18} /></span></Link> : <div className="fh-orbit-product fh-orbit-product--snack fh-skeleton" />}
            {heroDrink ? <Link to={productUrl(heroDrink)} className="fh-orbit-product fh-orbit-product--drink" data-cursor="Take a sip"><span className="fh-orbit-label">A LITTLE REFRESH</span><PixelProductImage product={heroDrink} eager /><span className="fh-orbit-bottom"><span>{heroDrink.name}</span><ArrowUpRight size={17} /></span></Link> : <div className="fh-orbit-product fh-orbit-product--drink fh-skeleton" />}
            <span className="fh-round-sticker"><Sparkles size={22} /><span>LOCAL ROOTS.<br />FRESH FINDS.</span></span>
            <span className="fh-stage-coordinate" aria-hidden="true">01°55′ S &nbsp; 30°08′ E</span>
          </div>
        </div>
        <div className="fh-hero-bottom fh-wrap"><span>GOOD TASTE. GREAT COMPANY. LA DIFFÉRENCE.</span><button type="button" onClick={scrollToAisles}>SCROLL TO DISCOVER <ArrowDownRight size={18} /></button></div>
      </section>

      <div className="fh-ticker" aria-label="Snacks, sips, pantry staples and everyday finds"><div data-velocity-marquee aria-hidden="true">{[0, 1].map(copy => <span key={copy}>SNACKS WITH PERSONALITY <PixelStar /> SIPS WITH A TWIST <PixelStar /> EVERYDAY, ELEVATED <PixelStar /> YOUR LOCAL FAVORITES <PixelStar /></span>)}</div></div>

      <section className="fh-aisles fh-wrap" id="discover-aisles" aria-labelledby="aisle-heading">
        <div className="fh-section-top" data-reveal><p className="fh-kicker">01 / FOLLOW YOUR CRAVING</p><span className="fh-small-label">A LITTLE OF WHAT YOU LOVE.</span></div>
        <div className="fh-section-heading" data-reveal><h2 id="aisle-heading">Whatever your mood.<br /><span>We have an aisle for it.</span></h2><Link to="/products" className="fh-round-link" aria-label="Explore all aisles"><ArrowUpRight size={26} /></Link></div>
        {catalogError && <p role="status" className="fh-error">{catalogError} <Link to="/products">Open the catalog <ArrowRight size={16} /></Link></p>}
        <div className="fh-aisle-grid">
          {AISLES.map(aisle => {
            const product = productById.get(aisle.id);
            return <Link key={aisle.id} to={`/products?category=${encodeURIComponent(aisle.category)}`} className={`fh-aisle fh-aisle--${aisle.color}`} data-reveal data-cursor="Explore"><div className="fh-aisle-top"><span>/{aisle.number}</span><ArrowUpRight size={23} /></div><h3>{aisle.name}</h3><p>{aisle.detail}</p><div className="fh-aisle-image">{product ? <PixelProductImage product={product} /> : <PixelStar />}</div><span className="fh-aisle-bottom">EXPLORE THE AISLE <ArrowRight size={16} /></span></Link>;
          })}
        </div>
      </section>

      <section className="fh-edit fh-wrap" aria-labelledby="edit-heading">
        <div className="fh-section-top" data-reveal><p className="fh-kicker">02 / THE EVERYDAY EDIT</p><span className="fh-small-label">REAL PRODUCTS. LITTLE PLEASURES.</span></div>
        <div className="fh-section-heading" data-reveal><h2 id="edit-heading">Good things.<br /><span>Great basket energy.</span></h2><Link to="/products" className="fh-inline-link">Browse the full catalog <ArrowUpRight size={19} /></Link></div>
        <div className="fh-products-grid">
          {loading ? Array.from({ length: 4 }, (_, index) => <div key={index} className="fh-product-skeleton fh-skeleton" aria-label="Loading product" />) : featured.map((product, index) => <ProductCard key={product.id} product={product} index={index} onAdd={handleAdd} added={addedId === product.id} />)}
        </div>
        {!loading && !catalogError && !featured.length && <p role="status" className="fh-error">The shelves are being updated. Visit the catalog to check again.</p>}
        <div className="fh-edit-bottom" data-reveal><p><span className="fh-mini-pixels" aria-hidden="true">▦</span> Little additions. A better everyday.</p>{totalItems > 0 ? <button type="button" onClick={onOpenCart} className="fh-inline-link"><ShoppingBag size={16} /> Your basket · {totalItems} <ArrowRight size={18} /></button> : <Link to="/products" className="fh-inline-link">Find your next favorite <ArrowRight size={18} /></Link>}</div>
        <span role="status" className="sr-only">{addedId ? 'Product added to your basket.' : ''}</span>
      </section>

      <section className="fh-statement" aria-labelledby="statement-heading">
        <div className="fh-statement-type" data-scroll-type aria-hidden="true">A LITTLE DIFFERENT. A LOT TO LOVE. <span>✳</span> A LITTLE DIFFERENT.</div>
        <div className="fh-statement-inner fh-wrap"><p className="fh-kicker" data-reveal>MORE THAN A FULL BASKET.</p><h2 id="statement-heading" data-reveal>Same neighborhood.<br /><em>Whole new feeling.</em></h2><p data-reveal>There’s something good about a shop that’s part of your day. We’re bringing that feeling online, with a little more color and a lot more possibility.</p><Link to="/about" className="fh-button fh-button--primary" data-reveal>Meet La Différence <ArrowUpRight size={19} /></Link><PixelStar className="fh-statement-star" /></div>
      </section>

      <section className="fh-how fh-wrap" aria-labelledby="how-heading">
        <div className="fh-how-intro" data-reveal><p className="fh-kicker">03 / FROM SCROLL TO SHELF</p><h2 id="how-heading">Your next good<br />find starts here.</h2><p>Keep the discovery digital.<br />Keep the connection human.</p><Link to="/products" className="fh-button fh-button--green">Let’s fill that basket <ArrowUpRight size={18} /></Link></div>
        <div className="fh-steps">{[{ n: '01', title: 'Find your kind of good.', text: 'Explore the catalog, pick an aisle, or search for something you already love.', icon: <Sparkles size={24} /> }, { n: '02', title: 'Make it your basket.', text: 'Add your finds and adjust the quantities. Your basket stays with you in this browser.', icon: <ShoppingBag size={24} /> }, { n: '03', title: 'Say hello on WhatsApp.', text: 'Send your basket to our local team to confirm availability and arrange your order.', icon: <ArrowUpRight size={24} /> }].map(step => <article key={step.n} className="fh-step" data-reveal><span className="fh-step-number">{step.n}</span><div><h3>{step.title}</h3><p>{step.text}</p></div><span className="fh-step-icon">{step.icon}</span></article>)}</div>
      </section>

      <section className="fh-local fh-wrap" aria-labelledby="local-heading" data-reveal><div className="fh-local-art" aria-hidden="true"><div className="fh-local-grid" /><MapPin size={76} strokeWidth={1.5} /><span>ZINDIRO<br />KIGALI, RW</span><i /><i /><i /></div><div className="fh-local-copy"><p className="fh-kicker">ROOTED RIGHT HERE.</p><h2 id="local-heading">Online feels new.<br />The welcome is familiar.</h2><p>Find us in {STORE.locationLabel}, {STORE.landmark.replace(/^Near /, 'near ')}. Come for the essentials. Stay for a friendly hello.</p><a href={STORE.directionsUrl} target="_blank" rel="noreferrer" className="fh-inline-link">Find your way here <ArrowUpRight size={19} /></a></div><span className="fh-local-counter">{products.length > 0 ? <><b data-count={products.length}>{products.length}</b> FINDS. <span data-count={categoryCount}>{categoryCount}</span> AISLES.<br />ONE NEIGHBORHOOD SHOP.</> : <>ONE NEIGHBORHOOD.<br />PLENTY TO DISCOVER.</>}</span></section>
    </div>
  );
}
