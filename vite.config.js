import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function siteMetadata() {
  const siteUrl = String(process.env.VITE_SITE_URL || process.env.URL || '').replace(/\/$/, '');
  return {
    name: 'site-metadata',
    transformIndexHtml(html) {
      return html.replaceAll('__SITE_URL__', siteUrl);
    }
  };
}

export default defineConfig({
  plugins: [react(), siteMetadata()],
  server: {
    allowedHosts: ['.localhost', '.impart-praising-ribbon.ngrok-free.dev'],
    port: 5173
  }
});
