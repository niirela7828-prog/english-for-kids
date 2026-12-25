/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// On GitHub Pages the site lives under /<repo-name>/ — the workflow sets BASE_PATH.
const base = process.env.BASE_PATH || '/';

const sha = (process.env.GITHUB_SHA || 'dev').slice(0, 7);
const now = new Date();
const buildDate = `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`;

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(`${buildDate} · ${sha}`),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'אנגלית עם פופו',
        short_name: 'פופו',
        description: 'לומדים אנגלית בכיף – לילדים דוברי עברית',
        lang: 'he',
        dir: 'rtl',
        theme_color: '#8b5cf6',
        background_color: '#fef9ef',
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  test: { environment: 'node' },
});
