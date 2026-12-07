import { breadcrumbId } from './breadcrumb';
import { hasType, mapGraphNodes } from './graph';
import { LOCAL_BUSINESS_ID } from './organization';
import type { JsonLdDocument, JsonLdNode } from './serialize';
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
