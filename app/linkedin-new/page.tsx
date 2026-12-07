import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const LINKEDIN_SERVICE_ID = 5025;
const CANONICAL_URL = absoluteUrl('/linkedin');

/**
 * Approved LinkedIn Marketing preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, Kochi/Kerala/India areaServed
 * with AdministrativeArea for Kerala, BusinessAudience, and exact 8-item source OfferCatalog),
 * and a 2-step BreadcrumbList.
 */
const LINKEDIN_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'LinkedIn Ads Agency in Kochi | B2B Lead Generation | Grehasoft',
      description:
        'Looking for a LinkedIn Ads Agency in Kochi? Reach B2B decision-makers with targeted campaigns, lead generation and optimization from Grehasoft.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'LinkedIn Advertising & B2B Lead Generation Services in Kochi, Kerala',
      serviceType: 'LinkedIn Advertising',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'LinkedIn advertising and B2B lead generation services for businesses in Kochi, Kerala, across India and global markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'B2B businesses',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'LinkedIn Advertising Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Ads Management' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'B2B Lead Generation' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Audience Targeting' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Lead Gen Forms' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Campaign Management' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Conversion Tracking' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Retargeting' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Campaign Optimization' },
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
          name: 'LinkedIn Marketing',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible LinkedIn Marketing page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5025). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /linkedin so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'LinkedIn Ads Agency in Kochi | B2B Lead Generation | Grehasoft',
  description:
    'Looking for a LinkedIn Ads Agency in Kochi? Reach B2B decision-makers with targeted campaigns, lead generation and optimization from Grehasoft.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function LinkedInMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(LINKEDIN_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[linkedin-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[linkedin-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(LINKEDIN_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load LinkedIn Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5025.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(LINKEDIN_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? LINKEDIN_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
