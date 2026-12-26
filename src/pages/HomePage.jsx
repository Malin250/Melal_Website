import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, MapPin, MessageCircle, Pause, Play, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { PriceEnquiry } from '../components/products/PriceEnquiry.jsx';
import { hasProductPrice } from '../utils/productPrice.js';
import '../styles/homepage.css';

const slides = [
  { title: ['Groceries &', 'home essentials', 'in Zindiro.'], label: 'Groceries and home essentials in Zindiro', to: '/products', button: 'Shop groceries', image: '/images/home-hero.webp' },
  { title: ['Fill your', 'pantry.', 'Simply.'], label: 'Pantry essentials', to: '/products?category=Spreads%2C%20Sauces%20%26%20Pantry', button: 'Shop Groceries', image: '/images/home-hero.webp' },
  { title: ['Your shop.', 'Your street.', 'Your story.'], label: 'Our neighbourhood shop', to: '/about', button: 'Our Story', image: '/images/story/shop-growing-shelves.webp' }
];
const price = value => hasProductPrice(value) ? `RWF ${Number(value).toLocaleString()}` : 'Ask for price';

export function HomePage({ onOpenCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [added, setAdded] = useState(null);
  const timer = useRef(null);
  const reducedMotion = useReducedMotion();
  const { addItem, totalItems } = useCart();
  useEffect(() => {
    let active = true;
    loadProductCatalog().then(({ products: items }) => { if (active) setProducts(items); }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; clearTimeout(timer.current); };
  }, []);
  useEffect(() => {
    if (paused || hovered || focused || reducedMotion) return undefined;
    const interval = setInterval(() => { if (!document.hidden) setSlide(current => (current + 1) % slides.length); }, 7000);
    return () => clearInterval(interval);
  }, [paused, hovered, focused, reducedMotion, slide]);
  const categories = useMemo(() => [...new Set(products.map(p => p.category).filter(Boolean))], [products]);
  const featured = useMemo(() => {
    const photos = products.filter(p => p.imageUrl?.includes('/product-photos/'));
    const byCategory = [...new Set(photos.map(p => p.category))].map(category => photos.find(p => p.category === category));
    return [...byCategory, ...photos.filter(p => !byCategory.includes(p)), ...products.filter(p => !photos.includes(p))].slice(0, 8);
  }, [products]);
  const current = slides[slide];
  const changeSlide = index => { setSlide((index + slides.length) % slides.length); setPaused(true); };
  const add = product => {
    addItem(product); setAdded(product.id); clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(null), 1800);
  };
  return <div className="shop-home">
    <section className={`shop-hero shop-hero--${slide}`} aria-roledescription="carousel" aria-label="Shop highlights" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <img className="shop-hero-image" src={current.image} width="1672" height="941" alt="" fetchPriority="high" />
      <div className="shop-hero-shade" />
      <div className="shop-hero-copy" aria-live={paused || reducedMotion ? 'polite' : 'off'}>
        <h1>{current.title.map(line => <span key={line}>{line}</span>)}</h1>
        <Link className="shop-hero-button" to="/products">Shop groceries</Link>
        <p className="shop-hero-order-note">Prices confirmed on WhatsApp.<br />Pickup in Zindiro, near the SP station.</p>
      </div>
      <button type="button" className="shop-slide-arrow shop-slide-arrow--prev" aria-label="Previous slide" onClick={() => changeSlide(slide - 1)}><ChevronLeft aria-hidden="true" /></button>
      <button type="button" className="shop-slide-arrow shop-slide-arrow--next" aria-label="Next slide" onClick={() => changeSlide(slide + 1)}><ChevronRight aria-hidden="true" /></button>
      <div className="shop-slide-controls">
        {slides.map((item, index) => <button type="button" key={item.label} className={slide === index ? 'is-active' : ''} aria-label={`Show slide ${index + 1}: ${item.label}`} aria-pressed={slide === index} onClick={() => changeSlide(index)}><span /></button>)}
        {!reducedMotion && <button type="button" className="shop-slide-pause" aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>}
      </div>
    </section>
    <section className="shop-benefits" aria-label="Shopping with La Différence">
      <Link to="/contact"><MapPin aria-hidden="true" /><span>Pickup in Zindiro, Kigali</span></Link>
      <Link to="/products"><MessageCircle aria-hidden="true" /><span>Build your WhatsApp order</span></Link>
      <Link to="/contact"><ShoppingBag aria-hidden="true" /><span>Local delivery by arrangement</span></Link>
    </section>
    <section className="shop-home-section" aria-labelledby="home-products-title">
      <div className="shop-section-heading"><h2 id="home-products-title">Everyday favourites</h2><Link to="/products">Shop all <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      <div className="shop-category-pills" aria-label="Browse categories">{categories.map(category => <Link key={category} to={`/products?category=${encodeURIComponent(category)}`}>{category}</Link>)}</div>
      {failed && <p role="status">The catalog could not load. <Link to="/products">Open the catalog to try again.</Link></p>}
      <div className="fh-products-grid">
        {loading ? <p role="status">Loading products…</p> : featured.map(product => <article key={product.id} className="fh-product" data-product-card={product.id}>
          <Link className="fh-product-image" to={`/products/${encodeURIComponent(product.id)}`} aria-label={`View ${product.name}`}><PixelProductImage product={product} /></Link>
          <div className="fh-product-info"><p>{product.category}</p><h3><Link to={`/products/${encodeURIComponent(product.id)}`}>{product.name}</Link></h3><div className="fh-product-buy"><strong>{price(product.price)}</strong>{hasProductPrice(product.price) ? <button type="button" onClick={() => add(product)} aria-label={`Add ${product.name} to basket`}>{added === product.id ? <Check size={20} /> : <Plus size={20} />}</button> : <PriceEnquiry product={product} />}</div></div>
        </article>)}
      </div>
      {!loading && !failed && !featured.length && <p>No products are available right now. <Link to="/contact">Contact the shop.</Link></p>}
      <div className="shop-home-order"><p>Availability and final prices are confirmed with our team on WhatsApp.</p>{totalItems > 0 && <button type="button" onClick={onOpenCart}>View basket ({totalItems}) <ArrowUpRight size={17} /></button>}</div>
      <span className="sr-only" role="status">{added ? 'Product added to your basket.' : ''}</span>
    </section>
    <section className="shop-story-banner"><img src="/images/story/shop-early-shelves.webp" width="960" height="720" alt="Shelves in La Différence's neighbourhood shop" loading="lazy" /><div><p>ROOTED IN ZINDIRO</p><h2>A little shop.<br />An everyday difference.</h2><Link to="/about">Discover our story <ArrowUpRight size={20} aria-hidden="true" /></Link></div></section>
  </div>;
}
