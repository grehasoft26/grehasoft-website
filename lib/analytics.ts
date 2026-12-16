const GA4_ID_PATTERN = /^G-[A-Z0-9]+$/i;

/**
 * Validates and normalizes a GA4 Measurement ID (e.g. `G-6YSQ6LWMXJ`).
 * Rejects empty strings, GTM container IDs (`GTM-...`), and malformed values.
 */
export function normalizeGaMeasurementId(raw: string | undefined | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || !GA4_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed.toUpperCase();
}

/**
 * Builds the `gtag.js` script URL for a validated GA4 Measurement ID.
 */
export function buildGtagScriptUrl(measurementId: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
}

/**
 * Builds the canonical path + query string tracked for an App Router navigation.
 */
export function buildPagePath(pathname: string, search: string): string {
  const cleanPathname = pathname || '/';
  const cleanSearch = search.replace(/^\?/, '');
  return cleanSearch ? `${cleanPathname}?${cleanSearch}` : cleanPathname;
}

/**
 * Determines whether a route/query observation should send a manual `page_view` event.
 * Returns `shouldSend: false` on initial mount because `gtag('config', gaId)` handles
 * the initial load automatically, and on duplicate/unchanged URLs.
 */
export function resolveNextTrackedPageView(
  previousPath: string | null,
  pathname: string,
  search: string,
): { nextPath: string; shouldSend: boolean } {
  const nextPath = buildPagePath(pathname, search);
  if (previousPath === null || previousPath === nextPath) {
    return { nextPath, shouldSend: false };
  }
  return { nextPath, shouldSend: true };
}

/**
 * Builds the inline GA4 bootstrap script.
 * Keeps default `gtag('config', id)` initial pageview enabled so initial load tracking
 * executes once in deterministic `js -> config` order regardless of hydration timing.
 */
export function buildGaInitScript(measurementId: string): string {
  const idLiteral = JSON.stringify(measurementId);
  return [
    'window.dataLayer = window.dataLayer || [];',
    'function gtag(){window.dataLayer.push(arguments);}',
    'window.gtag = window.gtag || gtag;',
    "window.gtag('js', new Date());",
    `window.gtag('config', ${idLiteral});`,
  ].join('\n');
}
