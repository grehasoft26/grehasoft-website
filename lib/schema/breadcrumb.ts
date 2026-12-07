import { toInternalHref } from '../internal-href';
import { absoluteUrl, buildBreadcrumbJsonLd, canonicalPath, decodeEntities, type BreadcrumbItem } from '../seo';
import type { ServiceHeroSection, ServiceSection } from '../service-sections/types';
import { hasType, mapGraphNodes } from './graph';
import { isPlainObject, type JsonLdDocument, type JsonLdNode } from './serialize';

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

/** `@id` of a page's BreadcrumbList: `<canonical URL>#breadcrumb` (PageHeader, ServicesHero and the service helpers). */
export const breadcrumbId = (pageUrl: string) => `${pageUrl}#breadcrumb`;

/** The canonical page URL a node describes: its `url`, else its `@id` without the fragment. Null when neither is a URL. */
function describedPage(node: JsonLdNode): string | null {
  const raw = typeof node.url === 'string' ? node.url : typeof node['@id'] === 'string' ? node['@id'].split('#')[0] : '';
  try {
    return absoluteUrl(new URL(raw).pathname);
  } catch {
    return null;
  }
}

const warnedNested = new Set<string>();

/**
 * Replaces BreadcrumbList objects nested inside other nodes (e.g. an ACF WebPage's inline `breadcrumb` trail) with a
 * reference to the page's one top-level BreadcrumbList, `breadcrumbId(pageUrl)`, which mirrors the visible breadcrumb.
 * A nested trail on a node that describes another page (e.g. the /products CollectionPage shown on /products/pms) is
 * removed instead, since that page's trail is not on this page. Top-level BreadcrumbList nodes are left alone.
 * Both cases are logged once per source.
 */
export function referenceNestedBreadcrumbs(
  doc: JsonLdDocument | null,
  pageUrl: string,
  source = 'JSON-LD',
): JsonLdDocument | null {
  if (!doc) return null;
  const page = absoluteUrl(new URL(pageUrl).pathname);
  const changed: string[] = [];

  const walk = (node: JsonLdNode): JsonLdNode => {
    const out: JsonLdNode = {};
    for (const [key, value] of Object.entries(node)) {
      const items = Array.isArray(value) ? value : [value];
      const nested = items.filter((v) => isPlainObject(v) && hasType(v, 'BreadcrumbList'));
      if (nested.length) {
        if (describedPage(node) === page) {
          out[key] = { '@id': breadcrumbId(page) };
          changed.push(`${key} → reference`);
        } else {
          changed.push(`${key} of ${describedPage(node) ?? 'another node'} → removed`);
        }
        continue;
      }
      out[key] = Array.isArray(value)
        ? value.map((v) => (isPlainObject(v) ? walk(v) : v))
        : isPlainObject(value)
          ? walk(value)
          : value;
    }
    return out;
  };

  const result = mapGraphNodes(doc, (node) => (hasType(node, 'BreadcrumbList') ? node : walk(node)));
  const message = changed.length ? `[schema] ${source}: nested BreadcrumbList replaced by the page trail (${changed.join('; ')}).` : '';
  if (message && !warnedNested.has(message)) {
    warnedNested.add(message);
    console.info(message);
  }
  return result;
}
