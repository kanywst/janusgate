import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kanywst.github.io',
  base: '/janusgate',
  trailingSlash: 'always',
  // Small pieces of the Japanese font would otherwise be inlined into the stylesheet.
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', ja: 'ja' } } })],
});
