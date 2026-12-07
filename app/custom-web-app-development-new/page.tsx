import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const CUSTOM_WEB_APP_SERVICE_ID = 5375;
const CANONICAL_URL = absoluteUrl('/custom-web-app-development');

/**
 * Approved Custom Web Application Development JSON-LD graph for cutover alignment (verified
 * sitewide #localbusiness provider and #website entities, exact 8-item OfferCatalog, International
 * markets areaServed, no FAQPage, no legacy acf.schema_json).
 */
const CUSTOM_WEB_APP_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Web Application Development Company in Kochi, Kerala | Grehasoft',
      description:
        'Need a custom web app in Kochi? Grehasoft builds business applications to streamline workflows and connect systems across Kerala, India and global markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Custom Web Application Development Services',
      serviceType: 'Custom Web Application Development',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft develops custom web applications and business software, including ERP systems, CRM applications, learning management systems, booking systems, inventory management systems, business tools and API integrations.',
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Custom Web Application Development Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Custom Web Application Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'ERP Application Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'CRM Application Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Learning Management System (LMS) Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Booking System Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Inventory Management System Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Custom Business Tools Development',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'API Integration Services',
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
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Custom Web Application Development',
          item: CANONICAL_URL,
        },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Web Application Development service page, rendered from live
 * WordPress REST API data (`acf.service_sections_json` on post 5375). Not linked from navigation
 * and excluded from the sitemap. Explicitly noindex/nofollow and canonicalises to
 * /custom-web-app-development so it never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Web Application Development Company in Kochi, Kerala | Grehasoft',
  description:
    'Need a custom web app in Kochi? Grehasoft builds business applications to streamline workflows and connect systems across Kerala, India and global markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function CustomWebAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(CUSTOM_WEB_APP_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[custom-web-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[custom-web-app-development-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(CUSTOM_WEB_APP_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Web Application Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5375.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(CUSTOM_WEB_APP_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? CUSTOM_WEB_APP_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
