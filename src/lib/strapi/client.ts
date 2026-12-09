import type { StrapiCollectionResponse, StrapiResult, StrapiError } from './types';

/**
 * Upper bound for a single CMS request. A build must not hang indefinitely
 * when Strapi is slow or unreachable.
 */
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Returns the configured Strapi CMS base URL.
 *
 * `process.env` is read FIRST and takes precedence. Article pages are rendered
 * on demand, so this value is needed at request time; a Vercel runtime
 * variable must win over anything baked into the bundle at build time.
 *
 * `import.meta.env` is the fallback for plain Node contexts (for example, the
 * test runner), where `import.meta.env` may be undefined. Optional chaining is
 * required so this module can be imported outside Astro.
 *
 * Defaults to http://localhost:1337 if STRAPI_URL is unset.
 */
export function getStrapiUrl(): string {
  const astroEnv = import.meta.env as Record<string, string | undefined> | undefined;
  const url =
    process.env.STRAPI_URL?.trim() ||
    astroEnv?.STRAPI_URL?.trim() ||
    'http://localhost:1337';
  return url.replace(/\/+$/, '');
}

/**
 * Server-side Strapi fetch client.
 * Strictly used during Astro build / static site generation.
 */
export async function fetchStrapiCollection<T>(
  endpoint: string,
  queryString: string = ''
): Promise<StrapiResult<T[]>> {
  const baseUrl = getStrapiUrl();
  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}${queryString ? `?${queryString}` : ''}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status} ${response.statusText}`;
      try {
        const errorJson = await response.json();
        if (errorJson?.error?.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Fallback to HTTP status text
      }

      return {
        success: false,
        error: {
          kind: 'http_error',
          status: response.status,
          message: `Strapi API error at ${endpoint}: ${errorMessage}`,
          endpoint,
        },
      };
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch (parseError) {
      return {
        success: false,
        error: {
          kind: 'malformed_response',
          status: response.status,
          message: `Malformed JSON received from Strapi at ${endpoint}.`,
          endpoint,
        },
      };
    }

    const payload = json as StrapiCollectionResponse<T>;
    if (!payload || !Array.isArray(payload.data)) {
      return {
        success: false,
        error: {
          kind: 'malformed_response',
          status: response.status,
          message: `Unexpected payload envelope from Strapi at ${endpoint}: expected data array.`,
          endpoint,
        },
      };
    }

    return {
      success: true,
      data: payload.data,
      meta: payload.meta,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const timedOut = err instanceof Error && err.name === 'TimeoutError';
    return {
      success: false,
      error: {
        kind: 'connection_failed',
        message: timedOut
          ? `Timed out after ${REQUEST_TIMEOUT_MS}ms requesting Strapi at ${baseUrl}. Ensure the Charizard backend is running and responding.`
          : `Unable to connect to Strapi at ${baseUrl}. Ensure the Charizard backend is running. (${message})`,
        endpoint,
      },
    };
  }
}
