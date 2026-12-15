import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PRODUCTION_CSP = [
  "default-src 'self'",
  "img-src 'self' data: http://wallpaper.localhost wallpaper:",
  "media-src 'self' http://wallpaper.localhost wallpaper:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "connect-src 'self' https://wttr.in http://wallpaper.localhost",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
].join('; ');

/**
 * Add a strict CSP to the production build only.
 *
 * Vite's dev server and React Refresh need inline scripts, so injecting the
 * same policy in development would break HMR.
 */
function productionCspPlugin() {
  return {
    name: 'wallpaper-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const meta = `    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />\n`;
      return html.replace(/<head>\s*/i, `<head>\n${meta}`);
    },
  };
}

export default defineConfig({
  plugins: [react(), productionCspPlugin()],
  base: './',
  build: {
    outDir: 'dist',
  },
  server: {
    port: 5174,
    strictPort: true,
  },
});
