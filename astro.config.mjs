import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  // `static` keeps the homepage (and other non-article routes) prerendered at
  // build time. Article routes opt out via `export const prerender = false`
  // so their content is fetched from Strapi at request time and a CMS edit
  // is visible immediately, without waiting for a redeploy.
  output: 'static',
  adapter: vercel({
    webAnalytics: { enabled: true }
  }),
  vite: {
    ssr: {
      // Bundle sanitize-html and its transitive dependencies into the server
      // build so Vercel's CJS loader never hits ERR_REQUIRE_ESM (htmlparser2,
      // nanoid) or dynamic require() on unbundled CJS packages at runtime.
      noExternal: [
        'sanitize-html',
        'htmlparser2',
        'escape-string-regexp',
        'is-plain-object',
        'parse-srcset',
        'postcss',
        'nanoid',
        'picocolors',
        'source-map-js',
        'launder',
        'dayjs',
        'domhandler',
        'domutils',
        'domelementtype',
        'dom-serializer',
        'entities',
      ],
    },
  },
  server: {
    port: 4321,
    host: true
  }
});
