import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const INSTAGRAM_MARKETING_SERVICE_ID = 5018;
const CANONICAL_URL = absoluteUrl('/instagram');

/**
 * Approved Instagram Marketing JSON-LD graph for cutover alignment (no legacy acf.schema_json,
 * no FAQPage schema, no trailing slashes, verified sitewide #localbusiness provider entity).
 */
const INSTAGRAM_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Instagram Marketing Agency in Kochi | Grehasoft',
      description:
        'Looking for an Instagram Marketing Agency in Kochi? Get strategy, Reels, content, influencer marketing & paid ads from Grehasoft.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Instagram Marketing Services',
      serviceType: 'Instagram Marketing',
      category: 'Digital Marketing',
      url: CANONICAL_URL,
      description:
        'Instagram marketing services from Grehasoft covering Instagram strategy, content creation, Reels marketing, organic growth, influencer marketing, Instagram advertising, lead generation and analytics.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        {
          '@type': 'City',
          name: 'Kochi',
          containedInPlace: {
            '@type': 'State',
            name: 'Kerala',
            containedInPlace: {
              '@type': 'Country',
              name: 'India',
            },
          },
        },
        {
          '@type': 'State',
          name: 'Kerala',
          containedInPlace: {
            '@type': 'Country',
            name: 'India',
          },
        },
        {
          '@type': 'Country',
          name: 'India',
        },
      ],
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: CANONICAL_URL,
        availableLanguage: ['English', 'Malayalam'],
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Instagram Marketing Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Marketing Strategy' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Content Creation' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Reels Marketing' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Organic Instagram Growth' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Influencer Marketing' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Advertising' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Lead Generation' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Instagram Analytics & Reporting' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Instagram Marketing', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Instagram Marketing service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5018). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /instagram so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Instagram Marketing Agency in Kochi | Grehasoft',
  description:
    'Looking for an Instagram Marketing Agency in Kochi? Get strategy, Reels, content, influencer marketing & paid ads from Grehasoft.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function InstagramMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(INSTAGRAM_MARKETING_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[instagram-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[instagram-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(INSTAGRAM_MARKETING_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Instagram Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5018.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(INSTAGRAM_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? INSTAGRAM_MARKETING_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
