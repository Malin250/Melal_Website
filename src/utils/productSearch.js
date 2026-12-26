export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d)\s+(kg|g|ml|l|cl)\b/g, '$1$2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
