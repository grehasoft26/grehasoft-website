import type { Metadata } from 'next';

const DEFAULT_SITE_URL = 'https://grehasoft.com';
const PRODUCTION_SITE_HOSTS = new Set(['grehasoft.com', 'www.grehasoft.com']);

/** Robots policy for the public frontend; indexing is enabled only by an exact build-time opt-in. */
export function getRobotsMetadata(
  options: { noindex?: boolean } = {},
): NonNullable<Metadata['robots']> {
  const index = !options.noindex && process.env.SEO_INDEXING === 'on';
  return { index, follow: index };
}

// Hosts that must never become canonical or social-sharing URLs: the WordPress
// CMS and the temporary Hostinger staging/preview domains.
const BLOCKED_SITE_HOSTS = [/^cms\./i, /\.hostingersite\.com$/i];

/** Accepts only the confirmed production hosts and always returns the canonical apex origin. */
export function resolveSiteUrl(value: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const configured = value?.trim();
  if (!configured) return DEFAULT_SITE_URL;

  try {
    const url = new URL(configured);
    const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || !PRODUCTION_SITE_HOSTS.has(hostname)) {
      console.warn(`[SEO] Ignoring NEXT_PUBLIC_SITE_URL "${configured}"; using ${DEFAULT_SITE_URL}.`);
      return DEFAULT_SITE_URL;
    }
    return DEFAULT_SITE_URL;
  } catch {
    console.warn(`[SEO] Invalid NEXT_PUBLIC_SITE_URL "${configured}"; using ${DEFAULT_SITE_URL}.`);
    return DEFAULT_SITE_URL;
  }
}

/** Production origin used for every canonical, og:url, sitemap and JSON-LD URL. No trailing slash. */
export const SITE_URL = resolveSiteUrl();

/**
 * Normalizes a route path the way the site serves it: no query or hash,
 * single slashes, lowercase, and no trailing slash (except the homepage).
 */
export function canonicalPath(path: string): string {
  const pathname = (path || '/').split(/[?#]/)[0];
  return `/${pathname.split('/').filter(Boolean).join('/')}`.toLowerCase();
}

/** Absolute production URL for a route path. */
export function absoluteUrl(path: string = '/'): string {
  const normalized = canonicalPath(path);
  return normalized === '/' ? `${SITE_URL}/` : `${SITE_URL}${normalized}`;
}

/**
 * Returns true if `candidate` is a valid absolute HTTPS canonical URL on `SITE_URL`
 * (no CMS/staging host, no `/services/` CPT path leak, no query/hash, exact canonical formatting).
 */
function validateServiceCanonicalCandidate(candidate: string): { valid: boolean; reason?: string } {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: `non-HTTPS URL "${candidate}"` };
    }
    if (BLOCKED_SITE_HOSTS.some((host) => host.test(parsed.hostname)) || parsed.origin !== SITE_URL) {
      return { valid: false, reason: `off-origin URL "${candidate}"` };
    }
    if (parsed.search || parsed.hash) {
      return { valid: false, reason: `URL with query/hash "${candidate}"` };
    }
    if (/^\/services\/.+/i.test(parsed.pathname)) {
      return { valid: false, reason: `CMS /services/ path "${candidate}"` };
    }
    const expectedNormalized = absoluteUrl(parsed.pathname);
    if (candidate !== expectedNormalized) {
      return { valid: false, reason: `non-canonical formatting "${candidate}" (expected "${expectedNormalized}")` };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: `malformed URL "${candidate}"` };
  }
}

/**
 * Safely reads a WordPress Yoast canonical URL from a WP/NestJS page or service object
 * in priority order:
 *   1. `yoast_canonical` (read-only REST field on `services` CPT)
 *   2. `meta._yoast_wpseo_canonical`
 *   3. `yoast_head_json.canonical`
 *
 * Returns the first valid production canonical URL when one exists, or the first non-empty
 * candidate so `resolveServiceCanonicalUrl` logs a diagnostic and falls back to Next.js.
 * Never throws on null/malformed input.
 */
export function readWordPressCanonical(wpRecord: unknown): string | undefined {
  if (!wpRecord || typeof wpRecord !== 'object') return undefined;
  const rec = wpRecord as Record<string, unknown>;
  const meta = rec.meta && typeof rec.meta === 'object' ? (rec.meta as Record<string, unknown>) : null;
  const yoast =
    rec.yoast_head_json && typeof rec.yoast_head_json === 'object'
      ? (rec.yoast_head_json as Record<string, unknown>)
      : null;

  const candidates = [rec.yoast_canonical, meta?._yoast_wpseo_canonical, yoast?.canonical]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim());

  if (candidates.length === 0) return undefined;
  const firstValid = candidates.find((c) => validateServiceCanonicalCandidate(c).valid);
  return firstValid ?? candidates[0];
}

/**
 * WordPress-first canonical URL resolver for Service pages.
 *
 * Uses the WordPress Yoast canonical URL ONLY when it is a valid absolute HTTPS URL on the
 * approved public production origin (`SITE_URL`), without query/hash, trailing-slash mismatch,
 * or CMS host/CPT path leaks (`cms.grehasoft.com`, `/services/<slug>`). Otherwise logs a
 * server-side diagnostic and falls back to the Next.js route canonical `absoluteUrl(fallbackPath)`.
 */
