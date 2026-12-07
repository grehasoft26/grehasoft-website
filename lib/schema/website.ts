import { SITE_URL } from '../seo';
import { ORGANIZATION_ID } from './organization';
import type { JsonLdNode } from './serialize';

/** Stable `@id` of the WebSite entity; page schemas reference it through `isPartOf`. */
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** The grehasoft.com website, published by the organization. */
export function websiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: 'Grehasoft',
    publisher: { '@id': ORGANIZATION_ID },
  };
}
