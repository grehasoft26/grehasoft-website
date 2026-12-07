import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const SMM_SERVICE_ID = 5010;
const CANONICAL_URL = absoluteUrl('/social-media-marketing');

/**
 * Approved Social Media Marketing preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, full areaServed, and
 * complete 10-item OfferCatalog matching the 10 source services), and a
 * 3-step BreadcrumbList.
 */
const SMM_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Social Media Marketing Agency in Kochi | Grehasoft',
      description:
        'Get more from social media with a Social Media Marketing Agency in Kochi offering strategy, creative content, management and paid campaigns.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Social Media Marketing Services',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      serviceType: 'Social Media Marketing',
      description:
        'Grehasoft provides social media marketing services including social media strategy, social media management, content creation, paid social advertising, Instagram marketing, Facebook marketing, LinkedIn marketing, YouTube marketing, AI-assisted video creation, Reels marketing, lead generation and social media analytics.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International Markets',
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses and organizations',
      },
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: CANONICAL_URL,
        availableLanguage: 'English',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Social Media Marketing Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Instagram Marketing' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Facebook Marketing' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'LinkedIn Marketing' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'YouTube Marketing' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Social Media Advertising' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Social Media Content Creation' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'AI-Assisted Video Creation' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Reels & Short Video Marketing' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Brand Awareness Campaigns' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Performance Marketing Campaigns' },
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
          name: 'Social Media Marketing',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Social Media Marketing page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5010). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /social-media-marketing so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Social Media Marketing Agency in Kochi | Grehasoft',
  description:
    'Get more from social media with a Social Media Marketing Agency in Kochi offering strategy, creative content, management and paid campaigns.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function SocialMediaMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(SMM_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[social-media-marketing-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[social-media-marketing-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(SMM_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Social Media Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5010.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(SMM_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? SMM_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
