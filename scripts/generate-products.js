import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getProducts } from '../server/services/excelService.js';
import { enrichProductsWithImages } from '../server/services/imageService.js';

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outputDirectory = path.join(projectRoot, 'public');
const outputPath = path.join(outputDirectory, 'products.json');
const products = enrichProductsWithImages(getProducts().filter((product) => !product.catalogHidden)).map(({ costPrice, quantity, ...product }) => ({
  ...product,
  availability: Number(quantity) > 5 ? 'in-stock' : Number(quantity) > 0 ? 'low-stock' : 'confirm'
}));

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify({ generatedAt: new Date().toISOString(), products }));
console.log(`Generated ${products.length} products at ${outputPath}`);
