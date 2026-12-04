import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizePreferredLocation, KIGALI_NEIGHBORHOODS } from '../src/config/delivery.js';

test('preferred delivery location accepts one supported neighborhood and sanitizes optional directions', () => {
  assert.equal(KIGALI_NEIGHBORHOODS.length, 6);
  assert.deepEqual(normalizePreferredLocation({ neighborhoodId: 'kimironko', details: '  Blue gate\u0007 near market  ' }), {
    neighborhoodId: 'kimironko', details: 'Blue gate near market'
  });
  assert.deepEqual(normalizePreferredLocation({ neighborhoodId: 'other', details: '' }), {
    neighborhoodId: 'other', details: ''
  });
});

test('invalid neighborhoods are rejected and delivery details are capped', () => {
  assert.equal(normalizePreferredLocation({ neighborhoodId: 'unknown', details: '' }), null);
  assert.equal(normalizePreferredLocation(null), null);
  assert.equal(normalizePreferredLocation({ neighborhoodId: 'other', details: 'x'.repeat(200) }).details.length, 180);
});