export function resolveServiceCanonicalUrl(
  wpCanonical: unknown,
  fallbackPath: string,
  source = 'service',
): string {
  const fallback = absoluteUrl(fallbackPath);
  if (typeof wpCanonical !== 'string' || !wpCanonical.trim()) {
    return fallback;
  }

  const candidate = wpCanonical.trim();
  const check = validateServiceCanonicalCandidate(candidate);
  if (!check.valid) {
    console.warn(`[SEO] ${source}: ignoring WordPress canonical (${check.reason}); using ${fallback}.`);
    return fallback;
  }
  return candidate;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

/** Decodes the HTML entities WordPress puts in rendered titles and excerpts. */
export function decodeEntities(text: string): string {
  return (text || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Plain-text summary of an HTML fragment, cut at a word boundary. */
export function plainTextExcerpt(html: string, maxLength = 160): string {
  const text = decodeEntities((html || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
}

interface YoastImage {
  url?: string;
  width?: number;
  height?: number;
}

interface PageSeoOptions {
  /** Route path of the page; becomes the fallback canonical and og:url. */
  path: string;
  /** yoast_head_json of the WordPress object, when there is one. */
  yoast?: any;
  /**
   * Optional WordPress canonical URL (e.g. from `_yoast_wpseo_canonical` or `yoast_head_json.canonical`)
   * for Service pages. When provided and valid, it takes priority over `absoluteUrl(path)`.
   * Non-Service pages omit this option and preserve their existing canonical behavior.
   */
  wpCanonical?: unknown;
  /** Diagnostic label for server-side logs when `wpCanonical` is rejected. */
  canonicalSource?: string;
  fallbackTitle?: string;
  fallbackDescription?: string;
  /** Open Graph title when it differs from the page title and Yoast has none. */
  fallbackOgTitle?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

export const DEFAULT_OG_IMAGE = {
  url: absoluteUrl('/images/og-default.jpg'),
  width: 1200,
  height: 630,
};

/**
 * Builds page metadata from Yoast fields. Yoast keeps ownership of titles,
 * descriptions and images; when Yoast has no valid og_image, falls back to the
 * branded default OG image. Canonical and og:url are always generated on the
 * production domain. Robots directives are deliberately not set here.
 */
export function buildPageMetadata({
  path,
  yoast,
  wpCanonical,
  canonicalSource,
  fallbackTitle,
  fallbackDescription,
  fallbackOgTitle,
  type = 'website',
  publishedTime,
  modifiedTime,
}: PageSeoOptions): Metadata {
  const url =
    wpCanonical !== undefined
      ? resolveServiceCanonicalUrl(wpCanonical, path, canonicalSource ?? path)
      : absoluteUrl(path);
  const title = text(yoast?.title) ?? text(fallbackTitle);
  const description = text(yoast?.description) ?? text(fallbackDescription);
  const yoastImages = (Array.isArray(yoast?.og_image) ? (yoast.og_image as YoastImage[]) : [])
    .filter((img) => text(img?.url))
    .map((img) => ({ url: img.url as string, width: img.width, height: img.height }));
  const images = yoastImages.length ? yoastImages : [DEFAULT_OG_IMAGE];

  const ogTitle = text(yoast?.og_title) ?? text(fallbackOgTitle) ?? title;
  const ogDescription = text(yoast?.og_description) ?? description;
  const twitterTitle = text(yoast?.twitter_title) ?? ogTitle;
  const twitterDescription = text(yoast?.twitter_description) ?? ogDescription;

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      ...(ogTitle ? { title: ogTitle } : {}),
      ...(ogDescription ? { description: ogDescription } : {}),
      images,
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
      ...(type === 'article' && modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      ...(twitterTitle ? { title: twitterTitle } : {}),
      ...(twitterDescription ? { description: twitterDescription } : {}),
      images: images.map((img) => img.url),
    },
  };
}

/**
 * Clears URL metadata inherited from a parent layout, for child routes that
 * must not claim the parent's canonical or og:url.
 */
export const CLEAR_INHERITED_URL_METADATA: Metadata = {
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** BreadcrumbList JSON-LD with production URLs; consecutive duplicate URLs are collapsed. */
export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const unique = items.filter(
    (item, index) => index === 0 || canonicalPath(item.path) !== canonicalPath(items[index - 1].path)
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: unique.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: decodeEntities(item.name).trim(),
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * The page's BreadcrumbList with a stable `@id` (`<current page URL>#breadcrumb`, the page being the last item), so
 * other nodes (e.g. an ACF WebPage's `breadcrumb`) can reference the one visible trail instead of repeating one.
 */
export function buildPageBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const list = buildBreadcrumbJsonLd(items);
  const last = list.itemListElement[list.itemListElement.length - 1];
  return last ? { ...list, '@id': `${last.item}#breadcrumb` } : list;
}

/** Serializes JSON-LD for a script tag (script-safe escaping). Kept here for existing imports; see lib/schema. */
export { serializeJsonLd } from './schema/serialize';
