import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const REDESIGN_SERVICE_ID = 5352;
const CANONICAL_URL = absoluteUrl('/website-redesign-services');

/**
 * Approved Website Redesign Services preview JSON-LD graph containing WebPage,
 * Service (provider linked to sitewide #localbusiness, 4 source serviceTypes,
 * Kochi/Kerala/India areaServed, and exact 8-item OfferCatalog), and a 2-step BreadcrumbList.
 */
const REDESIGN_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Website Redesign Services in Kochi, Kerala | Grehasoft',
      description:
        'Need a website redesign in Kochi, Kerala? Improve usability, mobile experience and SEO with Grehasoft. Serving Kerala, India and global clients. Enquire today.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Website Redesign Services',
      serviceType: [
        'Website redesign',
        'Responsive website redesign',
        'UI/UX redesign',
        'SEO-aware website migration',
      ],
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft provides website redesign services for businesses in Kochi, across Kerala and India, and in international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Website Redesign Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Complete Website Redesign' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'UI/UX Redesign Services' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Responsive Website Redesign' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'SEO-Friendly Website Redesign' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Website Speed and Performance Optimisation' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Website Rebranding and Visual Refresh' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'Conversion-Focused Website Redesign' },
          },
          {
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: 'CMS and Custom Website Redesign' },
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
          name: 'Website Redesign',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Website Redesign Services page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5352). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /website-redesign-services so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Website Redesign Services in Kochi, Kerala | Grehasoft',
  description:
    'Need a website redesign in Kochi, Kerala? Improve usability, mobile experience and SEO with Grehasoft. Serving Kerala, India and global clients. Enquire today.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function WebsiteRedesignServicesPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(REDESIGN_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[website-redesign-services-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[website-redesign-services-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(REDESIGN_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Website Redesign Services sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5352.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(REDESIGN_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? REDESIGN_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
