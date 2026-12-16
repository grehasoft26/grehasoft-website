import { postCategories } from './internal-href';
import { decodeEntities } from './seo';

export const RELATED_FALLBACK_IMAGE = '/images/og-default.jpg';

export interface BlogFeaturedImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * Computes estimated reading time in minutes from WordPress HTML content (minimum 1 min).
 */
export function calculateReadingTimeMinutes(html: string): number {
  const plainText = decodeEntities(String(html || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  if (!plainText) return 1;
  const wordCount = plainText.split(' ').length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

/**
 * Formats an ISO/WordPress publication date into a readable string (e.g., "August 26, 2024").
 */
export function formatPublishedDate(dateInput?: string | null): string {
  if (!dateInput) return '';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

/**
 * Extracts the WordPress featured image with dimensions and alt text, or null when missing.
 */
export function extractFeaturedImage(post: any): BlogFeaturedImage | null {
  const media = post?._embedded?.['wp:featuredmedia']?.[0];
  const url = typeof media?.source_url === 'string' ? media.source_url.trim() : '';
  if (!url) return null;

  const rawW = Number(media?.media_details?.width);
  const rawH = Number(media?.media_details?.height);
  const width = Number.isFinite(rawW) && rawW > 0 ? rawW : 1200;
  const height = Number.isFinite(rawH) && rawH > 0 ? rawH : 720;

  const alt =
    (typeof media?.alt_text === 'string' ? media.alt_text.trim() : '') ||
    decodeEntities(post?.title?.rendered || '').trim();

  return { url, alt, width, height };
}

/**
 * Selects up to `limit` related published posts, excluding the active post and preferring
 * posts that share at least one category with it.
 */
export function selectRelatedPosts(allPosts: readonly any[], currentPost: any, limit: number = 3): any[] {
  const candidates = (allPosts || []).filter(
    (item) => item && item.id !== currentPost?.id && item.slug !== currentPost?.slug,
  );
  if (candidates.length <= limit) return candidates;

  const currentCatSlugs = new Set(postCategories(currentPost).map((c) => c.slug));
  const sameCategory = candidates.filter((item) =>
    postCategories(item).some((c) => currentCatSlugs.has(c.slug)),
  );
  const others = candidates.filter(
    (item) => !postCategories(item).some((c) => currentCatSlugs.has(c.slug)),
  );

  return [...sameCategory, ...others].slice(0, limit);
}
