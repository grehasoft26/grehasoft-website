import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const MOBILE_APP_SERVICE_ID = 5475;
const CANONICAL_URL = absoluteUrl('/mobile-app-development');

/**
 * Approved Mobile App Development JSON-LD graph for cutover alignment (no legacy schema_json,
 * no FAQPage, no trailing slashes, verified sitewide #localbusiness provider entity, and
 * 7-item OfferCatalog aligned 1:1 with visible Section 04 service offerings).
 */
const MOBILE_APP_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Mobile App Development Company in Kochi | Grehasoft',
      description:
        'Build custom Android, iOS and cross-platform apps with Grehasoft. Based in Kochi, Kerala, we serve businesses across India and international markets.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Mobile App Development Services',
      serviceType: 'Mobile application development',
      description:
        'Grehasoft provides mobile app development services for businesses in Kochi, Kerala, across India and international markets. Services include Android, iOS, cross-platform mobile applications, progressive web apps, enterprise applications, custom utility applications and existing mobile app modernisation.',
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
        name: 'Mobile App Development Services',
        itemListElement: [
          {
            '@type': 'Offer',
            name: 'Android App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#android-app-development`,
              name: 'Android App Development',
              serviceType: 'Android application development',
              description:
                'Custom Android applications built using Kotlin, Java and the Android SDK for different device and business requirements.',
            },
          },
          {
            '@type': 'Offer',
            name: 'iOS App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#ios-app-development`,
              name: 'iOS App Development',
              serviceType: 'iOS application development',
              description:
                'Applications for Apple devices using Swift and suitable Apple development frameworks.',
            },
          },
          {
            '@type': 'Offer',
            name: 'Cross-Platform App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#cross-platform-app-development`,
              name: 'Cross-Platform App Development',
              serviceType: 'Cross-platform mobile application development',
              description:
                'Cross-platform applications using Flutter and React Native where suitable for Android and iOS requirements.',
            },
          },
          {
            '@type': 'Offer',
            name: 'Progressive Web App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#progressive-web-app-development`,
              name: 'Progressive Web App Development',
              serviceType: 'Progressive web application development',
              description:
                'Browser-based applications offering app-like experiences on supported devices.',
            },
          },
          {
            '@type': 'Offer',
            name: 'Enterprise and Business App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#enterprise-business-apps`,
              name: 'Enterprise and Business App Development',
              serviceType: 'Enterprise mobile application development',
              description:
                'Business applications supporting internal workflows, employee access, field operations, reporting and integrations with existing business systems.',
            },
          },
          {
            '@type': 'Offer',
            name: 'Custom Utility App Development',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#custom-utility-applications`,
              name: 'Custom Utility App Development',
              serviceType: 'Custom utility application development',
              description:
                'Applications for specific tasks, calculations, tools, interactions or device integrations based on clearly defined requirements.',
            },
          },
          {
            '@type': 'Offer',
            name: 'Existing Mobile App Modernisation',
            itemOffered: {
              '@type': 'Service',
              '@id': `${CANONICAL_URL}#existing-mobile-app-modernisation`,
              name: 'Existing Mobile App Modernisation',
              serviceType: 'Mobile application modernisation',
              description:
                'Improving existing mobile applications through codebase evaluation, interface improvements, dependency updates or targeted redevelopment.',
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
        { '@type': 'ListItem', position: 2, name: 'Mobile App Development', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Mobile App Development service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5475). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /mobile-app-development so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Mobile App Development Company in Kochi | Grehasoft',
  description:
    'Build custom Android, iOS and cross-platform apps with Grehasoft. Based in Kochi, Kerala, we serve businesses across India and international markets.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function MobileAppDevelopmentPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(MOBILE_APP_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[mobile-app-development-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[mobile-app-development-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(MOBILE_APP_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Mobile App Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5475.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(MOBILE_APP_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? MOBILE_APP_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
