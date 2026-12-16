import { postPath } from './internal-href';
import { decodeEntities, plainTextExcerpt } from './seo';

export const RECENT_ARTICLE_FALLBACK_IMAGE = '/images/og-default.jpg';

export interface RecentArticleCardItem {
  id: number | string;
  slug: string;
  href: string;
  title: string;
  description: string;
  author: string;
  date: string;
  image: string;
  imageAlt: string;
}

/**
 * Formats a WordPress publication timestamp using the blog index's "DD MMM YYYY" format.
 */
function formatCardDate(dateInput?: string | null): string {
  if (!dateInput) return 'June 2026';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return 'June 2026';
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Prepares all published blog posts after the Featured post (`posts[0]`) for the
 * "Our Recent Articles" carousel, excluding the Featured post and deduplicating by ID/slug.
 */
export function prepareRecentArticles(posts: readonly any[]): RecentArticleCardItem[] {
  if (!Array.isArray(posts) || posts.length <= 1) return [];

  const featured = posts[0];
  const featuredId = featured?.id;
  const featuredSlug = featured?.slug;
  const seenKeys = new Set<string>();
  const items: RecentArticleCardItem[] = [];

  for (const post of posts.slice(1)) {
    if (!post?.slug) continue;
    if (post.status && post.status !== 'publish') continue;
    if ((featuredId !== undefined && post.id === featuredId) || post.slug === featuredSlug) {
      continue;
    }

    const dedupeKey = `${post.id ?? ''}::${post.slug}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const media = post._embedded?.['wp:featuredmedia']?.[0];
    const imageUrl =
      typeof media?.source_url === 'string' && media.source_url.trim().length > 0
        ? media.source_url.trim()
        : RECENT_ARTICLE_FALLBACK_IMAGE;
    const altText = typeof media?.alt_text === 'string' ? media.alt_text.trim() : '';

    items.push({
      id: post.id ?? post.slug,
      slug: post.slug,
      href: postPath(post),
      title: decodeEntities(post.title?.rendered || '') || 'Untitled Article',
      description: plainTextExcerpt(post.excerpt?.rendered || ''),
      author: decodeEntities(post._embedded?.author?.[0]?.name || '') || 'Admin',
      date: formatCardDate(post.date),
      image: imageUrl,
      imageAlt: altText,
    });
  }

  return items;
}
