import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const imageMapPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../data/productImageMap.json'
);
const productImageMap = JSON.parse(fs.readFileSync(imageMapPath, 'utf8'));
const storeImageResearch = ['store-care.json', 'store-grocery-home.json'].flatMap((filename) => {
  const researchPath = path.join(path.dirname(imageMapPath), 'product-image-research', filename);
  if (!fs.existsSync(researchPath)) return [];
  return Object.entries(JSON.parse(fs.readFileSync(researchPath, 'utf8')));
});
const productImageDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../public/product-images'
);
const productPhotoDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../public/product-photos'
);
let illustrationFingerprint = '';

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function determineImageCategory(product) {
  const name = normalizeName(product?.name);
  const category = normalizeName(product?.category);

  if (category.includes('baby') || category.includes('infant')) return 'baby-care';
  if (category.includes('hygiene') || category.includes('personal')) return 'personal-care';
  if (category.includes('pantry') || category.includes('staple') || category.includes('cereal')) return 'pantry';
  if (category.includes('coffee') || category.includes('tea') || category.includes('beverage')) return 'beverage';
  if (category.includes('drink') || category.includes('beverage')) return 'beverage';
  if (category.includes('snack') || category.includes('biscuit')) return 'snack';
  if (/drink|cola|water|juice|soda|milk|energy|tonic|syrup/.test(name)) return 'beverage';
  if (/jam|honey|margarine|mayonnaise|sauce|spread|oil|cream|spice/.test(name)) return 'pantry';
  if (/biscuit|cookie|chips|crisps|chocolate|nuts|sweet|candy/.test(name)) return 'snack';
  return 'general';
}

