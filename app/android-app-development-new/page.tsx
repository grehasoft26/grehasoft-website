import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const ANDROID_APP_SERVICE_ID = 5384;
const CANONICAL_URL = absoluteUrl('/android-app-development');

/**
 * Approved Android App Development JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity, and
 * 8-item OfferCatalog aligned 1:1 with visible Section 04 service offerings).
 */
const ANDROID_APP_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Android App Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Need a custom Android app? Grehasoft is an Android app development company in Kochi, serving Kerala, India and international clients. Discuss your project.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Android App Development',
      serviceType: 'Android app development',
      description:
        'Custom Android application planning, development, integration, testing, release preparation and maintenance for businesses in Kochi, Kerala, across India and international markets.',
      url: CANONICAL_URL,
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        '@id': `${CANONICAL_URL}#service-catalog`,
        name: 'Android App Development Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Custom Android App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Native Android App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Enterprise Android App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'eCommerce Android App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'ERP and CRM Mobile Applications' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Android UI/UX Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Android API Integration' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Android App Maintenance and Support' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Android App Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Android App Development service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5384). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /android-app-development so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Android App Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Need a custom Android app? Grehasoft is an Android app development company in Kochi, serving Kerala, India and international clients. Discuss your project.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function AndroidAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(ANDROID_APP_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[android-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[android-app-development-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(ANDROID_APP_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Android App Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5384.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(ANDROID_APP_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? ANDROID_APP_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
