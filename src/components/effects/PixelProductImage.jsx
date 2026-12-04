import React, { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { refreshMotion } from '../../utils/motion.js';
import './effects.css';
import './image-motion.css';

/** Semantic image with a cheap blurred preview; page-level batches own its motion. */
export function PixelProductImage({ product, className = '', eager = false }) {
  const primary = product?.imageUrl || product?.imageFallbackUrl || '';
  const fallback = product?.imageFallbackUrl || '';
  const sourceKey = `${primary}\n${fallback}`;
  const [source, setSource] = useState({ key: sourceKey, url: primary });
  const [loadedSource, setLoadedSource] = useState('');
  const imageRef = useRef(null);
  const imageSrc = source.key === sourceKey ? source.url : primary;
  const loaded = loadedSource === imageSrc;

  useEffect(() => {
    if (imageRef.current?.complete && imageRef.current.naturalWidth) {
      setLoadedSource(imageSrc);
      refreshMotion();
    }
  }, [imageSrc]);

  const handleError = () => {
    setSource({ key: sourceKey, url: fallback && imageSrc !== fallback ? fallback : '' });
    refreshMotion();
  };

  return (
    <span className={`pixel-image ${className}`} data-loaded={loaded || !imageSrc}>
      {imageSrc ? <>
        <span className="pixel-image__loading" aria-hidden="true">
          <img className="pixel-image__preview" src={imageSrc} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
        </span>
        <span className="pixel-image__parallax">
          <img ref={imageRef} src={imageSrc} alt={product?.imageAlt || product?.name || 'Product'}
            className="pixel-image__image" loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : 'auto'} decoding="async"
            onLoad={() => { setLoadedSource(imageSrc); refreshMotion(); }} onError={handleError} />
        </span>
        <span className="pixel-image__glow" aria-hidden="true" />
      </> : <span className="pixel-image__placeholder" role="img" aria-label={`${product?.name || 'Product'} image unavailable`}>
        <ImageOff size={28} strokeWidth={1.3} aria-hidden="true" /><span>Image unavailable</span>
      </span>}
    </span>
  );
}

export default PixelProductImage;
