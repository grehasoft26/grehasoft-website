import { breadcrumbId, referenceNestedBreadcrumbs } from './breadcrumb';
import { reconcileSitewideEntities } from './entities';
import { graphNodes, hasType, mapGraphNodes } from './graph';
import { LOCAL_BUSINESS_ID } from './organization';
import { parseJsonLd, type JsonLdDocument, type JsonLdNode } from './serialize';
import { webPageId, webPageNode } from './webpage';

/** `@id` of a service page's Service node: `<canonical URL>#service`. */
export const serviceId = (pageUrl: string) => `${pageUrl}#service`;

/** Default geographic coverage for Grehasoft service pages. */
export const DEFAULT_SERVICE_AREA_SERVED: readonly JsonLdNode[] = [
  { '@type': 'City', name: 'Kochi' },
  { '@type': 'AdministrativeArea', name: 'Kerala' },
  { '@type': 'Country', name: 'India' },
  { '@type': 'Place', name: 'International Markets' },
];

export interface ServiceNodeOptions {
  /** The service page's canonical URL. */
  url: string;
  /** Clean, descriptive Service name (without company/agency or location suffixes). */
  name: string;
  /** Specific service category or categories. */
  serviceType?: string | readonly string[];
  /** Concise factual description of the service. */
  description?: string;
  /** Geographic coverage; defaults to Kochi, Kerala, India, and International Markets. */
  areaServed?: readonly (JsonLdNode | string)[];
}

/**
 * Builds a consistent `Service` JSON-LD node linked to the sitewide `#localbusiness` provider
 * and the page's `#webpage` node.
 */
export function serviceNode({
  url,
  name,
  serviceType,
  description,
  areaServed = DEFAULT_SERVICE_AREA_SERVED,
}: ServiceNodeOptions): JsonLdNode {
  return {
    '@type': 'Service',
    '@id': serviceId(url),
    name: normalizeServiceName(name),
    ...(serviceType ? { serviceType } : {}),
    ...(description ? { description } : {}),
    url,
    provider: { '@id': LOCAL_BUSINESS_ID },
    areaServed,
    mainEntityOfPage: { '@id': webPageId(url) },
  };
}

export interface ServicePageJsonLdOptions extends ServiceNodeOptions {
  /** Optional WebPage name override (defaults to `name`). */
  webPageName?: string;
  /** Optional WebPage description override (defaults to `description`). */
  webPageDescription?: string;
}

/**
 * Builds a `@graph` containing `WebPage` + `Service` for a service page, referencing the
 * page's `#breadcrumb` (supplied by `withServiceBreadcrumb`) and sitewide `#website` / `#localbusiness`.
 */
export function servicePageJsonLd({
  webPageName,
  webPageDescription,
  ...serviceOptions
}: ServicePageJsonLdOptions): JsonLdNode {
  const { url, name, description } = serviceOptions;
  const service = serviceNode(serviceOptions);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        url,
        name: webPageName ?? (typeof service.name === 'string' ? service.name : name),
        description: webPageDescription ?? description,
        breadcrumbId: breadcrumbId(url),
        mainEntityId: serviceId(url),
      }),
      service,
    ],
  };
}

const TRAILING_LOCATION_RE = /\s+in\s+(?:Kochi(?:\s*,\s*Kerala)?|Kerala)$/i;
const TRAILING_ORG_KEYWORD_RE = /\s+(?:Service\s+)?(?:Company|Agency)$/i;
const ALREADY_PLURAL_OFFERING_RE = /\b(?:Services?|Solutions|Packages)$/i;

/**
 * Normalizes a `Service.name` to the approved naming convention:
 * removes trailing location suffixes (`in Kochi`, `in Kochi, Kerala`, `in Kerala`) and
 * unnecessary company/agency keywords (`Company`, `Agency`, `Service Agency`), while
 * preserving legitimate service-specific descriptive terms.
 */
export function normalizeServiceName(rawName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) return trimmed;

  const withoutLocation = trimmed.replace(TRAILING_LOCATION_RE, '').trim();
  if (TRAILING_ORG_KEYWORD_RE.test(withoutLocation)) {
    const base = withoutLocation.replace(TRAILING_ORG_KEYWORD_RE, '').trim();
    if (!base) return trimmed;
    return ALREADY_PLURAL_OFFERING_RE.test(base) ? base : `${base} Services`;
  }

  return withoutLocation;
}

/**
 * Normalizes top-level `Service` node names in a JSON-LD document (e.g. WordPress ACF `schema_json`)
 * so rendered Service names follow the approved naming convention while preserving every other property.
 */
export function normalizeServiceSchemaNames(doc: JsonLdDocument | null): JsonLdDocument | null {
  if (!doc) return null;
  return mapGraphNodes(doc, (node) => {
    if (!hasType(node, 'Service') || typeof node.name !== 'string') return node;
    const normalized = normalizeServiceName(node.name);
    if (normalized === node.name) return node;
    return { ...node, name: normalized };
  });
}

function stripTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Validates that a parsed top-level `Service` node from WordPress ACF `schema_json` is valid
 * and describes `expectedCanonicalUrl` (matching `url` and `@id`, never pointing at a CMS host
 * or a different service page).
 */
