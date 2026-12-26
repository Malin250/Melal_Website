import React from 'react';
import { MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '../../config/store.js';

export function PriceEnquiry({ product, quantity = 1 }) {
  const message = `Hello Boutique La Différence. Please confirm the price and availability of ${product.name}${product.sku ? ` (${product.sku})` : ''}, quantity ${quantity}.`;
  return <a className="price-enquiry" href={getWhatsAppUrl(message)} target="_blank" rel="noopener noreferrer" aria-label={`Ask for price of ${product.name} on WhatsApp`}><MessageCircle size={17} aria-hidden="true" />WhatsApp</a>;
}
