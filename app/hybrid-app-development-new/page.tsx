import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const HYBRID_APP_SERVICE_ID = 5386;
const CANONICAL_URL = absoluteUrl('/hybrid-app-development');

/**
 * Approved Hybrid App Development JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity, and
 * 8-item OfferCatalog aligned 1:1 with visible Section 05 Development Services).
 */
const HYBRID_APP_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Hybrid App Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Grehasoft offers hybrid app development services in Kochi for Android and iOS, using Flutter and React Native. Serving Kerala, India and global clients.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Hybrid App Development Services',
      url: CANONICAL_URL,
      serviceType: [
        'Hybrid App Development',
        'Cross-Platform Mobile App Development',
        'Custom Mobile App Development',
      ],
      description:
        'Grehasoft provides hybrid app development services for businesses looking to build custom mobile applications for Android and iOS. Depending on project requirements, services include application planning, UI/UX design, cross-platform development, API integration, testing, deployment and maintenance.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        { '@type': 'Place', name: 'International markets' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        '@id': `${CANONICAL_URL}#service-catalog`,
        name: 'Hybrid App Development Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Custom Hybrid App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Flutter App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'React Native App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Enterprise Mobile App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'eCommerce App Development' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'ERP and CRM Mobile Integration' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Mobile UI/UX Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Hybrid App Maintenance and Support' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Hybrid App Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Hybrid App Development service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5386). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /hybrid-app-development so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Hybrid App Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Grehasoft offers hybrid app development services in Kochi for Android and iOS, using Flutter and React Native. Serving Kerala, India and global clients.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function HybridAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(HYBRID_APP_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[hybrid-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[hybrid-app-development-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(HYBRID_APP_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Hybrid App Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5386.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(HYBRID_APP_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? HYBRID_APP_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
