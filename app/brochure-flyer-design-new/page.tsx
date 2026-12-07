import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const BROCHURE_FLYER_SERVICE_ID = 5227;
const CANONICAL_URL = absoluteUrl('/brochure-flyer-design');

/**
 * Approved Brochure & Flyer Design JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, non-www canonical without trailing slash, verified sitewide #localbusiness provider).
 */
const BROCHURE_FLYER_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Brochure Design in Kochi, Kerala | Custom Flyer Design',
      description:
        'Get custom brochure and flyer design in Kochi, Kerala for corporate, product, tourism and promotional needs. Designs for print, digital and global markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Brochure & Flyer Design',
      serviceType: 'Brochure and Flyer Design',
      category: 'Graphic Design Services',
      description:
        'Brochure and flyer design services for corporate, company profile, product, service, tourism, real estate, institutional and promotional communication.',
      url: CANONICAL_URL,
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        {
          '@type': 'City',
          name: 'Kochi',
          containedInPlace: {
            '@type': 'State',
            name: 'Kerala',
            containedInPlace: {
              '@type': 'Country',
              name: 'India',
            },
          },
        },
        {
          '@type': 'State',
          name: 'Kerala',
          containedInPlace: {
            '@type': 'Country',
            name: 'India',
          },
        },
        { '@type': 'Country', name: 'India' },
        'Global Markets',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Brochure & Flyer Design Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Corporate Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Company Profile Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Product Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Service Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Real Estate Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Tourism Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Institutional Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Promotional Brochure Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Flyer Design' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Brochure & Flyer Design', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Brochure & Flyer Design service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5227). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /brochure-flyer-design so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Brochure Design in Kochi, Kerala | Custom Flyer Design',
  description:
    'Get custom brochure and flyer design in Kochi, Kerala for corporate, product, tourism and promotional needs. Designs for print, digital and global markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function BrochureFlyerDesignPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(BROCHURE_FLYER_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[brochure-flyer-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[brochure-flyer-design-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(BROCHURE_FLYER_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Brochure &amp; Flyer Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5227.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(BROCHURE_FLYER_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? BROCHURE_FLYER_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
