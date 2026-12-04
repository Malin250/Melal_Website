import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const publicDirectory = path.join(projectRoot, 'public');
const configuredUrl = process.env.VITE_SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || 'http://localhost:5173';
const siteUrl = configuredUrl.replace(/\/$/, '');
const routes = ['/', '/products', '/contact', '/about', '/privacy', '/terms'];

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`).join('\n')}
</urlset>
`;

fs.mkdirSync(publicDirectory, { recursive: true });
fs.writeFileSync(path.join(publicDirectory, 'robots.txt'), robots);
fs.writeFileSync(path.join(publicDirectory, 'sitemap.xml'), sitemap);
console.log(`Generated robots.txt and sitemap.xml for ${siteUrl}`);
