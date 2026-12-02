import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  // `static` keeps the homepage (and other non-article routes) prerendered at
  // build time. Article routes opt out via `export const prerender = false`
  // so their content is fetched from Strapi at request time and a CMS edit
  // is visible immediately, without waiting for a redeploy.
  output: 'static',
  adapter: vercel(),
  server: {
    port: 4321,
    host: true
  }
});
