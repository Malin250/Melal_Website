import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { PixelProductImage } from '../effects/PixelProductImage.jsx';
import { normalizeSearchText } from '../../utils/productSearch.js';
import { formatProductPrice, hasProductPrice } from '../../utils/productPrice.js';

function matchingProducts(products, normalized) {
  const terms = normalized.split(' ');
  return products.filter(product => {
    const text = normalizeSearchText(`${product.name} ${product.company || ''} ${product.category || ''} ${(product.aliases || []).join(' ')}`);
    return terms.every(term => text.includes(term));
  });
}

export function SearchPaletteResults({ products, loading, aisles, query, onSelect }) {
  const { addItem, items } = useCart();
  const normalized = normalizeSearchText(query);
  const matches = normalized ? matchingProducts(products, normalized) : [];

  if (loading) return <p className="fc-search-status" role="status">Loading products…</p>;
  if (!products.length) return <p className="fc-search-status" role="status">Search is unavailable. <Link to="/products" onClick={onSelect}>Browse the catalog</Link></p>;

  if (!matches.length) {
    const categories = [...new Set(products.map(product => product.category).filter(Boolean))];
    return (
      <div className="fc-search-results">
        {normalized && <p role="status">No matches. Try another name or choose an aisle.</p>}
        <h2 className="fc-search-status">Popular aisles</h2>
        <div className="fc-search-aisles">
          {aisles.map(({ label, match }) => {
            const params = new URLSearchParams();
            categories.filter(category => match.test(category)).forEach(category => params.append('category', category));
            return params.toString() && <Link key={label} to={`/products?${params}`} onClick={onSelect}>{label}</Link>;
          })}
        </div>
        <Link className="fc-search-all" to="/products" onClick={onSelect}>Browse all products <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    );
  }

  return (
    <div className="fc-search-results">
      <p className="fc-search-status" role="status">{matches.length} {matches.length === 1 ? 'product' : 'products'} found</p>
      <ul>
        {matches.slice(0, 5).map(product => {
          const quantity = items.find(item => item.id === product.id)?.qty || 0;
          return (
            <li key={product.id}>
              <Link className="fc-search-product" to={`/products/${encodeURIComponent(product.id)}`} onClick={onSelect}>
                <span className="fc-search-thumb" aria-hidden="true"><PixelProductImage product={product} /></span>
                <span>
                  <strong>{product.name}</strong>
                  <small>{hasProductPrice(product.price) ? formatProductPrice(product.price) : 'Quote'}
                    <span aria-live="polite">{quantity > 0 && ` · ${quantity} in basket`}</span>
                  </small>
                </span>
              </Link>
              <button type="button" className="fc-search-add" aria-label={`Add ${product.name} to basket`} onClick={() => addItem(product)} disabled={quantity >= 100}>
                <Plus size={16} aria-hidden="true" /> Add
              </button>
            </li>
          );
        })}
      </ul>
      <Link className="fc-search-all" to={`/products?search=${encodeURIComponent(query.trim())}`} onClick={onSelect}>View all results <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  );
}

export function SearchSuggestions({ products, query, onSelect }) {
  const normalized = normalizeSearchText(query);
  if (normalized.length < 2) return null;
  const matches = matchingProducts(products, normalized).slice(0, 5);
  return <section className="search-suggestions" aria-label="Search suggestions">
    <p role="status">{matches.length ? 'Suggested products' : 'No suggestions. Try a product, brand, or category.'}</p>
    <ul>{matches.map(product => <li key={product.id}><Link to={`/products/${encodeURIComponent(product.id)}`} onClick={onSelect}><span>{product.name}</span><small>{formatProductPrice(product.price)}</small></Link></li>)}</ul>
    <Link className="search-all" to={`/products?search=${encodeURIComponent(query.trim())}`} onClick={onSelect}>View all results for “{query.trim()}”</Link>
  </section>;
}
