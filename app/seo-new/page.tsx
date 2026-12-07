import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const SEO_SERVICE_ID = 4788;
const CANONICAL_URL = absoluteUrl('/seo');

/**
 * Approved SEO Services preview JSON-LD graph containing WebPage, Service
 * (with exact 8-item OfferCatalog and BusinessAudience), and BreadcrumbList
 * linked to sitewide #localbusiness and #website entities.
 */
const SEO_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Professional SEO Company in Kochi, Kerala for Organic Growth',
      headline: 'Professional SEO Company in Kochi, Kerala for Organic Growth',
      description:
        'Grehasoft is an SEO company in Kochi, Kerala, offering technical, on-page, local and e-commerce SEO to improve organic visibility and enquiries.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'SEO Services in Kochi',
      serviceType: 'Search Engine Optimization',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Professional SEO services from Grehasoft covering technical SEO, on-page SEO, local SEO, off-page SEO, e-commerce SEO, SEO audits, keyword research, content optimization, internal linking and authority building.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'State', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'SEO Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Technical SEO' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'On-Page SEO' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Local SEO' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Off-Page SEO and Link Building' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'E-Commerce SEO' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'SEO Audit and Technical Analysis' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Keyword Research and Search Intent Analysis' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Content Optimization' },
          },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'SEO', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible SEO Services page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 4788). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /seo so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'SEO Company in Kochi, Kerala | Professional SEO Services | Grehasoft',
  description:
    'Grehasoft is an SEO company in Kochi, Kerala, offering technical, on-page, local and e-commerce SEO to improve organic visibility and enquiries.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function SeoPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(SEO_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[seo-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[seo-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(SEO_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load SEO service sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 4788.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(SEO_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? SEO_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections
          sections={result.sections}
          {...(result.seoCaseStudies ? { seoCaseStudies: result.seoCaseStudies } : {})}
        />
      </main>
    </>
  );
}
