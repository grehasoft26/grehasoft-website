import { jsonEqual, mapGraphNodes } from './graph';
import {
  LOCAL_BUSINESS_ID,
  localBusinessNode,
  ORGANIZATION_ID,
  ORGANIZATION_ID_ALIASES,
  organizationNode,
} from './organization';
import { isPlainObject, type JsonLdDocument, type JsonLdNode } from './serialize';
import { WEBSITE_ID, websiteNode } from './website';

/**
 * The sitewide entities, rendered once on every page by the root layout: Organization, LocalBusiness and WebSite.
 * Every `#organization`, `#localbusiness` and `#website` reference in a page schema resolves to these.
 */
export function sitewideJsonLd(): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode(), localBusinessNode(), websiteNode()],
  };
}

const sitewideNodes = (): Map<string, JsonLdNode> =>
  new Map([
    [ORGANIZATION_ID, organizationNode()],
    [LOCAL_BUSINESS_ID, localBusinessNode()],
    [WEBSITE_ID, websiteNode()],
  ]);

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

const META_KEYS = new Set(['@context', '@id', '@type']);

/** An http(s) URL in normalized form ("https://grehasoft.com" and "https://grehasoft.com/" are the same URL). */
function normalizeUrl(value: string): string | null {
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

/** Same JSON value, treating two spellings of the same URL as equal. */
function sameValue(a: unknown, b: unknown): boolean {
  if (jsonEqual(a, b)) return true;
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const [na, nb] = [normalizeUrl(a), normalizeUrl(b)];
  return na !== null && na === nb;
}

/**
 * Makes a page schema agree with the sitewide entities, so the rendered HTML defines each of them exactly once:
 *
 * - legacy organization ids (`#/schema/organization/1`) become `#organization`;
 * - a node about a sitewide entity takes that entity's `@type` (e.g. `Organization` → `LocalBusiness`);
 * - a page node that redefines a sitewide entity keeps only what the sitewide node does not already say: properties
 *   with the same value are dropped, anything else (e.g. the homepage's `hasOfferCatalog`) is kept on a node with the
 *   same `@id`, which consumers merge into the sitewide entity. A value that differs from the sitewide one is
 *   replaced by it (the code entity is authoritative, e.g. the confirmed opening hours) and the difference is logged,
 *   so the merged entity never states two values for one property;
 * - a redefinition with nothing left is removed (top level) or becomes a plain `{ "@id" }` reference (nested).
 *
 * Everything else in the document is returned unchanged.
 */
export function reconcileSitewideEntities(doc: JsonLdDocument | null, source = 'JSON-LD'): JsonLdDocument | null {
  if (!doc) return null;
  const sitewide = sitewideNodes();
  const resolveId = (id: unknown) => (typeof id === 'string' && ORGANIZATION_ID_ALIASES.includes(id) ? ORGANIZATION_ID : id);

  const walkValue = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walkValue);
    if (!isPlainObject(value)) return value;
    return walkNode(value) ?? { '@id': resolveId(value['@id']) };
  };

  // Returns null when the node only repeated a sitewide entity.
  const walkNode = (input: JsonLdNode): JsonLdNode | null => {
    const id = resolveId(input['@id']);
    const entity = typeof id === 'string' ? sitewide.get(id) : undefined;

    const out: JsonLdNode = {};
    const conflicts: string[] = [];
    let extra = 0;
    for (const [key, value] of Object.entries(input)) {
      if (key === '@id') {
        out[key] = id;
        continue;
      }
      if (entity && !META_KEYS.has(key)) {
        if (key in entity) {
          // Same value: already stated by the sitewide node. Different value: the sitewide value wins (logged below).
          if (!sameValue(value, entity[key])) conflicts.push(key);
          continue;
        }
        extra++;
      }
      out[key] = META_KEYS.has(key) ? value : walkValue(value);
    }

    if (!entity) return out;
    // A node about a sitewide entity uses that entity's type (ACF sometimes types #localbusiness as its supertype
    // Organization), so the merged entity never has two types.
    if ('@type' in out && !jsonEqual(out['@type'], entity['@type'])) out['@type'] = entity['@type'];
    if (conflicts.length) {
      warnOnce(
        `[schema] ${source}: ${String(id)} has values that differ from the sitewide entity (${conflicts.join(', ')}); ` +
          'the sitewide values from lib/schema/organization.ts are used. Align the CMS schema.',
      );
    }
    return extra > 0 ? out : null;
  };

  return mapGraphNodes(doc, walkNode);
}
