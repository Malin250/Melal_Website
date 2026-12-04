export const KIGALI_NEIGHBORHOODS = [
  { id: 'zindiro-pickup', name: 'Zindiro (Store Pickup)', time: 'Ready in 10–15 mins', fare: 'Free' },
  { id: 'zindiro-doorstep', name: 'Zindiro / Bumbogo (Doorstep)', time: '15–20 mins moto', fare: 'Free (> 10k RWF)' },
  { id: 'kimironko', name: 'Kimironko / Kibagabaga', time: '20–30 mins moto', fare: 'Est. ~1,000 RWF' },
  { id: 'nyarutarama', name: 'Nyarutarama / Remera / Gishushu', time: '30–40 mins moto', fare: 'Est. ~1,500 RWF' },
  { id: 'kacyiru', name: 'Kacyiru / Kiyovu / Downtown', time: '40–55 mins moto', fare: 'Est. ~2,000 RWF' },
  { id: 'other', name: 'Other Kigali Neighborhood', time: 'Courier confirmed on WhatsApp', fare: 'Fare on WhatsApp' }
];

export const DEFAULT_NEIGHBORHOOD_ID = 'zindiro-doorstep';
export const preferredLocationKey = 'deliveryLocation';

export function normalizePreferredLocation(value) {
  if (!value || typeof value !== 'object') return null;
  const neighborhoodId = String(value.neighborhoodId || '');
  if (!KIGALI_NEIGHBORHOODS.some((place) => place.id === neighborhoodId)) return null;
  const details = String(value.details ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180);
  return { neighborhoodId, details };
}
