import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const IOS_APP_SERVICE_ID = 5385;
const CANONICAL_URL = absoluteUrl('/ios-app-development');

/**
 * Approved iOS App Development JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no OfferCatalog per supplied source schema, no trailing slashes, verified
 * sitewide #localbusiness provider entity).
 */
const IOS_APP_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'iOS App Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Need an iOS app development company in Kochi? Grehasoft builds custom iPhone and iPad apps across Kerala, India and worldwide. Contact us today.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'iOS App Development Services',
      url: CANONICAL_URL,
      serviceType: 'Custom iOS app development',
      description:
        'Custom iPhone and iPad app development for businesses in Kochi, Kerala, across India and international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'iOS App Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible iOS App Development service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5385). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /ios-app-development so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'iOS App Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Need an iOS app development company in Kochi? Grehasoft builds custom iPhone and iPad apps across Kerala, India and worldwide. Contact us today.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function IosAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(IOS_APP_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[ios-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[ios-app-development-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(IOS_APP_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load iOS App Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5385.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(IOS_APP_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? IOS_APP_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
