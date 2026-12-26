import { useEffect } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { loadProductCatalog } from '../../utils/productCatalog.js';

const ROUTE_METADATA = {
  '/': {
    title: 'Boutique La Différence | Groceries in Zindiro, Kigali',
    description: 'Shop groceries, drinks, baby care, pantry goods, and household essentials from Boutique La Différence in Zindiro, Kigali.'
  },
  '/products': {
    title: 'Shop Products | Boutique La Différence',
    description: 'Browse groceries and home essentials from Boutique La Différence in Zindiro, Kigali. Ask the shop to confirm current prices and stock.'
  },
  '/checkout': {
    title: 'Checkout | Boutique La Différence',
    description: 'Review your basket, choose pickup or local delivery, and send an order request to Boutique La Différence on WhatsApp.',
    robots: 'noindex,follow'
  },
  '/orders': {
    title: 'Your Order History | Boutique La Différence',
    description: 'Review and repeat your Boutique La Différence orders. Sign in to keep your history across devices, or keep shopping as a guest.',
    robots: 'noindex,follow'
  },
  '/account': {
    title: 'Your Account | Boutique La Différence',
    description: 'Sign in with Google to keep your Boutique La Différence order history across devices. Guest shopping is always available.',
    robots: 'noindex,follow'
  },
  '/sign-in': {
    title: 'Sign In | Boutique La Différence',
    description: 'Sign in with Google to keep your Boutique La Différence order history across devices. Guest shopping is always available.',
    robots: 'noindex,follow'
  },
  '/privacy': {
    title: 'Privacy Policy | Boutique La Différence',
    description: 'Learn what information Boutique La Différence uses when you browse, sign in, or prepare an order.'
  },
  '/terms': {
    title: 'Terms and Conditions | Boutique La Différence',
    description: 'Read the terms for browsing the Boutique La Différence catalog and preparing a shop order.'
  },
  '/contact': {
    title: 'Visit or Contact Us | Boutique La Différence',
    description: 'Find Boutique La Différence in Zindiro, Kigali, check opening hours, get directions, or contact the shop on WhatsApp.'
  },
  '/about': {
    title: 'About the Shop | Boutique La Différence',
    description: 'Meet Boutique La Différence, a neighborhood grocery and essentials shop serving Zindiro and nearby Kigali communities.'
  }
};

function upsertMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function RouteMetadata() {
  const location = useLocation();
  const productId = useMatch('/products/:productId')?.params.productId;

  useEffect(() => {
    let active = true;
    const isProductRoute = productId !== undefined;
    const metadata = ROUTE_METADATA[location.pathname] || (isProductRoute
      ? {
          title: 'Product | Boutique La Différence',
          description: 'View this item in the Boutique La Différence catalog and ask the shop to confirm current price and availability.'
        }
      : {
      title: 'Page Not Found | Boutique La Différence',
      description: 'Return to Boutique La Différence to browse groceries and essentials in Zindiro, Kigali.',
      robots: 'noindex,follow'
      });
    const configuredOrigin = String(import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '');
    const origin = configuredOrigin || window.location.origin;
    const canonicalUrl = new URL(location.pathname, `${origin}/`).href;
    const socialImageUrl = new URL('/social-card.png', `${origin}/`).href;

    const applyMetadata = (pageMetadata) => {
      document.title = pageMetadata.title;
      upsertMeta('name', 'description', pageMetadata.description);
      upsertMeta('name', 'robots', pageMetadata.robots || 'index,follow');
      upsertMeta('property', 'og:title', pageMetadata.title);
      upsertMeta('property', 'og:description', pageMetadata.description);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:image', socialImageUrl);
      upsertMeta('property', 'og:image:alt', 'Boutique La Différence in Zindiro, Kigali');
      upsertMeta('name', 'twitter:title', pageMetadata.title);
      upsertMeta('name', 'twitter:description', pageMetadata.description);
      upsertMeta('name', 'twitter:image', socialImageUrl);
    };
    applyMetadata(metadata);

    if (isProductRoute) {
      loadProductCatalog().then(({ products }) => {
        if (!active) return;
        const product = products.find((entry) => String(entry.id) === productId);
        applyMetadata(product
          ? {
              title: `${product.name} | Boutique La Différence`,
              description: `View ${product.name} in the Boutique La Différence catalog. Ask the shop to confirm current price and availability.`
            }
          : {
              title: 'Product Not Found | Boutique La Différence',
              description: 'This product could not be found in the Boutique La Différence catalog.',
              robots: 'noindex,follow'
            });
      }).catch(() => {
        if (active) {
          applyMetadata({
            title: 'Product Details Unavailable | Boutique La Différence',
            description: 'Product details are temporarily unavailable. Browse the catalog or contact the shop.',
            robots: 'noindex,follow'
          });
        }
      });
    }

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
    return () => {
      active = false;
    };
  }, [location.pathname, productId]);

  return null;
}