export function isValidServiceNodeForPage(
  node: JsonLdNode,
  expectedCanonicalUrl: string,
): { valid: boolean; reason?: string } {
  if (!hasType(node, 'Service')) {
    return { valid: false, reason: 'node is not @type Service' };
  }
  if (typeof node.name !== 'string' || !node.name.trim()) {
    return { valid: false, reason: 'Service node is missing a non-empty name' };
  }

  const expectedBase = stripTrailingSlashes(expectedCanonicalUrl);

  if (typeof node.url === 'string' && node.url.trim()) {
    const rawUrl = node.url.trim();
    if (/cms\.grehasoft\.com/i.test(rawUrl)) {
      return { valid: false, reason: `Service.url points to CMS host (${rawUrl})` };
    }
    if (stripTrailingSlashes(rawUrl) !== expectedBase) {
      return { valid: false, reason: `Service.url (${rawUrl}) does not match canonical (${expectedCanonicalUrl})` };
    }
  } else {
    return { valid: false, reason: 'Service node is missing url' };
  }

  if (typeof node['@id'] === 'string' && node['@id'].trim()) {
    const rawId = node['@id'].trim();
    const validIds = new Set([`${expectedBase}#service`, `${expectedBase}/#service`]);
    if (!validIds.has(rawId)) {
      return { valid: false, reason: `Service.@id (${rawId}) does not match canonical (${expectedBase}/#service or ${expectedBase}#service)` };
    }
  } else {
    return { valid: false, reason: 'Service node is missing @id' };
  }

  return { valid: true };
}

export interface ResolveServiceSchemaOptions {
  /** Raw WordPress ACF `schema_json` value (string, object, or empty/null). */
  wpRawSchema: unknown;
  /** Existing Next.js fallback JSON-LD document (or null when the page has no code fallback, e.g. Post 5380). */
  fallbackSchema: JsonLdDocument | null;
  /** Expected production canonical URL for this service page (e.g. `https://grehasoft.com/seo`). */
  expectedCanonicalUrl: string;
  /** Diagnostic label for server-side logs. */
  source: string;
}

export interface ResolvedServiceSchemaResult {
  document: JsonLdDocument | null;
  source: 'wordpress' | 'fallback' | 'none';
  reason?: string;
}

/**
 * WordPress-first Service schema resolver with Next.js fallback:
 *
 * 1. Parses, reconciles with sitewide entities, normalizes `Service.name`, and strips nested breadcrumbs
 *    on `wpRawSchema`.
 * 2. Accepts the WordPress schema ONLY when it contains exactly one top-level `Service` node whose
 *    `name`, `url`, and `@id` are valid for `expectedCanonicalUrl`.
 * 3. When `fallbackSchema` is also present (e.g. code-backed pages with WebPage/BreadcrumbList/FAQPage),
 *    replaces ONLY the fallback's `Service` node with the validated WordPress `Service` node so there is
 *    never more than one `Service` node and all other page nodes remain intact.
 * 4. When WordPress schema is missing, empty, malformed, or invalid, falls back to `fallbackSchema`
 *    (or `null` when no fallback exists, e.g. Post 5380) without inventing a new Service schema.
 */
export function resolveServiceSchema({
  wpRawSchema,
  fallbackSchema,
  expectedCanonicalUrl,
  source,
}: ResolveServiceSchemaOptions): ResolvedServiceSchemaResult {
  const hasRaw =
    (typeof wpRawSchema === 'string' && wpRawSchema.trim().length > 0) ||
    (wpRawSchema !== null && typeof wpRawSchema === 'object');

  if (!hasRaw) {
    return fallbackSchema
      ? { document: fallbackSchema, source: 'fallback', reason: 'WordPress schema_json is empty or missing' }
      : { document: null, source: 'none', reason: 'WordPress schema_json is empty or missing' };
  }

  const parsed = parseJsonLd(wpRawSchema, source);
  const reconciled = reconcileSitewideEntities(parsed, source);
  const normalized = normalizeServiceSchemaNames(reconciled);
  const wpDoc = referenceNestedBreadcrumbs(normalized, expectedCanonicalUrl, source);

  if (!wpDoc) {
    console.warn(`[schema] ${source}: WordPress schema_json was malformed or empty after reconciliation; using Next.js fallback.`);
    return fallbackSchema
      ? { document: fallbackSchema, source: 'fallback', reason: 'WordPress schema_json malformed' }
      : { document: null, source: 'none', reason: 'WordPress schema_json malformed' };
  }

  const wpServices = graphNodes(wpDoc).filter((n) => hasType(n, 'Service'));
  if (wpServices.length !== 1) {
    const reason =
      wpServices.length === 0
        ? 'WordPress schema_json contains no top-level Service node'
        : `WordPress schema_json contains ${wpServices.length} top-level Service nodes (expected 1)`;
    console.warn(`[schema] ${source}: ${reason}; using Next.js fallback.`);
    return fallbackSchema
      ? { document: fallbackSchema, source: 'fallback', reason }
      : { document: null, source: 'none', reason };
  }

  const wpService = wpServices[0];
  const check = isValidServiceNodeForPage(wpService, expectedCanonicalUrl);
  if (!check.valid) {
    console.warn(`[schema] ${source}: rejecting WordPress Service schema (${check.reason}); using Next.js fallback.`);
    return fallbackSchema
      ? { document: fallbackSchema, source: 'fallback', reason: check.reason }
      : { document: null, source: 'none', reason: check.reason };
  }

  // If a Next.js fallback graph exists (e.g. WebPage + Service + BreadcrumbList + FAQPage),
  // substitute ONLY the Service node with the validated WordPress Service node so no duplicate Service is rendered.
  if (fallbackSchema) {
    const { '@context': _ctx, ...wpServiceNode } = wpService;
    let replaced = false;
    const merged = mapGraphNodes(fallbackSchema, (node) => {
      if (!hasType(node, 'Service')) return node;
      if (replaced) return null;
      replaced = true;
      return wpServiceNode;
    });
    if (replaced && merged) {
      return { document: merged, source: 'wordpress' };
    }
  }

  return { document: wpDoc, source: 'wordpress' };
}
