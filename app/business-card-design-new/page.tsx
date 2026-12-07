import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const BUSINESS_CARD_SERVICE_ID = 5228;
const CANONICAL_URL = absoluteUrl('/business-card-design');

/**
 * Approved Business Card Design JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity).
 */
const BUSINESS_CARD_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Business Card Design Company in Kochi, Kerala | Grehasoft',
      description:
        'Get custom business card & letterhead design in Kochi, Kerala by Grehasoft. Brand-aligned, print-ready designs with QR-ready options for India & global markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Business Card Design Services',
      serviceType: 'Business Card Design',
      category: 'Graphic Design Services',
      description:
        'Custom business card, visiting card and related stationery design services by Grehasoft for businesses in Kochi, Kerala, across India and international markets.',
      url: CANONICAL_URL,
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'State', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Business Card Design', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Business Card Design service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5228). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /business-card-design so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Business Card Design Company in Kochi, Kerala | Grehasoft',
  description:
    'Get custom business card & letterhead design in Kochi, Kerala by Grehasoft. Brand-aligned, print-ready designs with QR-ready options for India & global markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function BusinessCardDesignPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(BUSINESS_CARD_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[business-card-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[business-card-design-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(BUSINESS_CARD_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Business Card Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5228.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(BUSINESS_CARD_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? BUSINESS_CARD_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
