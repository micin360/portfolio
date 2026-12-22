// @ts-check
import { defineConfig } from 'astro/config';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://micin360.github.io',
  base: '/portfolio',
  trailingSlash: 'always',
  output: 'static',
  i18n: {
    defaultLocale: 'cs',
    locales: ['cs', 'en'],
    routing: {
      // čeština bez prefixu (/portfolio/), angličtina pod /portfolio/en/
      prefixDefaultLocale: false,
    },
  },
  vite: {
    build: {
      // three.js (~590 kB) a model-viewer (~440 kB) se načítají líně jen tam,
      // kde jsou potřeba – výchozí varování na 500 kB je tu zbytečné.
      chunkSizeWarningLimit: 700,
    },
  },
});
