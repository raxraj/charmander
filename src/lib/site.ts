/**
 * Public base URL used to build absolute canonical / Open Graph URLs.
 * Read at build time and at request time; not a secret and never fetched
 * from the browser.
 *
 * `process.env` takes precedence over `import.meta.env` for the same reason
 * as in the Strapi client: article pages render on demand, so a runtime
 * variable must win over a value inlined into the bundle at build time.
 */
export function getSiteUrl(): string {
  const astroEnv = import.meta.env as Record<string, string | undefined> | undefined;
  const url =
    process.env.SITE_URL?.trim() ||
    astroEnv?.SITE_URL?.trim() ||
    'http://localhost:4321';
  return url.replace(/\/+$/, '');
}
