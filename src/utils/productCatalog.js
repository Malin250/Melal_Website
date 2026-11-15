async function readProducts(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Product catalog request failed (${response.status}).`);

  const data = await response.json();
  if (!Array.isArray(data.products)) throw new Error('Product catalog response is invalid.');

  return data.products;
}

let snapshotWarningLogged = false;

export async function loadProductCatalog() {
  try {
    return { products: await readProducts('/api/products'), source: 'live' };
  } catch (liveError) {
    if (liveError?.name === 'AbortError') throw liveError;

    try {
      const products = await readProducts('/products.json');
      if (!snapshotWarningLogged) {
        console.warn('Live product catalog unavailable; using the saved catalog snapshot.', liveError);
        snapshotWarningLogged = true;
      }
      return { products, source: 'snapshot' };
    } catch (snapshotError) {
      if (snapshotError?.name === 'AbortError') throw snapshotError;

      const error = new Error('The live catalog and saved snapshot are unavailable. Please try again later.');
      error.cause = { liveError, snapshotError };
      throw error;
    }
  }
}
