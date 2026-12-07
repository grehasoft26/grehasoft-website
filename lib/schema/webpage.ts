import type { JsonLdNode } from './serialize';
import { WEBSITE_ID } from './website';

/** `@id` of a page's WebPage node: `<canonical URL>#webpage` (the form the preview graphs already use). */
export const webPageId = (pageUrl: string) => `${pageUrl}#webpage`;

export interface WebPageOptions {
  /** The page's canonical URL. */
  url: string;
  name?: string;
  description?: string;
  /** `@id` of the page's BreadcrumbList. */
  breadcrumbId?: string;
  /** `@id` of the page's main entity (e.g. its Service). */
  mainEntityId?: string;
  /** A WebPage subtype such as CollectionPage. */
  type?: string;
}

/**
 * The WebPage node of a page, part of the sitewide WebSite. Nodes that describe the page (`mainEntityOfPage`,
 * `isPartOf`) reference it by `webPageId(url)`, so those references resolve on the page.
 */
export function webPageNode({ url, name, description, breadcrumbId, mainEntityId, type = 'WebPage' }: WebPageOptions): JsonLdNode {
  return {
    '@type': type,
    '@id': webPageId(url),
    url,
    ...(name ? { name } : {}),
    ...(description ? { description } : {}),
    isPartOf: { '@id': WEBSITE_ID },
    ...(breadcrumbId ? { breadcrumb: { '@id': breadcrumbId } } : {}),
    ...(mainEntityId ? { mainEntity: { '@id': mainEntityId } } : {}),
  };
}
