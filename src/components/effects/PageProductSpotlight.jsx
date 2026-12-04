import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ImageOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { loadProductCatalog } from '../../utils/productCatalog.js';
import { PixelProductImage } from './PixelProductImage.jsx';

export function PageProductSpotlight({ eyebrow, productId = 'BSC-076' }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    loadProductCatalog()
      .then(({ products }) => {
        if (!active) return;
        const spotlight = products.find((item) => item.id === productId)
          || products.find((item) => item.imageUrl);
        setProduct(spotlight || null);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Product image is unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [productId]);

  return (
    <div className="page-spotlight" data-scroll-reveal data-scroll-parallax>
      <div className="page-spotlight-orbit" data-scroll-parallax aria-hidden="true"><i /><i /></div>
      <div className="page-spotlight-card">
        <p>{eyebrow}</p>
        <div className="page-spotlight-image">
          {product ? (
            <PixelProductImage product={product} eager />
          ) : loading ? (
            <span className="page-spotlight-loading" aria-label="Loading featured product" />
          ) : (
            <span className="page-spotlight-unavailable" role="img" aria-label="Featured product image unavailable"><ImageOff size={28} /></span>
          )}
        </div>
        <div className="page-spotlight-bottom">
          <span>{error || product?.name || 'A good thing, close by.'}</span>
          {product && <Link to={`/products?search=${encodeURIComponent(product.name)}`} aria-label={`Find ${product.name} in the catalog`}><ArrowUpRight size={18} /></Link>}
        </div>
      </div>
      <span className="page-spotlight-sticker">LOCAL ROOTS.<br />FRESH FINDS.</span>
    </div>
  );
}
