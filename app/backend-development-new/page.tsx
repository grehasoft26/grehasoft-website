import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const BACKEND_DEVELOPMENT_SERVICE_ID = 5242;
const CANONICAL_URL = absoluteUrl('/backend-development');

/**
 * Approved Backend Development JSON-LD graph for cutover alignment (no-trailing-slash canonical,
 * verified sitewide #localbusiness provider and #website entities, BusinessAudience, no FAQPage,
 * no OfferCatalog, and no legacy acf.schema_json injection).
 */
const BACKEND_DEVELOPMENT_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Backend Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Looking for a backend development company in Kochi? Grehasoft builds custom APIs, databases and server-side solutions for businesses across Kerala, India and worldwide.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Backend Development Services',
      url: CANONICAL_URL,
      serviceType: 'Custom Backend Development',
      description:
        'Grehasoft provides backend development services including server-side application development, API development, database design, Node.js backend development and enterprise integrations for businesses in Kochi, Kerala, across India and internationally.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Startups, small and medium-sized businesses, and enterprise organizations',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: absoluteUrl('/services') },
        { '@type': 'ListItem', position: 3, name: 'Backend Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Backend Development service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5242). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /backend-development so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Backend Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Looking for a backend development company in Kochi? Grehasoft builds custom APIs, databases and server-side solutions for businesses across Kerala, India and worldwide.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function BackendDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(BACKEND_DEVELOPMENT_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[backend-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[backend-development-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(BACKEND_DEVELOPMENT_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Backend Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5242.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(BACKEND_DEVELOPMENT_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? BACKEND_DEVELOPMENT_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
