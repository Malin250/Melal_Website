export const STORE = Object.freeze({
  name: 'Boutique La Différence',
  shortName: 'La Différence',
  phoneDisplay: '+250 794 018 454',
  phoneInternational: '+250794018454',
  whatsappNumber: '250794018454',
  locationLabel: 'Zindiro, Kigali',
  addressLine: '34CQ+G77 · Zindiro, Kigali',
  streetAddress: '34CQ+G77, KG 11 Ave',
  landmark: 'Near the SP station',
  directionsUrl: 'https://www.google.com/maps/place/34CQ%2BG77,+KG+11+Ave,+Kigali/@-1.9286798,30.1381128,17z',
  mapEmbedUrl: 'https://www.google.com/maps?q=-1.9286798,30.1381128&z=17&output=embed',
  latitude: -1.9286798,
  longitude: 30.1381128
});

export const STORE_HOURS = Object.freeze([
  { day: 'Monday', opens: '08:00', closes: '22:00', label: '8:00 AM – 10:00 PM' },
  { day: 'Tuesday', opens: '08:00', closes: '22:00', label: '8:00 AM – 10:00 PM' },
  { day: 'Wednesday', opens: '08:00', closes: '22:00', label: '8:00 AM – 10:00 PM' },
  { day: 'Thursday', opens: '08:00', closes: '22:00', label: '8:00 AM – 10:00 PM' },
  { day: 'Friday', opens: '08:00', closes: '22:30', label: '8:00 AM – 10:30 PM' },
  { day: 'Saturday', opens: '08:00', closes: '22:30', label: '8:00 AM – 10:30 PM' },
  { day: 'Sunday', opens: '08:00', closes: '22:30', label: '8:00 AM – 10:30 PM' }
]);

const kigaliClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Kigali',
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

export function getStoreStatus(date = new Date()) {
  const parts = Object.fromEntries(
    kigaliClock.formatToParts(date).map(({ type, value }) => [type, value])
  );
  const schedule = STORE_HOURS.find(({ day }) => day === parts.weekday) || STORE_HOURS[0];
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  const [openHour, openMinute] = schedule.opens.split(':').map(Number);
  const [closeHour, closeMinute] = schedule.closes.split(':').map(Number);
  const opensAt = openHour * 60 + openMinute;
  const closesAt = closeHour * 60 + closeMinute;

  return { schedule, open: minutes >= opensAt && minutes < closesAt };
}

export function getWhatsAppUrl(message = '') {
  const base = `https://wa.me/${STORE.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
