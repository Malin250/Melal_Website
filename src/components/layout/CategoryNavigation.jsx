import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { normalizeSearchText } from '../../utils/productSearch.js';

export function CategoryNavigation() {
  const [categories, setCategories] = useState([]);
  const [failed, setFailed] = useState(false);
  const details = useRef(null);
  const location = useLocation();
  useEffect(() => {
    let active = true;
    loadProductCatalog().then(({ products }) => {
      if (active) setCategories([...new Set(products.map(p => p.category).filter(Boolean))].sort());
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (details.current) details.current.open = false; }, [location]);
  const selected = new URLSearchParams(location.search).getAll('category').map(normalizeSearchText);
  return <nav className="category-navigation fc-shell" aria-label="Shop categories">
    <details ref={details} onKeyDown={event => { if (event.key === 'Escape') { details.current.open = false; details.current.querySelector('summary').focus(); } }}>
      <summary>Shop by category <span aria-hidden="true">+</span></summary>
      <div className="category-links" onClick={() => { details.current.open = false; }}>
        <Link to="/products">All products</Link>
        {categories.map(category => <Link key={category} to={`/products?category=${encodeURIComponent(category)}`} aria-current={location.pathname === '/products' && selected.includes(normalizeSearchText(category)) ? 'page' : undefined}>{category}</Link>)}
        {!categories.length && <p>{failed ? 'Categories unavailable. Browse all products to retry.' : 'Loading categories…'}</p>}
      </div>
    </details>
    <Link to="/about">Our Story</Link>
  </nav>;
}
