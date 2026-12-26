import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, MapPin, MessageCircle, Package, Plus, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { SearchSuggestions } from '../components/products/SearchSuggestions.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { normalizeSearchText } from '../utils/productSearch.js';
import { compareProductPrices, formatProductPrice, hasProductPrice } from '../utils/productPrice.js';
import '../styles/catalog.css';

const PAGE_SIZE = 24;
const optionsFor = (products, field) => [...new Set(products.map(product => product[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b));

function FilterGroup({ title, children, initiallyOpen = false }) {
  return <details className="collection-filter-group" open={initiallyOpen || undefined}>
    <summary>{title}<ChevronDown size={14} aria-hidden="true" /></summary>
    <div className="collection-filter-body">{children}</div>
  </details>;
}

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [urlParams, setSearchParams] = useSearchParams();
  const [searchParams, setLocalParams] = useState(urlParams);
  const pendingParams = useRef(searchParams);
  useEffect(() => { pendingParams.current = urlParams; setLocalParams(urlParams); }, [urlParams]);
  const changeParams = (change) => {
    const next = change(new URLSearchParams(pendingParams.current));
    pendingParams.current = next;
    setLocalParams(next);
    setSearchParams(next, { replace: true });
  };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsHeading = useRef(null);
  const [brandSearch, setBrandSearch] = useState('');
  const [addedId, setAddedId] = useState(null);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const addTimer = useRef(null);
  const { addItem } = useCart();
  const search = searchParams.get('search') || '';
  const categories = searchParams.getAll('category');
  const companies = searchParams.getAll('brand');
  const minPrice = searchParams.get('min') || '';
  const maxPrice = searchParams.get('max') || '';
  const sortBy = searchParams.get('sort') || 'featured';
  const filterKey = searchParams.toString();

  useEffect(() => {
    let active = true;
    loadProductCatalog().then(({ products: items }) => { if (active) setProducts(items); })
      .catch(() => { if (active) setError('The catalog could not load. Reload the page to try again.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; clearTimeout(addTimer.current); };
  }, []);
  useEffect(() => { setVisibleLimit(PAGE_SIZE); }, [filterKey]);

  const categoryOptions = useMemo(() => optionsFor(products, 'category'), [products]);
  const brandOptions = useMemo(() => optionsFor(products, 'company'), [products]);
  const priceRange = useMemo(() => {
    const values = products.filter(p => hasProductPrice(p.price)).map(p => Number(p.price));
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 0 };
  }, [products]);
  const invalidRange = minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice);
  const visibleProducts = useMemo(() => {
    const terms = normalizeSearchText(search).split(/\s+/).filter(Boolean);
    const selectedCategories = searchParams.getAll('category').map(normalizeSearchText);
    const selectedBrands = searchParams.getAll('brand').map(normalizeSearchText);
    const result = products.filter(product => {
      const searchable = normalizeSearchText(`${product.name} ${product.company} ${product.category} ${product.size} ${(product.aliases || []).join(' ')}`);
      return terms.every(term => searchable.includes(term))
        && (!selectedCategories.length || selectedCategories.includes(normalizeSearchText(product.category)))
        && (!selectedBrands.length || selectedBrands.includes(normalizeSearchText(product.company)))
        && (minPrice === '' || (hasProductPrice(product.price) && Number(product.price) >= Number(minPrice)))
        && (maxPrice === '' || (hasProductPrice(product.price) && Number(product.price) <= Number(maxPrice)));
    });
    if (sortBy.startsWith('price-')) result.sort((a, b) => compareProductPrices(a, b, sortBy === 'price-asc' ? 1 : -1));
    if (sortBy.startsWith('name-')) result.sort((a, b) => a.name.localeCompare(b.name) * (sortBy === 'name-asc' ? 1 : -1));
    return result;
  }, [products, searchParams, search, minPrice, maxPrice, sortBy]);

  const update = (key, value) => changeParams(current => {
    const next = new URLSearchParams(current);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  });
  const clear = (...keys) => changeParams(current => {
    const next = new URLSearchParams(current); keys.forEach(key => next.delete(key)); return next;
  });
  const toggle = (key, value) => changeParams(current => {
    const next = new URLSearchParams(current);
    const values = next.getAll(key);
    const selected = values.some(item => normalizeSearchText(item) === normalizeSearchText(value));
    next.delete(key);
    (selected ? values.filter(item => normalizeSearchText(item) !== normalizeSearchText(value)) : [...values, value]).forEach(item => next.append(key, item));
    return next;
  });
  const clearAll = () => { changeParams(() => new URLSearchParams()); setBrandSearch(''); };
  const add = product => {
    addItem(product); setAddedId(product.id); clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => setAddedId(null), 1500);
  };
  const activeCount = categories.length + companies.length + Number(Boolean(minPrice)) + Number(Boolean(maxPrice)) + Number(Boolean(search));
  const shown = visibleProducts.slice(0, visibleLimit);

  return <div className="catalog-page collection-page">
    <header className="collection-banner"><div className="collection-wrap"><h1>Products</h1><p>Everyday essentials for your home</p></div></header>
    <div className="collection-benefits" aria-label="Shopping benefits">
      <Link to="/contact"><MapPin size={18} aria-hidden="true" />Pickup in Zindiro</Link>
      <Link to="/contact"><MessageCircle size={18} aria-hidden="true" />WhatsApp ordering</Link>
      <Link to="/contact"><ShoppingBag size={18} aria-hidden="true" />Local delivery by arrangement</Link>
    </div>
    <div className="collection-wrap collection-content">
      <nav className="collection-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Products</span></nav>
      <div className="collection-toolbar">
        <button type="button" className="collection-filter-toggle" aria-expanded={filtersOpen} aria-controls="product-filter-panel" onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={17} aria-hidden="true" />Filter{activeCount > 0 && <span>({activeCount})</span>}</button>
        <span className="collection-desktop-filter"><SlidersHorizontal size={17} aria-hidden="true" />Filter</span>
        <div className="collection-sort"><label htmlFor="catalog-sort">Sort by</label><select id="catalog-sort" value={sortBy} onChange={event => update('sort', event.target.value)}><option value="featured">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name-asc">Name: A–Z</option><option value="name-desc">Name: Z–A</option></select></div>
      </div>
      <div className="collection-layout">
        <aside id="product-filter-panel" className={`collection-sidebar${filtersOpen ? ' is-open' : ''}`} aria-label="Product filters">
          <FilterGroup title="Shop by Price" initiallyOpen>
            <div className="collection-price-inputs"><label><span className="sr-only">Minimum RWF</span><input type="number" min="0" inputMode="numeric" placeholder={`Min ${priceRange.min}`} value={minPrice} onChange={event => update('min', event.target.value)} /></label><span aria-hidden="true">–</span><label><span className="sr-only">Maximum RWF</span><input type="number" min="0" inputMode="numeric" placeholder={`Max ${priceRange.max}`} value={maxPrice} onChange={event => update('max', event.target.value)} /></label></div>
            {invalidRange && <p role="alert" className="collection-range-error">Minimum must be no higher than maximum.</p>}
            {(minPrice || maxPrice) && <p className="collection-filter-note">Only products with a listed price are shown.</p>}
            <button type="button" className="collection-clear" onClick={() => clear('min', 'max')}>Clear price</button>
          </FilterGroup>
          <FilterGroup title="Shop by Category" initiallyOpen>
            <div className="collection-options">{categoryOptions.map(category => <label key={category}><input type="checkbox" checked={categories.some(value => normalizeSearchText(value) === normalizeSearchText(category))} onChange={() => toggle('category', category)} /><span>{category}</span></label>)}</div>
            <button type="button" className="collection-clear" onClick={() => clear('category')}>Clear categories</button>
          </FilterGroup>
          <FilterGroup title="Shop by Brand">
            <label className="collection-brand-search"><span className="sr-only">Find a brand</span><input type="search" placeholder="Find a brand…" value={brandSearch} onChange={event => setBrandSearch(event.target.value)} /></label>
            <div className="collection-options">{brandOptions.filter(brand => normalizeSearchText(brand).includes(normalizeSearchText(brandSearch))).map(brand => <label key={brand}><input type="checkbox" checked={companies.includes(brand)} onChange={() => toggle('brand', brand)} /><span>{brand}</span></label>)}</div>
            <button type="button" className="collection-clear" onClick={() => { clear('brand'); setBrandSearch(''); }}>Clear brands</button>
          </FilterGroup>
          <button type="button" className="collection-reset" onClick={clearAll} aria-label="Reset search and filters">Clear All</button>
          <button type="button" className="collection-apply" onClick={() => {
            setFiltersOpen(false);
            requestAnimationFrame(() => resultsHeading.current?.focus());
          }}>Show {visibleProducts.length} products</button>
        </aside>
        <section className="collection-results" aria-label="Products">
          <div className="catalog-tools collection-search"><label><Search size={17} aria-hidden="true" /><span className="sr-only">Search product, brand, or aisle</span><input type="search" name="search" autoComplete="off" placeholder="Search products or brands…" value={search} onChange={event => update('search', event.target.value)} /></label>{search && <button type="button" aria-label="Clear search" onClick={() => clear('search')}><X size={17} /></button>}<SearchSuggestions products={products} query={search} /></div>
          <h2 ref={resultsHeading} tabIndex={-1} className="collection-count" aria-live="polite" aria-atomic="true">{loading ? 'Loading products…' : <>{visibleProducts.length} results for <strong>“{search || (categories.length === 1 ? categories[0] : 'Products')}”</strong></>}</h2>
          {activeCount > 0 && <div className="collection-active-filters">{categories.map(category => <button key={category} onClick={() => toggle('category', category)} aria-label={`Remove category ${category}`}>{category}<X size={12} /></button>)}{companies.map(brand => <button key={brand} onClick={() => toggle('brand', brand)} aria-label={`Remove brand ${brand}`}>{brand}<X size={12} /></button>)}<button type="button" onClick={clearAll}>Reset search and filters</button></div>}
          {loading && <div className="collection-grid" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <div className="collection-skeleton" key={index} />)}</div>}
          {error && <p role="alert">{error} <button type="button" onClick={() => window.location.reload()}>Reload catalog</button></p>}
          {!loading && !error && <div className="collection-grid">{shown.map(product => <article className="collection-card" key={product.id} data-product-card={product.id}>
            <Link className="collection-card-image" to={`/products/${encodeURIComponent(product.id)}`} aria-label={`View ${product.name}`}><PixelProductImage product={product} />{!hasProductPrice(product.price) && <span className="collection-price-badge">Price on request</span>}</Link>
            <div className="collection-card-body"><h2><Link to={`/products/${encodeURIComponent(product.id)}`}>{product.name}</Link></h2><p className="collection-card-size"><Package size={13} aria-hidden="true" />{product.size || product.company || 'Confirm availability'}</p><div className="collection-card-bottom"><strong>{formatProductPrice(product.price)}</strong><button type="button" onClick={() => add(product)} aria-label={`Add ${product.name} to ${hasProductPrice(product.price) ? 'basket' : 'quote basket'}`}>{addedId === product.id ? <Check size={17} /> : hasProductPrice(product.price) ? <Plus size={17} /> : 'Quote'}</button></div></div>
          </article>)}</div>}
          {!loading && !error && !shown.length && <div className="collection-empty"><Search size={28} aria-hidden="true" /><h2>No products match these filters.</h2><p>Try another search or clear your filters.</p><button type="button" onClick={clearAll}>Clear search and filters</button></div>}
          {!loading && shown.length > 0 && <div className="collection-pagination"><p>Showing {shown.length} of {visibleProducts.length} products</p>{shown.length < visibleProducts.length && <button type="button" onClick={() => setVisibleLimit(limit => limit + PAGE_SIZE)}>Show {Math.min(PAGE_SIZE, visibleProducts.length - shown.length)} more</button>}</div>}
          <span className="sr-only" role="status">{addedId ? 'Product added to your basket.' : ''}</span>
        </section>
      </div>
    </div>
  </div>;
}
