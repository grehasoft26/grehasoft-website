import type { Metadata } from 'next';
import { getLogoGallery } from '@/lib/api';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const LOGO_DESIGN_SERVICE_ID = 5226;
const CANONICAL_URL = absoluteUrl('/logo-design');

/**
 * Approved Logo Design JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity).
 */
const LOGO_DESIGN_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Logo Design Company in Kochi | Custom Logo Design | Grehasoft',
      description:
        'Looking for a logo design company in Kochi? Grehasoft creates custom logos with strategic concepts, scalable files and brand identity support for growing businesses.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Logo Design Services',
      serviceType: 'Logo Design',
      url: CANONICAL_URL,
      description:
        'Custom logo design services for startups, growing businesses and established brands in Kochi, Kerala, India and international markets.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'State', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
      ],
      category: ['Logo Design', 'Brand Identity Design', 'Visual Identity Design'],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Logo Design Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Custom Logo Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Business Logo Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Corporate Logo Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Startup Logo Design' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Logo Redesign and Rebranding' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Brand Identity and Logo Guidelines' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Digital and Print Logo Design' } },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Logo Design', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Logo Design service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5226) alongside the dynamic `logo_gallery`
 * CPT. Not linked from navigation and excluded from the sitemap. Explicitly noindex/nofollow
 * and canonicalises to /logo-design so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Logo Design Company in Kochi | Custom Logo Design | Grehasoft',
  description:
    'Looking for a logo design company in Kochi? Grehasoft creates custom logos with strategic concepts, scalable files and brand identity support for growing businesses.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function LogoDesignPreviewPage() {
  const [result, logoGallery] = await Promise.all([
    fetchWordPressServiceSectionsById(LOGO_DESIGN_SERVICE_ID, { revalidate }),
    getLogoGallery(),
  ]);

  if (result.issues.length > 0) {
    console.warn('[logo-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[logo-design-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(LOGO_DESIGN_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Logo Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5226.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(LOGO_DESIGN_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? LOGO_DESIGN_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} logoGallery={logoGallery} />
      </main>
    </>
  );
}
