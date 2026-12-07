import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const SEM_SERVICE_ID = 5001;
const CANONICAL_URL = absoluteUrl('/search-engine-marketing');

/**
 * Approved SEM / Google Ads & PPC preview JSON-LD graph containing WebPage,
 * Service (with 3 serviceTypes, full areaServed, and exact 10-item OfferCatalog),
 * and 3-step BreadcrumbList linked to sitewide #localbusiness and #website entities.
 */
const SEM_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Google Ads Agency in Kochi, Kerala | PPC Management | Grehasoft',
      description:
        'Reach high-intent customers with Google Ads and PPC management from Kochi. Generate leads, track conversions and grow across Kerala, India and international markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Google Ads & PPC Services',
      serviceType: [
        'Google Ads Management',
        'PPC Management',
        'Paid Search Advertising',
      ],
      description:
        'Google Ads and PPC management services from Kochi for businesses targeting local, regional, national and selected international markets. Services include Google Search Ads, PPC campaign management, Google Ads audits, Display Advertising, Shopping Ads, Performance Max, YouTube Advertising, remarketing, landing page optimization and conversion tracking.',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'Western Kochi',
        'Selected international markets',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Google Ads & PPC Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Google Search Ads' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'PPC Campaign Management' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Google Ads Audit & Account Management' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Google Display Advertising' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Google Shopping Ads' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Performance Max Campaigns' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'YouTube Advertising' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Remarketing Campaigns' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Landing Page Optimization' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Conversion Tracking & Analytics' },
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
          item: absoluteUrl('/digital-marketing'),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Google Ads & PPC',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible SEM / Google Ads & PPC Services page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5001). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /search-engine-marketing so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Google Ads Agency in Kochi, Kerala | PPC Management | Grehasoft',
  description:
    'Reach high-intent customers with Google Ads and PPC management from Kochi. Generate leads, track conversions and grow across Kerala, India and international markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function SearchEngineMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(SEM_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[search-engine-marketing-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[search-engine-marketing-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(SEM_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Google Ads &amp; PPC sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5001.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(SEM_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? SEM_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
