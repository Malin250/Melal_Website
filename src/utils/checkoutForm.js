import { KIGALI_NEIGHBORHOODS } from '../config/delivery.js';

export function createCheckoutFormState(customerName = '') {
  return {
    customerName,
    contactPhone: '',
    fulfillmentMethod: 'pickup',
    neighborhoodId: '',
    deliveryDetails: '',
    paymentPreference: '',
    edited: {}
  };
}

// Account preferences initialize untouched fields. A delayed snapshot must never
// replace a customer's edits, including an explicit choice to collect in store.
export function checkoutFormReducer(state, action) {
  if (action.type === 'edit') {
    if (!(action.field in createCheckoutFormState()) || action.field === 'edited') return state;
    return { ...state, [action.field]: action.value, edited: { ...state.edited, [action.field]: true } };
  }
  if (action.type !== 'prefill') return state;

  const defaults = { customerName: action.accountName || '' };
  const location = action.preferredLocation;
  if (location === null || location?.neighborhoodId === 'zindiro-pickup') {
    Object.assign(defaults, { fulfillmentMethod: 'pickup', neighborhoodId: '', deliveryDetails: '' });
  } else if (location && KIGALI_NEIGHBORHOODS.some(({ id }) => id === location.neighborhoodId)) {
    Object.assign(defaults, {
      fulfillmentMethod: 'delivery',
      neighborhoodId: location.neighborhoodId,
      deliveryDetails: location.details || ''
    });
  }

  const updates = Object.fromEntries(Object.entries(defaults).filter(([field, value]) => !state.edited[field] && state[field] !== value));
  return Object.keys(updates).length ? { ...state, ...updates } : state;
}
