import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const storeInventoryPath = fileURLToPath(new URL('../../data/store-inventory.json', import.meta.url));

function normalize(value) {
  return String(value || '').normalize('NFKD').toLowerCase()
    .replace(/[’']/g, '').replace(/(\d)\s+(?=ml\b|kg\b|g\b|l\b)/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export function productIdentity(product) {
  return `${normalize(product.name)}|${normalize(product.size)}`;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

/** Merge the photo inventory without replacing workbook prices or inventing stock. */
export function mergeStoreInventory(workbookProducts, inventory) {
  const products = [];
  const byIdentity = new Map();
  const bySku = new Map();

  function add(product) {
    const identity = productIdentity(product);
    const sku = String(product.sku || product.id || '');
    const skuMatch = bySku.get(sku);
    if (skuMatch && productIdentity(skuMatch) !== identity) {
      throw new Error(`Conflicting inventory SKU: ${sku}`);
    }
    const existing = skuMatch || byIdentity.get(identity);
    if (existing) {
      existing.aliasSkus = unique([...(existing.aliasSkus || []), sku !== String(existing.sku) ? sku : '']);
      existing.sourcePhotos = unique([...(existing.sourcePhotos || []), ...(product.sourcePhotos || [])]);
      existing.aliases = unique([...(existing.aliases || []), ...(product.aliases || [])]);
      // Two indistinguishable workbook rows with different prices require shop confirmation.
      if (product.price != null && existing.price != null && product.price !== existing.price) {
        existing.price = null;
        existing.priceStatus = 'confirm';
      }
      bySku.set(sku, existing);
      return;
    }
    const entry = {
      ...product,
      category: product.category === 'Infantry & Baby Care' ? 'Baby Care & Diapers' : product.category
    };
    products.push(entry);
    byIdentity.set(identity, entry);
    bySku.set(sku, entry);
  }

  workbookProducts.forEach(add);
  (inventory.existingMatches || []).forEach((match) => {
    (match.skus || []).forEach((sku) => {
      const product = bySku.get(sku);
      if (!product) throw new Error(`Store inventory references missing SKU: ${sku}`);
      product.sourcePhotos = unique([...(product.sourcePhotos || []), ...(match.sourcePhotos || [])]);
      product.aliases = unique([...(product.aliases || []), ...(match.aliases || [])]);
    });
  });
  (inventory.products || []).forEach((product) => add({
    ...product,
    id: product.sku,
    price: product.price ?? null,
    priceStatus: product.price > 0 ? 'listed' : 'confirm',
    quantity: null
  }));
  (inventory.supersededProducts || []).forEach(({ sku, replacementSkus }) => {
    const product = bySku.get(sku);
    if (!product || !replacementSkus?.length || replacementSkus.some((replacement) => !bySku.has(replacement))) {
      throw new Error(`Invalid superseded inventory product: ${sku}`);
    }
    // Keep the legacy ID usable by the optional order API, but hide the broad family listing.
    product.catalogHidden = true;
    product.price = null;
    product.priceStatus = 'confirm';
    product.replacementSkus = replacementSkus;
  });
  return products;
}

export function loadStoreInventory(workbookProducts) {
  return mergeStoreInventory(workbookProducts, JSON.parse(fs.readFileSync(storeInventoryPath, 'utf8')));
}
