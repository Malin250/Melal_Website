import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { PixelProductImage } from '../components/effects/PixelProductImage.jsx';
import { loadProductCatalog } from '../utils/productCatalog.js';
import { PriceEnquiry } from '../components/products/PriceEnquiry.jsx';
import { hasProductPrice, formatProductPrice } from '../utils/productPrice.js';
import { normalizeSearchText } from '../utils/productSearch.js';
import '../styles/product-detail.css';

export function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => { setQuantity(1); setZoomed(false); setAdded(false); }, [productId]);
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products: catalog }) => {
        if (active) setProducts(catalog);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'The product catalog could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const product = useMemo(
    () => products.find((entry) => String(entry.id) === productId),
    [products, productId]
  );
  const relatedProducts = useMemo(() => {
    if (!product?.category) return [];
    return products
      .filter((entry) => entry.id !== product.id && normalizeSearchText(entry.category) === normalizeSearchText(product.category))
      .slice(0, 4);
  }, [product, products]);

  useEffect(() => {
    if (!added) return undefined;
    const timer = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);

  if (loading) {
    return <div className="product-detail-page product-detail-wrap" role="status">Loading product…</div>;
  }

  if (error || !product) {
    return (
      <section className="product-detail-page product-detail-wrap py-16" aria-labelledby="product-missing-heading">
        <p className="product-detail-eyebrow">PRODUCT CATALOG</p>
        <h1 id="product-missing-heading" className="mt-3 text-3xl font-semibold">We couldn’t find that product.</h1>
        <p role={error ? 'alert' : 'status'} className="mt-3 max-w-xl text-sm text-[color:var(--text-muted)]">
          {error || 'It may have been removed from the current catalog.'}
        </p>
        <Link to="/products" className="product-detail-button mt-7 inline-flex">
          <ArrowLeft size={17} /> Browse products
        </Link>
      </section>
    );
  }

  const addToBasket = () => {
    addItem(product, Number(quantity));
    setAdded(true);
  };

  return (
    <div className="product-detail-page">
      <div className="product-detail-wrap">
        <nav className="product-detail-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/products">Products</Link>
          <span aria-hidden="true">/</span>
          <span>{product.category || 'Product'}</span>
        </nav>

        <section className="product-detail-main" aria-labelledby="product-name">
          <button type="button" className="product-image-toggle" aria-pressed={zoomed} aria-label={zoomed ? 'Reduce product image' : 'Enlarge product image'} onClick={() => setZoomed(!zoomed)}>
            <div className="product-detail-image"><PixelProductImage product={product} eager /></div>
            <span>{zoomed ? 'Tap to reduce image' : 'Tap to enlarge image'}</span>
          </button>
          <div className="product-detail-info">
            <p className="product-detail-eyebrow">{product.category || 'Product'}</p>
            <h1 id="product-name">{product.name}</h1>
            <p className="product-detail-price">{formatProductPrice(product.price)}</p>
            <p className="product-detail-note">
              Catalog price only. The shop will confirm the current price and availability before accepting your order.
            </p>

            <dl className="product-detail-facts">
              {product.company && <div><dt>Brand</dt><dd>{product.company}</dd></div>}
              {product.size && <div><dt>Pack size</dt><dd>{product.size}</dd></div>}
              {product.sku && <div><dt>SKU</dt><dd>{product.sku}</dd></div>}
              {product.subcategory && <div><dt>Type</dt><dd>{product.subcategory}</dd></div>}
              <div><dt>Availability</dt><dd>Confirm with the shop</dd></div>
            </dl>

            {product.imageStatus === 'representative' && (
              <p className="product-detail-note">
                The image is representative. Confirm the exact pack and size with the shop.
              </p>
            )}

            <label className="product-quantity">Quantity<input type="number" min="1" max="100" step="1" inputMode="numeric" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
            <div className="product-purchase">
            {!hasProductPrice(product.price) ? <PriceEnquiry product={product} quantity={Number(quantity) > 0 ? quantity : 1} /> : <>
            <button type="button" disabled={!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 100} className="product-detail-button" onClick={addToBasket}>
              {added ? <Check size={18} /> : <Plus size={18} />}
              {added ? 'Added to basket' : 'Add to basket'}
            </button>
            <button type="button" className="product-detail-button" disabled={!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > 100} onClick={() => { addItem(product, Number(quantity)); navigate('/checkout'); }}>Buy Now</button>
            </>}
            </div>
            <p className="product-detail-handoff" aria-live="polite">
              {added ? 'Basket updated. You can keep browsing or review your basket.' : 'Send your basket to the shop on WhatsApp. No payment is taken here.'}
            </p>
            <Link to="/products" className="product-detail-back">
              <ArrowLeft size={16} /> Back to products
            </Link>
          </div>
        </section>

        {relatedProducts.length > 0 && (
          <section className="product-detail-related" aria-labelledby="related-products-heading">
            <div className="product-detail-related-heading">
              <div>
                <p className="product-detail-eyebrow">{product.category || 'CATALOG'}</p>
                <h2 id="related-products-heading">More in this category</h2>
              </div>
              <Link to={`/products?category=${encodeURIComponent(product.category || '')}`}>
                Browse category <ArrowRight size={16} />
              </Link>
            </div>
            <div className="product-detail-related-grid">
              {relatedProducts.map((related) => (
                <Link key={related.id} to={`/products/${encodeURIComponent(related.id)}`} className="product-detail-related-card">
                  <span className="product-detail-related-image"><PixelProductImage product={related} /></span>
                  <span className="product-detail-related-name">{related.name}</span>
                  <span className="product-detail-related-price">{formatProductPrice(related.price)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
