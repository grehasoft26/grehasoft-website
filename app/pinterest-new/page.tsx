import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const PINTEREST_SERVICE_ID = 5026;
const CANONICAL_URL = absoluteUrl('/pinterest');

/**
 * Approved Pinterest Marketing preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, Kochi/Kerala/India/International
 * areaServed with AdministrativeArea for Kerala, BusinessAudience, and exact 6-item
 * source OfferCatalog), and a 2-step BreadcrumbList.
 */
const PINTEREST_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Pinterest Marketing Services in Kochi, Kerala| Grehasoft',
      description:
        'Get Pinterest marketing services in Kochi for Kerala, India & global markets. Drive discovery with Pinterest SEO, content, management & targeted Ads.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Pinterest Marketing Services in Kochi',
      serviceType: 'Pinterest Marketing Services',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Pinterest marketing services in Kochi for businesses across Kerala, India and international markets, including Pinterest SEO, Pinterest Business account management, Pin content, audience targeting, Pinterest advertising, analytics and performance optimization.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'International Markets' },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses, e-commerce brands, startups and service providers',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Pinterest Marketing Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest SEO & Pin Optimization',
              serviceType: 'Pinterest SEO',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest Business Account Management',
              serviceType: 'Pinterest Account Management',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest Content & Pin Design',
              serviceType: 'Pinterest Content Marketing',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest Advertising & Campaign Management',
              serviceType: 'Pinterest Advertising',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest Audience Targeting',
              serviceType: 'Pinterest Audience Targeting',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Pinterest Analytics & Performance Optimization',
              serviceType: 'Pinterest Analytics',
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
          name: 'Pinterest Marketing',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Pinterest Marketing page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5026). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /pinterest so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Pinterest Marketing Services in Kochi, Kerala| Grehasoft',
  description:
    'Get Pinterest marketing services in Kochi for Kerala, India & global markets. Drive discovery with Pinterest SEO, content, management & targeted Ads.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function PinterestMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(PINTEREST_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[pinterest-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[pinterest-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(PINTEREST_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Pinterest Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5026.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(PINTEREST_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? PINTEREST_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
