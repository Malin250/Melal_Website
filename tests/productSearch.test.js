import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSearchText } from '../src/utils/productSearch.js';

test('normalizes accents, punctuation, and product size spacing for search', () => {
  assert.equal(normalizeSearchText('Nescafé Fanta-Orange 500 mL'), 'nescafe fanta orange 500ml');
  assert.equal(normalizeSearchText('D’Lite Rice 200 g'), 'd lite rice 200g');
});

test('keeps distinct sizes distinct in search', () => {
  assert.notEqual(normalizeSearchText('Soap 200g'), normalizeSearchText('Soap 250g'));
});
