// Retry policy for attachment images hosted on imgbb.
//
// imgbb answers a failure (missing file, "service unavailable" when it can't
// fetch a file quickly) with an image of its own: a blue 180×180 card, sent
// with an error status but no CORS or cache headers. Browsers render that
// card as a successful load, so the app never notices; a page refresh fixes
// it because nothing was cached. This module decides when an image should be
// fetched again and how. It is pure (no React, no DOM) so both apps share it.

const PLACEHOLDER_HOST = "i.ibb.co";
const PLACEHOLDER_SIZE = 180;

/** Waits before retry 1, 2, 3. imgbb's outages usually clear within a minute or two. */
export const RETRY_DELAYS_MS = [2_000, 8_000, 30_000] as const;

/**
 * True when a loaded image is imgbb's error card rather than the real file.
 * A genuine 180×180 upload would be misread, retried, then shown as
 * unavailable with a manual retry; screenshots and photos are never that size.
 */
export function isHostPlaceholder(url: string, width: number, height: number): boolean {
  if (width !== PLACEHOLDER_SIZE || height !== PLACEHOLDER_SIZE) return false;
  try {
    return new URL(url).host === PLACEHOLDER_HOST;
  } catch {
    return false;
  }
}

/** The URL to request on a given attempt; later attempts bypass any cached copy. */
export function retryUrl(url: string, attempt: number): string {
  if (attempt === 0) return url;
  return `${url}${url.includes("?") ? "&" : "?"}retry=${attempt}`;
}

/** How long to wait after attempt `attempt` failed, or null to give up. */
export function retryDelayMs(attempt: number): number | null {
  return RETRY_DELAYS_MS[attempt] ?? null;
}
