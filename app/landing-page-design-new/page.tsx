import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const LANDING_PAGE_SERVICE_ID = 5349;
const CANONICAL_URL = absoluteUrl('/landing-page-design');

/**
 * Approved Landing Page Design preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, 2 source serviceTypes,
 * Kochi/Kerala/India areaServed, and exact 8-item OfferCatalog), and a 2-step BreadcrumbList.
 */
const LANDING_PAGE_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Landing Page Design Company in Kochi | Grehasoft',
      description:
        'Need a landing page for your campaign? Grehasoft designs responsive landing pages in Kochi for lead generation, ads and enquiries across Kerala, India and beyond.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Landing Page Design Services',
      serviceType: ['Landing Page Design', 'Landing Page Development'],
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Landing page design and development for lead generation, advertising campaigns, product promotions and business enquiries.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Landing Page Design Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Lead Generation Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Google Ads Landing Page Design' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Facebook and Instagram Ads Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Service-Based Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Product Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Event and Webinar Registration Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Sales Landing Pages' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Landing Page Redesign and Optimisation' },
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
          name: 'Landing Page Design',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Landing Page Design page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5349). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /landing-page-design so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Landing Page Design Company in Kochi | Grehasoft',
  description:
    'Need a landing page for your campaign? Grehasoft designs responsive landing pages in Kochi for lead generation, ads and enquiries across Kerala, India and beyond.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function LandingPageDesignPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(LANDING_PAGE_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[landing-page-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[landing-page-design-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(LANDING_PAGE_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Landing Page Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5349.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(LANDING_PAGE_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? LANDING_PAGE_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
