import { RECENT_ARTICLE_FALLBACK_IMAGE } from './blog-recent';
import { postCategories, postPath, toInternalHref } from './internal-href';
import { decodeEntities, plainTextExcerpt } from './seo';

export const CATEGORY_PAGE_SIZE = 6;

export interface BlogCategoryOption {
  id: number;
  name: string;
  slug: string;
}

export interface CategoryCardViewModel {
  id: number | string;
  slug: string;
  href: string;
  title: string;
  excerpt: string;
  categories: string[];
  image: string;
  imageAlt: string;
}

export type PaginationToken = number | 'ellipsis';

/**
 * Formats a fallback title from a category slug before API categories resolve.
 */
export function formatCategoryTitleFromSlug(slug?: string): string {
  if (!slug || slug === 'all') return 'All Articles';
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => (word.toLowerCase() === 'seo' ? 'SEO' : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

/**
 * Normalizes a WordPress post record into safe props for a category archive card.
 */
export function buildCategoryCardData(post: any): CategoryCardViewModel {
  const media = post?._embedded?.['wp:featuredmedia']?.[0];
  const rawImage = typeof media?.source_url === 'string' ? media.source_url.trim() : '';
  const image = rawImage || RECENT_ARTICLE_FALLBACK_IMAGE;

  const title = decodeEntities(post?.title?.rendered || '').replace(/\s+/g, ' ').trim() || 'Grehasoft blog article';
  const rawAlt = typeof media?.alt_text === 'string' ? decodeEntities(media.alt_text).trim() : '';
  const imageAlt = rawAlt || title;

  const categories = postCategories(post).map((c) => decodeEntities(c.name || c.slug).trim()).filter(Boolean);
  const excerpt = plainTextExcerpt(post?.excerpt?.rendered || '');
  const href = toInternalHref(postPath(post));

  return {
    id: post?.id ?? post?.slug ?? title,
    slug: post?.slug || '',
    href,
    title,
    excerpt,
    categories,
    image,
    imageAlt,
  };
}

/**
 * Builds compact pagination numbers with ellipsis for larger result sets.
 */
export function buildPaginationItems(currentPage: number, totalPages: number): PaginationToken[] {
  if (totalPages <= 1) return totalPages === 1 ? [1] : [];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  const pages = new Set<number>([1, totalPages, safeCurrent - 1, safeCurrent, safeCurrent + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const items: PaginationToken[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push('ellipsis');
    }
    items.push(sorted[i]);
  }
  return items;
}

/**
 * Resolves which category ID parameter to send to `/posts` given the active filter chip.
 */
export function resolveCategoryFilterIds(
  selectedSlug: string,
  categories: readonly BlogCategoryOption[],
): { categoryIdsParam: string; hasMatch: boolean } {
  if (!selectedSlug || selectedSlug === 'all') {
    return { categoryIdsParam: '', hasMatch: true };
  }

  const normalized = selectedSlug.toLowerCase();
  const match = categories.find((c) => c.slug.toLowerCase() === normalized);
  if (!match) {
    return { categoryIdsParam: '', hasMatch: false };
  }
  return { categoryIdsParam: String(match.id), hasMatch: true };
}
