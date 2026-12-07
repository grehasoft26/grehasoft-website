import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const TECHNOLOGY_SERVICES_ID = 5477;
const CANONICAL_URL = absoluteUrl('/technology-services');

/**
 * Approved Technology Services JSON-LD graph for cutover alignment (Pair A metadata,
 * verified sitewide #localbusiness provider entity, #website entity, original 5-item
 * OfferCatalog, no FAQPage, no legacy acf.schema_json injection).
 */
const TECHNOLOGY_SERVICES_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Technology Services Company in Kochi, Kerala | Grehasoft',
      description:
        'Grehasoft, a technology services company in Kochi, Kerala, offers backend, frontend, database, server, cloud and workflow automation services. Discuss your project.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Technology Services',
      url: CANONICAL_URL,
      serviceType: 'Technology Services',
      description:
        'Grehasoft provides technology services from Kochi, Kerala, including backend development, frontend development, database solutions, server and cloud services, and workflow automation for businesses across Kerala, India and international markets.',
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
        name: 'Technology Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Backend Development',
              serviceType: 'Backend Development',
              description:
                'Backend development for server-side application logic, APIs, data processing and application integrations based on project requirements.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Frontend Development',
              serviceType: 'Frontend Development',
              description:
                'Frontend development for responsive user interfaces and web application experiences based on project requirements.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Databases',
              serviceType: 'Database Development and Management',
              description:
                'Database design, data modelling, management and query optimisation to support application data requirements.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Server & Cloud',
              serviceType: 'Server and Cloud Services',
              description:
                'Server and cloud infrastructure, application hosting, deployment and operational support according to project requirements.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Workflow Automation',
              serviceType: 'Workflow Automation',
              description:
                'Workflow automation to streamline repetitive business processes and reduce manual work where appropriate.',
            },
          },
        ],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: absoluteUrl('/services') },
        { '@type': 'ListItem', position: 3, name: 'Technology Services', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Technology Services page, rendered from live WordPress REST
 * API data (`acf.service_sections_json` on post 5477). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /technology-services so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Technology Services Company in Kochi, Kerala | Grehasoft',
  description:
    'Grehasoft, a technology services company in Kochi, Kerala, offers backend, frontend, database, server, cloud and workflow automation services. Discuss your project.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function TechnologyServicesPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(TECHNOLOGY_SERVICES_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[technology-services-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[technology-services-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(TECHNOLOGY_SERVICES_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Technology Services sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5477.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(TECHNOLOGY_SERVICES_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? TECHNOLOGY_SERVICES_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
