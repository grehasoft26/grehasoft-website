import { SITE_URL } from '../seo';
import type { JsonLdNode } from './serialize';

/** Stable `@id`s of the sitewide entities. Pages reference these instead of repeating the business details. */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const LOCAL_BUSINESS_ID = `${SITE_URL}/#localbusiness`;

/**
 * Older ids that mean the organization: Yoast's `#/schema/organization/1` is still stored in some content
 * (e.g. the Lead Generation provider id). They are rewritten to ORGANIZATION_ID so the reference resolves.
 */
export const ORGANIZATION_ID_ALIASES = [`${SITE_URL}/#/schema/organization/1`];

/*
 * Business details: the LocalBusiness node of the homepage ACF `schema_json` (WordPress page "home"), with the opening
 * hours confirmed by the business (Mon–Sat 09:00–18:00, as the site shows them) and the X profile and email that the
 * WordPress footer publishes. These code values are authoritative: a page schema that states a different value for one
 * of these properties is overridden (see reconcileSitewideEntities). The homepage-only `hasOfferCatalog` stays in the
 * homepage ACF schema and is merged onto this node there.
 */
const NAME = 'Grehasoft';
const URL = `${SITE_URL}/`;
const LOGO = `${SITE_URL}/images/logo.png`;
const EMAIL = 'info@grehasoft.com';
const SAME_AS = [
  'https://facebook.com/grehasoft',
  'https://www.linkedin.com/company/grehasoft/',
  'https://www.instagram.com/grehasoft',
  'https://x.com/grehasoft',
];

/** The company: name, site, logo and social profiles. Publisher of the WebSite. */
export function organizationNode(): JsonLdNode {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: NAME,
    url: URL,
    logo: LOGO,
    email: EMAIL,
    sameAs: SAME_AS,
  };
}

/** The Infopark office as a LocalBusiness (address, phone, hours), linked to the organization. */
export function localBusinessNode(): JsonLdNode {
  return {
    '@type': 'LocalBusiness',
    '@id': LOCAL_BUSINESS_ID,
    name: NAME,
    url: URL,
    logo: LOGO,
    image: {
      '@type': 'ImageObject',
      url: LOGO,
      caption: 'Grehasoft - IT Company in Kochi',
    },
    description:
      'Grehasoft is a trusted IT company in Kochi, Kerala providing website design and development, custom software development, web application development, mobile app development, ERP solutions, CRM systems, SEO, digital marketing, branding, UI/UX design, cloud solutions and end-to-end technology services for startups and enterprises.',
    telephone: '+91-8921540183',
    email: EMAIL,
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '8th Floor, Infopark TBC (TBC2), Vismaya, 14, Infopark Phase 1, Infopark Campus',
      addressLocality: 'Kakkanad',
      addressRegion: 'Kerala',
      postalCode: '682042',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 10.009896,
      longitude: 76.366729,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '18:00',
      },
    ],
    areaServed: ['Kochi', 'Ernakulam', 'Kakkanad', 'Infopark', 'Kerala'],
    sameAs: SAME_AS,
    parentOrganization: { '@id': ORGANIZATION_ID },
  };
}
