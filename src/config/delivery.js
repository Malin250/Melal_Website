export const KIGALI_NEIGHBORHOODS = [
  { id: 'zindiro-pickup', name: 'Zindiro (Store Pickup)', time: 'Confirm with the shop', fare: 'No delivery fee' },
  { id: 'zindiro-doorstep', name: 'Zindiro / Bumbogo', time: 'Confirm with the shop', fare: 'Fee confirmed with the shop' },
  { id: 'kimironko', name: 'Kimironko / Kibagabaga', time: 'Confirm with the shop', fare: 'Fee confirmed with the shop' },
  { id: 'nyarutarama', name: 'Nyarutarama / Remera / Gishushu', time: 'Confirm with the shop', fare: 'Fee confirmed with the shop' },
  { id: 'kacyiru', name: 'Kacyiru / Kiyovu / Downtown', time: 'Confirm with the shop', fare: 'Fee confirmed with the shop' },
  { id: 'other', name: 'Other Kigali neighborhood', time: 'Confirm with the shop', fare: 'Fee confirmed with the shop' }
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
