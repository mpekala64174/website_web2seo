// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { remarkAsciiHeadingIds } from './src/plugins/remark-ascii-heading-ids.mjs';

export const SITE = 'https://web2seo.pl';

export default defineConfig({
  site: SITE,
  output: 'static',
  // Stary WordPress serwował URL-e z ukośnikiem na końcu. Zachowujemy to
  // 1:1 razem z `format: 'directory'`, żeby nie stracić żadnego adresu.
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  prefetch: false,
  integrations: [
    mdx(),
    sitemap({
      i18n: { defaultLocale: 'pl', locales: { pl: 'pl-PL' } },
      filter: (page) => !page.includes('/404'),
      changefreq: 'weekly',
    }),
  ],
  markdown: {
    // Ustawia identyfikatory nagłówków zanim zrobi to Astro — dzięki temu
    // kotwice zostają w formacie ASCII, tak jak w starym spisie treści.
    remarkPlugins: [remarkAsciiHeadingIds],
  },
  image: {
    responsiveStyles: true,
    layout: 'constrained',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
