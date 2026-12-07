import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const DM_SERVICE_ID = 5411;
const CANONICAL_URL = absoluteUrl('/digital-marketing');

/**
 * Approved Digital Marketing preview JSON-LD graph containing WebPage, Service
 * (provider linked to sitewide #localbusiness, Kerala as AdministrativeArea, and
 * the 3 approved INR pricing packages in hasOfferCatalog), and a 2-step BreadcrumbList.
 */
const DM_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Digital Marketing Company in Kochi, Kerala | Grehasoft',
      description:
        'Digital marketing company in Kochi, Kerala offering SEO, Google Ads, social media and performance marketing to generate qualified leads and grow online.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Digital Marketing Services',
      serviceType: 'Digital Marketing',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft provides digital marketing services including SEO, Google Ads, social media marketing, Local SEO, content marketing, performance marketing and conversion rate optimisation to businesses across Kerala, India and international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'International Markets' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Digital Marketing Packages',
        itemListElement: [
          {
            '@type': 'Offer',
            name: 'Starter — Local Visibility',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              minPrice: 15000,
              maxPrice: 30000,
              priceCurrency: 'INR',
              unitText: 'month',
            },
          },
          {
            '@type': 'Offer',
            name: 'Growth — Lead Generation',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              minPrice: 35000,
              maxPrice: 75000,
              priceCurrency: 'INR',
              unitText: 'month',
            },
          },
          {
            '@type': 'Offer',
            name: 'Performance — Multi-Channel Growth',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              minPrice: 80000,
              maxPrice: 150000,
              priceCurrency: 'INR',
              unitText: 'month',
            },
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
          name: 'Digital Marketing',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Digital Marketing pillar page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5411). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /digital-marketing so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Digital Marketing Company in Kochi, Kerala | Grehasoft',
  description:
    'Digital marketing company in Kochi, Kerala offering SEO, Google Ads, social media and performance marketing to generate qualified leads and grow online.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function DigitalMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(DM_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[digital-marketing-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[digital-marketing-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(DM_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Digital Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5411.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(DM_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? DM_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
