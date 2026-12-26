import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutFormReducer, createCheckoutFormState } from '../src/utils/checkoutForm.js';

const deliveryPreference = { neighborhoodId: 'kimironko', details: 'Saved blue gate' };
const prefill = (state, preferredLocation, accountName = 'Aline') => checkoutFormReducer(state, { type: 'prefill', preferredLocation, accountName });
const edit = (state, field, value) => checkoutFormReducer(state, { type: 'edit', field, value });

test('late account preferences initialize untouched checkout fields', () => {
  const state = prefill(createCheckoutFormState(), deliveryPreference);

  assert.equal(state.customerName, 'Aline');
  assert.equal(state.fulfillmentMethod, 'delivery');
  assert.equal(state.neighborhoodId, 'kimironko');
  assert.equal(state.deliveryDetails, 'Saved blue gate');
});

test('late account name and delivery snapshots preserve customer edits', () => {
  let state = createCheckoutFormState();
  state = edit(state, 'customerName', 'Collect for Marie');
  state = edit(state, 'fulfillmentMethod', 'delivery');
  state = edit(state, 'neighborhoodId', 'kacyiru');
  state = edit(state, 'deliveryDetails', 'New address for this order');
  state = prefill(state, deliveryPreference);

  assert.equal(state.customerName, 'Collect for Marie');
  assert.equal(state.neighborhoodId, 'kacyiru');
  assert.equal(state.deliveryDetails, 'New address for this order');
});

test('an explicit pickup choice survives a delayed saved delivery preference', () => {
  const state = prefill(edit(createCheckoutFormState(), 'fulfillmentMethod', 'pickup'), deliveryPreference);

  assert.equal(state.fulfillmentMethod, 'pickup');
});

test('saved pickup preferences clear untouched delivery defaults', () => {
  const state = prefill(prefill(createCheckoutFormState(), deliveryPreference), { neighborhoodId: 'zindiro-pickup', details: '' });

  assert.equal(state.fulfillmentMethod, 'pickup');
  assert.equal(state.neighborhoodId, '');
  assert.equal(state.deliveryDetails, '');
});

