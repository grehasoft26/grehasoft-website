import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const WOOCOMMERCE_SERVICE_ID = 5345;
const CANONICAL_URL = absoluteUrl('/woocommerce-development');

/**
 * Approved WooCommerce Development preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, Kochi/Kerala/India/International
 * areaServed with AdministrativeArea for Kerala, and exact 9-item OfferCatalog),
 * and a 2-step BreadcrumbList.
 */
const WOOCOMMERCE_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'WooCommerce Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Looking for a WooCommerce development company in Kochi? Get a custom store with tailored design and payment gateway integration from Grehasoft. Enquire today.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'WooCommerce Development Services',
      serviceType: 'WooCommerce Website Development',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft provides WooCommerce store development, custom storefronts, payment and shipping integration, platform migration, API integration and store maintenance for businesses in Kochi, across Kerala and India, and international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'International markets' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'WooCommerce Development Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Store Setup and Development' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Theme Development and Customisation' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Plugin Development' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Payment Gateway Integration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Shipping and Inventory Integration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Migration Services' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce API and Business System Integration' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Wholesale, Subscription and Marketplace Development' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'WooCommerce Maintenance and Support' },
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
          name: 'WooCommerce Development',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible WooCommerce Development page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5345). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /woocommerce-development so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'WooCommerce Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Looking for a WooCommerce development company in Kochi? Get a custom store with tailored design and payment gateway integration from Grehasoft. Enquire today.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function WooCommerceDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(WOOCOMMERCE_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[woocommerce-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[woocommerce-development-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(WOOCOMMERCE_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load WooCommerce Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5345.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(WOOCOMMERCE_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? WOOCOMMERCE_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
