import { parseServiceSectionsJson } from './adapters';
import type { ServiceSection } from './types';

const DEFAULT_WP_API_BASE = 'https://cms.grehasoft.com';
const DEFAULT_REVALIDATE_SECONDS = 300;
const DEFAULT_TIMEOUT_MS = 10_000;

export interface WordPressFeaturedMedia {
  id?: number;
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface WordPressServiceSectionsRecord {
  id: number;
  slug: string;
  featured_media?: number;
  acf?: {
    layout_type?: string;
    service_sections_json?: unknown;
    [key: string]: unknown;
  };
  _embedded?: {
    'wp:featuredmedia'?: Array<{
      id?: number;
      source_url?: string;
      alt_text?: string;
      media_details?: {
        width?: number;
        height?: number;
      };
    }>;
    [key: string]: unknown;
  };
}

export interface FlexibleSectionsResult {
  source: 'wordpress' | 'error';
  sections: ServiceSection[];
  issues: string[];
  serviceId?: number;
  slug?: string;
  layoutType?: string;
  featuredMedia?: WordPressFeaturedMedia;
  seoCaseStudies?: Record<string, unknown>;
  error?: string;
}

export interface FetchServiceSectionsOptions {
  baseUrl?: string;
  revalidate?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  includeFeaturedMedia?: boolean;
}

/**
 * Extract the WordPress Featured Image (`_embedded['wp:featuredmedia'][0]`) from a service record.
 * Returns undefined when no valid featured media URL is present.
 */
export function extractFeaturedMediaFromRecord(
  record: WordPressServiceSectionsRecord | null | undefined
): WordPressFeaturedMedia | undefined {
  const media = record?._embedded?.['wp:featuredmedia']?.[0];
  if (!media || typeof media !== 'object') return undefined;
  const url = typeof media.source_url === 'string' ? media.source_url.trim() : '';
  if (!url) return undefined;
  const id = typeof media.id === 'number' && media.id > 0
    ? media.id
    : typeof record?.featured_media === 'number' && record.featured_media > 0
      ? record.featured_media
      : undefined;
  const alt = typeof media.alt_text === 'string' ? media.alt_text.trim() : '';
  const width = Number(media.media_details?.width) || undefined;
  const height = Number(media.media_details?.height) || undefined;
  return {
    ...(id ? { id } : {}),
    url,
    alt,
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
  };
}

function getWordPressApiBase(override?: string): string {
  const base = override || process.env.NEXT_PUBLIC_WORDPRESS_API_URL || DEFAULT_WP_API_BASE;
  return base.replace(/\/$/, '');
}

/**
 * Extract and parse `acf.service_sections_json` from a WordPress service record using the
 * shared `parseServiceSectionsJson` adapter. Never throws and never falls back to another service's data.
 */
export function resolveServiceSectionsFromRecord(
  record: WordPressServiceSectionsRecord | null | undefined
): FlexibleSectionsResult {
  if (!record || typeof record !== 'object') {
    return {
      source: 'error',
      sections: [],
      issues: [],
      error: 'WordPress service record is missing or empty.',
    };
  }

  const acf = record.acf;
  const rawJson = acf && typeof acf === 'object' ? acf.service_sections_json : undefined;
  const layoutType = typeof acf?.layout_type === 'string' ? acf.layout_type : undefined;

  if (rawJson === undefined || rawJson === null || (typeof rawJson === 'string' && !rawJson.trim())) {
    return {
      source: 'error',
      sections: [],
      issues: [],
      serviceId: record.id,
      slug: record.slug,
      layoutType,
      error: 'WordPress service record does not contain service_sections_json data.',
    };
  }

  const { sections, issues } = parseServiceSectionsJson(rawJson);

  if (sections.length === 0) {
    return {
      source: 'error',
      sections: [],
      issues,
      serviceId: record.id,
      slug: record.slug,
      layoutType,
      error: issues[0] || 'No valid flexible sections could be parsed from service_sections_json.',
    };
  }

  const dm = acf && typeof acf === 'object' ? (acf as Record<string, unknown>).digital_marketing : undefined;
  const rawCaseStudies =
    dm && typeof dm === 'object' ? (dm as Record<string, unknown>).seo_case_studies : undefined;
  const seoCaseStudies =
    rawCaseStudies && typeof rawCaseStudies === 'object' && !Array.isArray(rawCaseStudies)
      ? (rawCaseStudies as Record<string, unknown>)
      : undefined;

  const featuredMedia = extractFeaturedMediaFromRecord(record);

  return {
    source: 'wordpress',
    sections,
    issues,
    serviceId: record.id,
    slug: record.slug,
    layoutType,
    ...(featuredMedia ? { featuredMedia } : {}),
    ...(seoCaseStudies ? { seoCaseStudies } : {}),
  };
}

/**
 * Server-side fetch of a single WordPress service record's flexible sections via REST API:
 * `GET /wp-json/wp/v2/services/{id}?_fields=id,slug,acf`
 *
 * Returns only typed section data and status metadata so unnecessary WordPress response fields
 * are never passed to client components.
 */
export async function fetchWordPressServiceSectionsById(
  serviceId: number,
  options: FetchServiceSectionsOptions = {}
): Promise<FlexibleSectionsResult> {
  const baseUrl = getWordPressApiBase(options.baseUrl);
  const query = options.includeFeaturedMedia
    ? '_fields=id,slug,featured_media,acf,_links,_embedded&_embed=wp:featuredmedia'
    : '_fields=id,slug,acf';
  const url = `${baseUrl}/wp-json/wp/v2/services/${encodeURIComponent(String(serviceId))}?${query}`;
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const revalidate = options.revalidate ?? DEFAULT_REVALIDATE_SECONDS;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchFn(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Next.js-Server',
      },
      signal: controller.signal,
      next: { revalidate },
    } as RequestInit);

    if (!res.ok) {
      return {
        source: 'error',
        sections: [],
        issues: [],
        serviceId,
        error: `WordPress API returned HTTP ${res.status} for service ${serviceId}.`,
      };
    }

    let payload: unknown;
    try {
      payload = await res.json();
    } catch {
      return {
        source: 'error',
        sections: [],
        issues: [],
        serviceId,
        error: `WordPress API returned invalid JSON for service ${serviceId}.`,
      };
    }

    return resolveServiceSectionsFromRecord(payload as WordPressServiceSectionsRecord);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      source: 'error',
      sections: [],
      issues: [],
      serviceId,
      error: `Failed to fetch WordPress service ${serviceId}: ${message}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Safe routing helper for future `app/[slug]/page.tsx` flexible-template cutover.
 * Only activates flexible rendering when `acf.layout_type === 'flexible'` AND valid sections exist;
 * otherwise callers safely fall back to the existing legacy template.
 */
export function resolveFlexibleLayoutForService(
  service: WordPressServiceSectionsRecord | null | undefined
): { useFlexible: boolean; sections: ServiceSection[]; issues: string[]; featuredMedia?: WordPressFeaturedMedia } {
  if (service?.acf?.layout_type !== 'flexible') {
    return { useFlexible: false, sections: [], issues: [] };
  }
  const { sections, issues } = parseServiceSectionsJson(service.acf.service_sections_json);
  if (sections.length === 0) {
    return { useFlexible: false, sections: [], issues };
  }
  const featuredMedia = extractFeaturedMediaFromRecord(service);
  return { useFlexible: true, sections, issues, ...(featuredMedia ? { featuredMedia } : {}) };
}
