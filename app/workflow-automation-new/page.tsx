import type { Metadata } from 'next';
import { absoluteUrl, serializeJsonLd, SITE_URL } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

const WORKFLOW_AUTOMATION_SERVICE_ID = 5326;
const CANONICAL_URL = absoluteUrl('/workflow-automation');

/**
 * Approved Workflow Automation JSON-LD graph for cutover alignment (no-trailing-slash canonical,
 * verified sitewide #localbusiness provider and #website entities, exact 6-item serviceType array,
 * 8-item OfferCatalog, International markets areaServed, no FAQPage, no legacy acf.schema_json).
 */
const WORKFLOW_AUTOMATION_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: 'Workflow Automation Company in Kochi, Kerala | Grehasoft',
      description:
        'Need custom workflow automation in Kochi? Grehasoft streamlines approvals, reduces manual work and connects business systems across Kerala, India and worldwide.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${CANONICAL_URL}#service` },
      mainEntity: { '@id': `${CANONICAL_URL}#service` },
      breadcrumb: { '@id': `${CANONICAL_URL}#breadcrumb` },
    },
    {
      '@type': 'Service',
      '@id': `${CANONICAL_URL}#service`,
      name: 'Workflow Automation Services',
      url: CANONICAL_URL,
      mainEntityOfPage: { '@id': `${CANONICAL_URL}#webpage` },
      description:
        'Grehasoft provides workflow automation services to help businesses streamline repetitive tasks, automate approvals, connect compatible business systems and improve operational processes. Based in Kochi, Kerala, Grehasoft serves businesses across India and international markets.',
      serviceType: [
        'Workflow Automation',
        'Business Process Automation',
        'Custom Workflow Automation',
        'Approval Workflow Automation',
        'Workflow Integration',
        'Workflow Automation Software Development',
      ],
      provider: { '@id': `${SITE_URL}/#localbusiness` },
      areaServed: [
        { '@type': 'City', name: 'Kochi' },
        { '@type': 'AdministrativeArea', name: 'Kerala' },
        { '@type': 'Country', name: 'India' },
        'International markets',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Workflow Automation Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Business Process Automation',
              description:
                'Automation of suitable repetitive business tasks and multi-step operational processes.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Approval Workflow Automation',
              description:
                'Structured routing of business requests, approvals, notifications and pending actions.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'CRM Workflow Automation',
              description:
                'Automation of supported CRM processes, including lead assignment, notifications and follow-up tasks.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'ERP and Inventory Workflow Automation',
              description:
                'Automation of suitable operational tasks, inventory notifications and internal approvals across compatible systems.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Document Workflow Automation',
              description: 'Digital document routing, review, approval and workflow tracking.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'HR Workflow Automation',
              description:
                'Automation of suitable employee requests, onboarding steps and HR administrative workflows.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Customer Support Workflow Automation',
              description:
                'Workflow coordination for support ticket assignment, notifications, escalations and follow-up tasks.',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Custom Workflow Automation Software Development',
              description:
                'Custom workflow software development for business-specific processes, rules and integration requirements.',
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
        { '@type': 'ListItem', position: 3, name: 'Workflow Automation', item: CANONICAL_URL },
      ],
    },
  ],
};

/**
 * Temporary preview of the flexible Workflow Automation service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5326). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /workflow-automation so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Workflow Automation Company in Kochi, Kerala | Grehasoft',
  description:
    'Need custom workflow automation in Kochi? Grehasoft streamlines approvals, reduces manual work and connects business systems across Kerala, India and worldwide.',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export const revalidate = 300;

export default async function WorkflowAutomationPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(WORKFLOW_AUTOMATION_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[workflow-automation-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error(
      '[workflow-automation-new] failed to load WordPress flexible sections:',
      result.error
    );
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(WORKFLOW_AUTOMATION_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Workflow Automation sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error ||
              'No valid flexible sections were returned for WordPress service 5326.'}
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(WORKFLOW_AUTOMATION_SCHEMA_GRAPH) }}
      />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? WORKFLOW_AUTOMATION_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
