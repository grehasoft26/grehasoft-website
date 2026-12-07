import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const PWA_SERVICE_ID = 5387;
const CANONICAL_URL = absoluteUrl('/progressive-web-app-development');

/**
 * Approved Progressive Web App Development JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no OfferCatalog per supplied source schema, no trailing slashes, verified sitewide
 * #localbusiness provider entity).
 */
const PWA_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Progressive Web App Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Need a progressive web app development company in Kochi? Grehasoft builds custom PWAs for businesses across Kerala, India and international markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Progressive Web App Development Services',
      url: CANONICAL_URL,
      serviceType: 'Progressive Web App Development',
      description:
        'Grehasoft develops custom Progressive Web Apps, including suitable PWA migrations, interface design, API integration and maintenance for businesses in Kochi, Kerala and across India.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Businesses, startups and enterprises',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Progressive Web App Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Progressive Web App Development service page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5387). Not linked from navigation and
 * excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /progressive-web-app-development so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Progressive Web App Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Need a progressive web app development company in Kochi? Grehasoft builds custom PWAs for businesses across Kerala, India and international markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function ProgressiveWebAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(PWA_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[progressive-web-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[progressive-web-app-development-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(PWA_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Progressive Web App Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5387.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(PWA_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? PWA_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
