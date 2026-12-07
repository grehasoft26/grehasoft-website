import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const INVENTORY_MANAGEMENT_SERVICE_ID = 5380;
const CANONICAL_URL = absoluteUrl('/inventory-management-software');

/**
 * Approved Inventory Management Software preview JSON-LD graph containing WebPage,
 * Service, and BreadcrumbList linked to sitewide #localbusiness and #website entities.
 */
const INVENTORY_MANAGEMENT_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Inventory Management Software Development Company in Kochi | Grehasoft',
      description:
        'Need custom inventory management software in Kochi? Grehasoft develops solutions for stock tracking, purchasing and reporting across Kerala, India and worldwide.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Custom Inventory Management Software Development',
      alternateName: 'Inventory Management System Development',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft develops custom inventory management software in Kochi for stock tracking, purchasing, inventory control, reporting and business workflow requirements. Serving businesses across Kerala, India and international markets.',
      serviceType: 'Inventory Management Software Development',
      category: 'Custom Software Development',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'State', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      audience: {
        '@type': 'Audience',
        audienceType: 'Businesses seeking custom inventory management software',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: absoluteUrl('/services') },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Inventory Management Software',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Isolated preview of the flexible Inventory Management Software service page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5380). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /inventory-management-software so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Inventory Management Software Development Company in Kochi | Grehasoft',
  description:
    'Need custom inventory management software in Kochi? Grehasoft develops solutions for stock tracking, purchasing and reporting across Kerala, India and worldwide.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function InventoryManagementSoftwarePreviewPage() {
  const result = await fetchWordPressServiceSectionsById(INVENTORY_MANAGEMENT_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn(
      '[inventory-management-software-new] skipped WordPress section rows:',
      result.issues
    );
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[inventory-management-software-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(INVENTORY_MANAGEMENT_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Inventory Management Software sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5380.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(INVENTORY_MANAGEMENT_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? INVENTORY_MANAGEMENT_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
