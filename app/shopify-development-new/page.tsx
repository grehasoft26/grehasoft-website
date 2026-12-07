import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const SHOPIFY_SERVICE_ID = 5347;
const CANONICAL_URL = absoluteUrl('/shopify-development');

/**
 * Approved Shopify Development preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, Kochi/Kerala/India/International
 * areaServed, BusinessAudience, and exact 8-item OfferCatalog),
 * and a 2-step BreadcrumbList.
 */
const SHOPIFY_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Shopify Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Need a Shopify store? Grehasoft builds custom Shopify websites in Kochi for businesses across Kerala, India and global markets. Discuss your project today.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Shopify Website Development',
      serviceType: 'Shopify Store Development and Customization',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft provides Shopify store development, custom theme design, store setup, product catalog organization, app and API integrations, migration planning, and technical SEO foundations for businesses in Kochi, Kerala, across India and international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses seeking Shopify website development',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Shopify Development Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Custom Shopify Store Development' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify Website Design and Theme Customization' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify Store Setup and Product Catalogue' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify Payment and Shipping Integration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify App and API Integration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify Store Migration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify SEO and Performance Optimization' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Shopify Maintenance and Support' },
          },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Shopify Development',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Shopify Development page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5347). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /shopify-development so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Shopify Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Need a Shopify store? Grehasoft builds custom Shopify websites in Kochi for businesses across Kerala, India and global markets. Discuss your project today.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function ShopifyDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(SHOPIFY_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[shopify-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[shopify-development-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(SHOPIFY_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Shopify Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5347.'}
          </p>
          {result.issues.length > 0 && (
            <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-rose-700">
              {result.issues.map((issue, idx) => (
                <li key={idx}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
      </main>
    );
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(SHOPIFY_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? SHOPIFY_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
