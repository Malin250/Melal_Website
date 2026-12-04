import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeStoreInventory, productIdentity } from './storeInventoryService.js';
import { compareProductPrices, formatProductPrice } from '../../src/utils/productPrice.js';

const soda = { id: 'DRK-015', sku: 'DRK-015', name: 'Fanta Orange Drink 500mL', company: 'Fanta', size: '500mL', price: 1300, quantity: 0 };

test('deduplicates workbook repeats while keeping separate pack sizes and legacy SKU references', () => {
  const result = mergeStoreInventory([
    soda,
    { ...soda, id: 'DRK-016', sku: 'DRK-016', name: 'Fanta Orange Drink 500 ml' },
    { ...soda, id: 'DRK-014', sku: 'DRK-014', name: 'Fanta Orange Drink 1.5L', size: '1.5L' }
  ], { products: [] });
  assert.equal(result.length, 2);
  assert.deepEqual(result[0].aliasSkus, ['DRK-016']);
  assert.equal(result[0].price, 1300);
  assert.equal(soda.aliasSkus, undefined, 'must not mutate workbook input');
});

test('keeps workbook prices when the photo inventory repeats an existing product', () => {
  const result = mergeStoreInventory([soda], {
    products: [{ ...soda, sku: 'STO-FANTA', price: undefined, sourcePhotos: ['1053417.jpg'] }]
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].price, 1300);
  assert.deepEqual(result[0].sourcePhotos, ['1053417.jpg']);
});

test('new photo products have unknown prices and stock rather than invented values', () => {
  const [product] = mergeStoreInventory([], {
    products: [{ sku: 'STO-APTAMIL', name: 'Aptamil 1 Infant Formula', size: 'Tin', company: 'Aptamil' }]
  });
  assert.equal(product.id, 'STO-APTAMIL');
  assert.equal(product.price, null);
  assert.equal(product.quantity, null);
  assert.equal(product.priceStatus, 'confirm');
});

test('indistinguishable rows with conflicting workbook prices require confirmation', () => {
  const [product] = mergeStoreInventory([soda, { ...soda, sku: 'OTHER', price: 1400 }], {});
  assert.equal(product.price, null);
  assert.equal(product.priceStatus, 'confirm');
});

test('photo matches enrich the canonical product, including deduplicated SKU aliases', () => {
  const [product] = mergeStoreInventory([soda, { ...soda, sku: 'DRK-016' }], {
    existingMatches: [{ inventoryItem: 'Fanta family inventory', aliases: ['Orange soda'], skus: ['DRK-016'], sourcePhotos: ['1053417.jpg'] }]
  });
  assert.deepEqual(product.aliases, ['Orange soda']);
  assert.deepEqual(product.sourcePhotos, ['1053417.jpg']);
});

test('does not copy combined inventory labels into every product search alias', () => {
  const [product] = mergeStoreInventory([soda], {
    existingMatches: [{ inventoryItem: 'Fanta / Pepsi / Sprite', skus: [soda.sku] }]
  });
  assert.deepEqual(product.aliases, []);
});

test('specific variants supersede a broad listing while preserving its legacy identity', () => {
  const products = mergeStoreInventory([{ ...soda, sku: 'OLD', id: 'OLD' }], {
    products: [{ sku: 'NEW', name: 'Specific variant', size: '500ml' }],
    supersededProducts: [{ sku: 'OLD', replacementSkus: ['NEW'] }]
  });
  assert.equal(products.find((product) => product.sku === 'OLD').catalogHidden, true);
  assert.equal(products.find((product) => product.sku === 'OLD').price, null);
  assert.equal(products.filter((product) => !product.catalogHidden).length, 1);
});

test('rejects conflicting SKU identities and missing mapping references', () => {
  assert.throws(() => mergeStoreInventory([soda, { ...soda, name: 'Pepsi' }], {}), /Conflicting inventory SKU/);
  assert.throws(() => mergeStoreInventory([], { existingMatches: [{ skus: ['MISSING'] }] }), /missing SKU/);
});

test('normalizes punctuation and unit spacing without conflating sizes', () => {
  assert.equal(productIdentity({ name: "D’Lite Rice 200 g", size: '200 g' }), productIdentity({ name: "D'Lite Rice 200g", size: '200g' }));
  assert.notEqual(productIdentity({ name: 'Soap', size: '200g' }), productIdentity({ name: 'Soap', size: '250g' }));
});

test('unknown prices display as a request and sort last in both directions', () => {
  assert.equal(formatProductPrice(null), 'Ask for price');
  assert.equal(formatProductPrice(undefined), 'Ask for price');
  assert.equal(formatProductPrice(0), 'Ask for price');
  for (const direction of [1, -1]) {
    const result = [{ price: null }, { price: 300 }, { price: 100 }].sort((a, b) => compareProductPrices(a, b, direction));
    assert.equal(result[2].price, null);
    assert.equal(result[0].price, direction === 1 ? 100 : 300);
  }
});
