/**
 * Shared JSON-LD (schema.org) utilities.
 *
 * - serialize.ts:     parse ACF `schema_json` safely and serialize JSON-LD for a script tag.
 * - organization.ts:  the Organization and LocalBusiness entities (`#organization`, `#localbusiness`).
 * - website.ts:       the WebSite entity (`#website`).
 * - entities.ts:      the sitewide graph rendered by the root layout, and reconciliation of page schemas with it.
 * - faq.ts:           FAQPage built from the FAQ data each page renders.
 * - webpage.ts:       the WebPage node a page's other nodes reference (`#webpage`).
 * - breadcrumb.ts:    BreadcrumbList of flexible service pages, from the breadcrumb their hero shows.
 * - blog.ts:          BlogPosting of a blog post (image from WordPress only; publisher #organization).
 * - collection.ts:    CollectionPage + ItemList + BreadcrumbList of a blog category page.
 * - creative-work.ts: WebPage + CreativeWork of a portfolio case study.
 *
 * Render a document with `components/seo/JsonLd.tsx`.
 */
import { reconcileSitewideEntities } from './entities';
import { parseJsonLd, type JsonLdDocument } from './serialize';

export * from './serialize';
export * from './graph';
export * from './organization';
export * from './website';
export * from './entities';
export * from './faq';
export * from './webpage';
export * from './breadcrumb';
export * from './blog';
export * from './collection';
export * from './creative-work';

/**
 * An ACF `schema_json` value ready to render: parsed and checked (null when empty or malformed) and reconciled with
 * the sitewide entities, so it never redefines them.
 */
export function prepareAcfJsonLd(raw: unknown, source: string): JsonLdDocument | null {
  return reconcileSitewideEntities(parseJsonLd(raw, source), source);
}
