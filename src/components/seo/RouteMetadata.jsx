import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_METADATA = {
  '/': {
    title: 'Boutique La Différence | Groceries in Zindiro, Kigali',
    description: 'Shop groceries, drinks, baby care, pantry goods, and household essentials from Boutique La Différence in Zindiro, Kigali.'
  },
  '/products': {
    title: 'Catalog | Boutique La Différence',
    description: 'Browse the Boutique La Différence catalog, build your basket, and confirm prices and availability directly on WhatsApp.'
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

  useEffect(() => {
    const metadata = ROUTE_METADATA[location.pathname] || {
      title: 'Page Not Found | Boutique La Différence',
      description: 'Return to Boutique La Différence to browse groceries and essentials in Zindiro, Kigali.',
      robots: 'noindex,follow'
    };
    const configuredOrigin = String(import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '');
    const origin = configuredOrigin || window.location.origin;
    const canonicalUrl = new URL(location.pathname, `${origin}/`).href;
    const socialImageUrl = new URL('/social-card.png', `${origin}/`).href;

    document.title = metadata.title;
    upsertMeta('name', 'description', metadata.description);
    upsertMeta('name', 'robots', metadata.robots || 'index,follow');
    upsertMeta('property', 'og:title', metadata.title);
    upsertMeta('property', 'og:description', metadata.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', socialImageUrl);
    upsertMeta('property', 'og:image:alt', 'Boutique La Différence in Zindiro, Kigali');
    upsertMeta('name', 'twitter:title', metadata.title);
    upsertMeta('name', 'twitter:description', metadata.description);
    upsertMeta('name', 'twitter:image', socialImageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [location.pathname]);

  return null;
}
