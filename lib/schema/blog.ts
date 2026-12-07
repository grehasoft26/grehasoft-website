import { absoluteUrl, decodeEntities, plainTextExcerpt } from '../seo';
import { ORGANIZATION_ID } from './organization';
import type { JsonLdNode } from './serialize';

/** Hosts a blog image may come from: the site and the WordPress media host. */
const IMAGE_HOSTS = new Set(['grehasoft.com', 'cms.grehasoft.com']);

const imageUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && IMAGE_HOSTS.has(url.hostname) ? url.href : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The post's representative image, from WordPress only: its featured image, else the Yoast Open Graph image, else the
 * first image in its content. Undefined when the post has none (nothing is invented).
 */
export function blogPostImage(post: any): string | undefined {
  const firstContentImage = String(post?.content?.rendered ?? '').match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
  return (
    imageUrl(post?._embedded?.['wp:featuredmedia']?.[0]?.source_url) ??
    imageUrl(post?.yoast_head_json?.og_image?.[0]?.url) ??
    imageUrl(firstContentImage)
  );
}

/**
 * BlogPosting for a post at `path`. Author and publisher reference the sitewide Organization (`#organization`),
 * which carries the name, URL and logo: posts are published from the company's own WordPress account.
 */
export function blogPostingJsonLd(post: any, path: string): JsonLdNode {
  const url = absoluteUrl(path);
  const image = blogPostImage(post);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: decodeEntities(post?.title?.rendered || ''),
    ...(post?.excerpt?.rendered ? { description: plainTextExcerpt(post.excerpt.rendered, 300) } : {}),
    ...(image ? { image } : {}),
    ...(post?.date_gmt ? { datePublished: `${post.date_gmt}Z` } : {}),
    ...(post?.modified_gmt ? { dateModified: `${post.modified_gmt}Z` } : {}),
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
  };
}
