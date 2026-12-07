import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const TWITTER_SERVICE_ID = 5027;
const CANONICAL_URL = absoluteUrl('/twitter');

/**
 * Approved Twitter Marketing preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, non-www URLs,
 * Kochi/Kerala(AdministrativeArea)/India/Global areaServed, exact source
 * alternateName/serviceType/category/BusinessAudience, and exact 8-entry OfferCatalog),
 * and a 2-step BreadcrumbList.
 */
const TWITTER_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Twitter Marketing Services in Kochi | X Ads | Grehasoft',
      description:
        'Get Twitter marketing services in Kochi from Grehasoft, covering X Ads, content strategy, account management, audience targeting and campaign optimization.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Twitter (X) Marketing Services',
      alternateName: [
        'Twitter Marketing Services',
        'X Marketing Services',
        'Twitter Advertising Services',
        'X Ads Management Services',
      ],
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Twitter (X) marketing services from Grehasoft, including X Ads management, content strategy, account management, audience targeting, community management, promotion and campaign optimization for businesses in Kochi, Kerala, India and global markets.',
      serviceType: [
        'Twitter Marketing',
        'X Marketing',
        'Twitter Advertising',
        'X Ads Management',
        'Twitter Account Management',
        'Twitter Content Marketing',
        'Twitter Community Management',
        'Twitter Promotion Services',
        'Twitter Campaign Management',
      ],
      category: 'Social Media Marketing',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        {
          '@type': 'City',
          name: 'Kochi',
          containedInPlace: {
            '@type': 'AdministrativeArea',
            name: 'Kerala',
          },
        },
        {
          '@type': 'AdministrativeArea',
          name: 'Kerala',
          containedInPlace: {
            '@type': 'Country',
            name: 'India',
          },
        },
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'Global' },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: [
          'Businesses',
          'Startups',
          'B2B Companies',
          'SaaS Companies',
          'Professional Services',
          'E-commerce Businesses',
          'Local Businesses',
          'Growing Brands',
        ],
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Twitter (X) Marketing Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Account Management',
              serviceType: 'Twitter Account Management',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Content Strategy',
              serviceType: 'Twitter Content Marketing',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'X Ads Management',
              serviceType: 'X Advertising',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Audience Targeting',
              serviceType: 'Audience Targeting',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Community Management',
              serviceType: 'Community Management',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Promotion Services',
              serviceType: 'Social Media Promotion',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Campaign Management',
              serviceType: 'Campaign Management',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Twitter (X) Analytics & Optimization',
              serviceType: 'Campaign Optimization',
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
          name: 'Twitter Marketing',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Twitter Marketing page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5027). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /twitter so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Twitter Marketing Services in Kochi | X Ads | Grehasoft',
  description:
    'Get Twitter marketing services in Kochi from Grehasoft, covering X Ads, content strategy, account management, audience targeting and campaign optimization.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function TwitterMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(TWITTER_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[twitter-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[twitter-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(TWITTER_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Twitter Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5027.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(TWITTER_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? TWITTER_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
