export function hasProductPrice(value) {
  return value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) > 0;
}

export function formatProductPrice(value) {
  return hasProductPrice(value) ? `RWF ${Number(value).toLocaleString()}` : 'Ask for price';
}

export function compareProductPrices(a, b, direction = 1) {
  const aKnown = hasProductPrice(a.price);
  const bKnown = hasProductPrice(b.price);
  if (aKnown !== bKnown) return aKnown ? -1 : 1;
  return aKnown ? (Number(a.price) - Number(b.price)) * direction : 0;
}
