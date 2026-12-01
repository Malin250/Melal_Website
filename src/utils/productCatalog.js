let cachedCatalogPromise = null;

async function readProducts(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Product catalog request failed (${response.status}).`);

  const data = await response.json();
  if (!Array.isArray(data.products)) throw new Error('Product catalog response is invalid.');

  return {
    products: data.products,
    generatedAt: typeof data.generatedAt === 'string' ? data.generatedAt : ''
  };
}

let snapshotWarningLogged = false;

async function fetchCatalogInternal() {
  try {
    const catalog = await readProducts('/products.json');
    return { ...catalog, source: 'snapshot' };
  } catch (snapshotError) {
    if (snapshotError?.name === 'AbortError') throw snapshotError;
    if (!snapshotWarningLogged) {
      console.error('The local product catalog could not be loaded.', snapshotError);
      snapshotWarningLogged = true;
    }
    const error = new Error('The saved product catalog is unavailable. Please try again later.');
    error.cause = snapshotError;
    throw error;
  }
}

/**
 * Loads the product catalog with in-memory singleton promise caching
 * to prevent redundant fetches across routes and components.
 */
export function loadProductCatalog() {
  if (!cachedCatalogPromise) {
    cachedCatalogPromise = fetchCatalogInternal();
  }
  return cachedCatalogPromise;
}

/**
 * Invalidate cache if a manual refresh is requested
 */
export function invalidateProductCatalogCache() {
  cachedCatalogPromise = null;
}
