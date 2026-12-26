import test from 'node:test';
import assert from 'node:assert/strict';
import { selectScopedDeliveryLocation } from '../src/utils/deliveryLocationScope.js';

const saved = { uid: 'account-a', location: { neighborhoodId: 'kimironko', details: 'Private address for A' } };

test('hides a previous account location before the subscription state resets', () => {
  assert.deepEqual(selectScopedDeliveryLocation(saved, 'account-b', 'account-b'), { current: false, location: null });
  assert.deepEqual(selectScopedDeliveryLocation(saved, null, null), { current: false, location: null });
});

test('hides a location while auth resolves or the live auth identity has changed', () => {
  assert.deepEqual(selectScopedDeliveryLocation(saved, 'account-a', 'account-a', false), { current: false, location: null });
  assert.deepEqual(selectScopedDeliveryLocation(saved, 'account-a', 'account-b'), { current: false, location: null });
});

test('allows preferences only after subscription and auth belong to the same account', () => {
  assert.deepEqual(selectScopedDeliveryLocation(saved, 'account-a', 'account-a'), { current: true, location: saved.location });
  assert.deepEqual(selectScopedDeliveryLocation({ uid: null, location: null }, null, null), { current: true, location: null });
});
