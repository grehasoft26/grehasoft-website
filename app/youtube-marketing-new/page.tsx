import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const YOUTUBE_MARKETING_SERVICE_ID = 5021;
const CANONICAL_URL = absoluteUrl('/youtube-marketing');

/**
 * Approved YouTube Marketing JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity).
 */
const YOUTUBE_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'YouTube Marketing Services in Kochi, Kerala | Grehasoft',
      description:
        'Get YouTube marketing services in Kochi with YouTube Ads, channel management, video promotion and lead generation. Serving Kerala, India & global markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'YouTube Marketing Services',
      serviceType: 'YouTube Marketing',
      description:
        'YouTube marketing services in Kochi, Kerala including YouTube Ads, YouTube channel management, video promotion, YouTube SEO, Shorts marketing, audience targeting, retargeting, lead generation and performance reporting.',
      url: CANONICAL_URL,
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      brand: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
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
        },
        {
          '@type': 'Country',
          name: 'India',
        },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses and organizations',
      },
      availableChannel: {
        '@type': 'ServiceChannel',
        name: 'Grehasoft Online Service Channel',
        serviceUrl: CANONICAL_URL,
        availableLanguage: ['en', 'ml'],
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'YouTube Marketing Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Advertising Services', serviceType: 'YouTube Ads' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Channel Management', serviceType: 'YouTube Channel Management' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Video Promotion', serviceType: 'YouTube Video Promotion' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube SEO and Video Optimization', serviceType: 'YouTube SEO' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Shorts Marketing', serviceType: 'YouTube Shorts Marketing' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Lead Generation', serviceType: 'YouTube Lead Generation' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'YouTube Analytics and Reporting', serviceType: 'YouTube Analytics' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'YouTube Marketing', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible YouTube Marketing service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5021). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /youtube-marketing so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'YouTube Marketing Services in Kochi, Kerala | Grehasoft',
  description:
    'Get YouTube marketing services in Kochi with YouTube Ads, channel management, video promotion and lead generation. Serving Kerala, India & global markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function YouTubeMarketingPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(YOUTUBE_MARKETING_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[youtube-marketing-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[youtube-marketing-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(YOUTUBE_MARKETING_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load YouTube Marketing sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5021.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(YOUTUBE_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? YOUTUBE_MARKETING_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
