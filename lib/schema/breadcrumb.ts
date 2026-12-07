import { toInternalHref } from '../internal-href';
import { buildBreadcrumbJsonLd, canonicalPath, decodeEntities, type BreadcrumbItem } from '../seo';
import type { ServiceHeroSection, ServiceSection } from '../service-sections/types';
import { hasType, mapGraphNodes } from './graph';
import type { JsonLdDocument, JsonLdNode } from './serialize';

/**
 * BreadcrumbList of a flexible service page, mirroring the breadcrumb its hero shows (the `breadcrumb` of the
 * `service_hero` section, e.g. Home › Services › SEO), so the markup matches the visible trail.
 *
 * The last item is always the page itself (`pagePath`). Items whose link is not a site path are left out. With no
 * hero breadcrumb the trail is Home › `fallbackName`. Returns null when not even that can be built.
 */
export function serviceBreadcrumbJsonLd(
  sections: readonly ServiceSection[],
  pagePath: string,
  fallbackName?: string,
): JsonLdNode | null {
  const hero = sections.find((s): s is ServiceHeroSection => s.layout === 'service_hero');
  const links = hero?.breadcrumb ?? [];
  const path = canonicalPath(pagePath);

  let items: BreadcrumbItem[] = links
    .map((link, i) => {
      const name = decodeEntities(link.label || '').trim();
      const href = i === links.length - 1 ? path : toInternalHref(link.href || '');
      return { name, path: href };
    })
    .filter((item) => item.name && item.path.startsWith('/'));

  if (items.length && canonicalPath(items[items.length - 1].path) !== path) items = [];
  if (items.length < 2) {
    const name = decodeEntities(fallbackName || '').trim();
    if (!name) return null;
    items = [{ name: 'Home', path: '/' }, { name, path }];
  }

  const list = buildBreadcrumbJsonLd(items);
  return { ...list, '@id': `${list.itemListElement[list.itemListElement.length - 1].item}#breadcrumb` };
}

/**
 * The JSON-LD documents of a flexible service page with its BreadcrumbList taken from the hero's visible breadcrumb
 * (`serviceBreadcrumbJsonLd`), used by production pages and their `-new` previews alike:
 *
 * - The documents already contain a BreadcrumbList (ACF schema or a hand-written preview graph): the first one is
 *   replaced by the hero trail, keeping its `@id` so references to it (e.g. `WebPage.breadcrumb`) still resolve;
 *   any further BreadcrumbList is removed, so there is exactly one.
 * - They contain none: the hero trail is added as its own document.
 * - No trail can be built (no hero breadcrumb and no `fallbackName`): the documents are returned unchanged.
 *
 * Every other node and property is kept as it is.
 */
export function withServiceBreadcrumb(
  docs: readonly (JsonLdDocument | null | undefined)[],
  sections: readonly ServiceSection[],
  pageUrl: string,
  fallbackName?: string,
): JsonLdDocument[] {
  const present = docs.filter((d): d is JsonLdDocument => Boolean(d));
  const trail = serviceBreadcrumbJsonLd(sections, new URL(pageUrl).pathname, fallbackName);
  if (!trail) return present;

  const { '@context': _context, ...trailNode } = trail;
  let replaced = false;
  const updated = present
    .map((doc) =>
      mapGraphNodes(doc, (node) => {
        if (!hasType(node, 'BreadcrumbList')) return node;
        if (replaced) return null;
        replaced = true;
        return {
          ...(node['@context'] ? { '@context': node['@context'] } : {}),
          ...trailNode,
          '@id': typeof node['@id'] === 'string' ? node['@id'] : trailNode['@id'],
        };
      }),
    )
    .filter((d): d is JsonLdDocument => d !== null);

  return replaced ? updated : [...updated, trail];
}
