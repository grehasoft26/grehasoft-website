import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const GRAPHIC_DESIGN_SERVICE_ID = 5028;
const CANONICAL_URL = absoluteUrl('/graphic-design');

/**
 * Approved Graphic Design JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity).
 */
const GRAPHIC_DESIGN_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Graphic Design Company in Kochi, Kerala | Grehasoft',
      description:
        'Looking for a graphic design company in Kochi, Kerala? Get logo design, branding, brochures, social media creatives, banners, packaging and print design from Grehasoft.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Graphic Design Services',
      serviceType: 'Graphic Design',
      description:
        'Grehasoft provides graphic design services including logo and brand identity design, brochure and corporate collateral design, social media creative design, poster and banner design, packaging and label design, corporate presentation design, print design and digital graphic design.',
      url: CANONICAL_URL,
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'State', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Graphic Design', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Graphic Design service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5028). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /graphic-design so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Graphic Design Company in Kochi, Kerala | Grehasoft',
  description:
    'Looking for a graphic design company in Kochi, Kerala? Get logo design, branding, brochures, social media creatives, banners, packaging and print design from Grehasoft.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function GraphicDesignPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(GRAPHIC_DESIGN_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[graphic-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[graphic-design-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(GRAPHIC_DESIGN_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Graphic Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5028.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(GRAPHIC_DESIGN_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? GRAPHIC_DESIGN_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