function determineImageType(product, imageCategory) {
  const name = normalizeName(product?.name);
  if (imageCategory === 'beverage') {
    if (/water|eau/.test(name)) return 'water';
    if (/milk/.test(name)) return 'milk';
    if (/energy|tonic|champ/.test(name)) return 'energy-drink';
    if (/syrup/.test(name)) return 'syrup';
    return 'beverage';
  }
  if (imageCategory === 'snack') {
    if (/pringles|chips|crisps/.test(name)) return 'crisps';
    if (/chocolate|cadbury|bournville|fullbar/.test(name)) return 'chocolate';
    if (/nuts|groundnut|cashew|almond|macadamia|sesame/.test(name)) return 'nuts';
    if (/sweet|mint|candy/.test(name)) return 'candy';
    return 'biscuit';
  }
  return 'general';
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(value, maxLength, maxLines) {
  const words = String(value || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && next.length > maxLength) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });

  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxLength - 1).trimEnd()}…`;
  }
  return lines;
}

function getIllustrationPalette(category) {
  if (category === 'beverage') return { background: '#e8f3ec', accent: '#2d7652', label: '#f5fbf7' };
  if (category === 'pantry') return { background: '#f1ead8', accent: '#9a6b30', label: '#fffaf0' };
  if (category === 'baby-care') return { background: '#f5eaf0', accent: '#a65b7b', label: '#fff7fa' };
  if (category === 'personal-care') return { background: '#e9edf4', accent: '#526b90', label: '#f7f9fc' };
  if (category === 'snack') return { background: '#f5eddf', accent: '#a75d33', label: '#fffaf4' };
  return { background: '#edf0e7', accent: '#58704f', label: '#f9fbf5' };
}

function createProductIllustration(product, profile) {
  const palette = getIllustrationPalette(profile.imageCategory);
  const brand = escapeXml(product.company || 'Store pick');
  const nameLines = wrapText(product.name, 22, 3);
  const size = escapeXml(product.size || product.unit || '');
  const isBottle = profile.imageCategory === 'beverage';
  const isJar = profile.imageCategory === 'pantry';
  const packageMarkup = isBottle
    ? '<path d="M206 72h68v35l18 25v169c0 18-13 31-31 31h-42c-18 0-31-13-31-31V132l18-25z" />'
    : isJar
      ? '<path d="M166 123h148v21h-148zM176 145h128l15 38v118c0 17-12 29-29 29h-100c-17 0-29-12-29-29V183z" />'
      : '<path d="M172 94h136l20 25v205H152V119z" />';
  const labelY = isBottle ? 150 : isJar ? 183 : 142;
  const productNameY = isBottle ? 219 : isJar ? 247 : 211;
  const adjustedNameMarkup = nameLines
    .map((line, index) => `<text x="240" y="${productNameY + index * 29}" text-anchor="middle" class="name">${escapeXml(line)}</text>`)
    .join('');
  const unitMarkup = size
    ? `<text x="240" y="346" text-anchor="middle" class="size">${size}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480" role="img" aria-label="${escapeXml(`${product.name} illustration`)}">
  <rect width="480" height="480" rx="36" fill="${palette.background}"/>
  <circle cx="78" cy="82" r="52" fill="#ffffff" opacity=".48"/>
  <circle cx="405" cy="400" r="85" fill="#ffffff" opacity=".4"/>
  <g fill="${palette.accent}" stroke="${palette.accent}" stroke-linejoin="round">
    ${packageMarkup}
    <path d="M206 72h68v18h-68z" opacity=".8"/>
  </g>
  <rect x="163" y="${labelY}" width="154" height="166" rx="14" fill="${palette.label}" opacity=".96"/>
  <rect x="181" y="${labelY + 13}" width="118" height="4" rx="2" fill="${palette.accent}" opacity=".36"/>
  <text x="240" y="${labelY + 40}" text-anchor="middle" class="brand">${brand}</text>
  ${adjustedNameMarkup}
  ${unitMarkup}
  <rect x="28" y="24" width="112" height="25" rx="12.5" fill="#ffffff" opacity=".85"/>
  <text x="84" y="41" text-anchor="middle" class="tag">PRODUCT ART</text>
  <text x="240" y="445" text-anchor="middle" class="footer">Illustration · verify pack details with the shop</text>
  <style>
    text { font-family: Arial, Helvetica, sans-serif; fill: #23392b; }
    .brand { font-size: 15px; font-weight: 700; letter-spacing: .3px; }
    .name { font-size: 16px; font-weight: 700; }
    .size { font-size: 13px; font-weight: 700; fill: ${palette.accent}; }
    .tag { font-size: 9px; font-weight: 700; letter-spacing: 1px; fill: ${palette.accent}; }
    .footer { font-size: 10px; fill: #667366; }
  </style>
</svg>`;
}

function getImageMapEntry(product, nameCounts) {
  const researched = storeImageResearch.find(([key, entry]) => (
    ['matched', 'representative'].includes(entry.match) && /^https:\/\//.test(entry.imageUrl || '')
    && (String(entry.sku || key).toLowerCase() === String(product.sku).toLowerCase())
  ));
  if (researched) return { ...researched[1], allowRemote: true };
  const sku = String(product?.sku || '').toLowerCase();
  const skuMatch = productImageMap[sku];
  if (skuMatch?.match === 'matched' && skuMatch.imageUrl) return skuMatch;

  const name = normalizeName(product?.name);
  if (nameCounts && nameCounts.get(name) !== 1) return null;
  const nameMatch = productImageMap[name];
  return nameMatch?.match === 'matched' && nameMatch.imageUrl ? nameMatch : null;
}

function getIllustrationPath(product) {
  const id = String(product?.sku || product?.id || normalizeName(product?.name))
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `/product-images/${id || 'product'}.svg`;
}

function getLocalPhotoPath(product) {
  const id = String(product?.sku || product?.id || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-');
  if (!id) return null;
  const publicPath = `/product-photos/${id}.webp`;
  return fs.existsSync(path.join(productPhotoDirectory, `${id}.webp`)) ? publicPath : null;
}

function writeProductIllustrations(products) {
  const fingerprint = JSON.stringify(
    products.map(({ sku, id, name, company, category, subcategory, size, unit }) => (
      [sku, id, name, company, category, subcategory, size, unit]
    ))
  );
  if (fingerprint === illustrationFingerprint) return;

  fs.mkdirSync(productImageDirectory, { recursive: true });
  products.forEach((product) => {
    const profile = getProductImageProfile(product);
    const assetPath = path.join(productImageDirectory, path.basename(getIllustrationPath(product)));
    fs.writeFileSync(assetPath, createProductIllustration(product, profile));
  });
  illustrationFingerprint = fingerprint;
}

export function getProductImageProfile(product) {
  const imageCategory = determineImageCategory(product);
  return {
    imageCategory,
    imageType: determineImageType(product, imageCategory)
  };
}

export function getProductImageMatch(product, nameCounts) {
  const match = getImageMapEntry(product, nameCounts);
  const profile = getProductImageProfile(product);
  const illustrationUrl = getIllustrationPath(product);
  const localPhotoUrl = getLocalPhotoPath(product);
  const remotePhotoUrl = match?.allowRemote && /^https:\/\//.test(match.imageUrl || '')
    ? match.imageUrl : null;
  const photoUrl = localPhotoUrl || remotePhotoUrl;
  const hasPhoto = Boolean(photoUrl);

  return {
    ...profile,
    imageUrl: photoUrl || illustrationUrl,
    imageFallbackUrl: illustrationUrl,
    imageAlt: hasPhoto && match?.alt
      ? `${match.match === 'representative' ? 'Example pack: ' : ''}${match.alt}`
      : `${product?.name || 'Product'} illustration; package photo not verified`,
    imageStatus: hasPhoto ? (match?.match === 'representative' ? 'representative' : 'matched') : 'illustration',
    imageSource: hasPhoto
      ? match?.sourcePage || match?.source || 'Locally cached verified product photo'
      : 'Locally generated product identification illustration'
  };
}

export function enrichProductsWithImages(products) {
  if (!Array.isArray(products)) return [];

  const nameCounts = new Map();
  products.forEach((product) => {
    const key = normalizeName(product.name);
    nameCounts.set(key, (nameCounts.get(key) || 0) + 1);
  });

  writeProductIllustrations(products);
  return products.map((product) => ({
    ...product,
    ...getProductImageMatch(product, nameCounts)
  }));
}
