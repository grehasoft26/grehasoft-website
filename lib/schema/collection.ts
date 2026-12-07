import { postCategories, postPath } from '../internal-href';
import { absoluteUrl, buildBreadcrumbJsonLd, decodeEntities, plainTextExcerpt } from '../seo';
import type { JsonLdNode } from './serialize';
import { webPageNode } from './webpage';

export interface BlogCategory {
  name: string;
  slug: string;
  description?: string;
}

/** The posts of a category (posts whose categories include it), in the order given (newest first from WordPress). */
export function postsInCategory(posts: readonly any[], slug: string): any[] {
  return posts.filter((post) => postCategories(post).some((c) => c.slug === slug));
}

/**
 * JSON-LD of a blog category page: a CollectionPage whose main entity is the ItemList of the category's posts, and
 * the BreadcrumbList Home › Blogs › {Category} the page shows.
 */
export function blogCategoryJsonLd(category: BlogCategory, posts: readonly any[]): JsonLdNode {
  const path = `/blogs/category/${category.slug}`;
  const url = absoluteUrl(path);
  const name = decodeEntities(category.name || '').trim() || category.slug;
  const description = category.description ? plainTextExcerpt(category.description, 300) : '';
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Blogs', path: '/blogs' },
    { name, path },
  ]);
  const { '@context': _context, ...breadcrumbNode } = breadcrumb;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        type: 'CollectionPage',
        url,
        name,
        ...(description ? { description } : {}),
        breadcrumbId: `${url}#breadcrumb`,
        ...(posts.length ? { mainEntityId: `${url}#itemlist` } : {}),
      }),
      ...(posts.length
        ? [
            {
              '@type': 'ItemList',
              '@id': `${url}#itemlist`,
              numberOfItems: posts.length,
              itemListElement: posts.map((post, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: absoluteUrl(postPath(post)),
                name: decodeEntities(post?.title?.rendered || '').trim(),
              })),
            },
          ]
        : []),
      { ...breadcrumbNode, '@id': `${url}#breadcrumb` },
    ],
  };
}
