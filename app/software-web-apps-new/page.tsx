import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { adaptSections } from '@/lib/service-sections/adapters';
import ServiceSections from '@/components/service-sections/ServiceSections';
import softwareRows from '@/wordpress/content/software-web-apps-service-sections-import.json';
import { faqItemsFromSections, faqPageJsonLd, servicePageJsonLd, withServiceBreadcrumb } from '@/lib/schema';
import JsonLd, { JsonLdList } from '@/components/seo/JsonLd';

const SOFTWARE_SERVICE_ID = 5476;
// The page's current, active URL. The proposed final URL is deliberately not used before the URL migration phase.
const CANONICAL_URL = absoluteUrl('/software-web-apps');

const SOFTWARE_SCHEMA_GRAPH = servicePageJsonLd({
  url: CANONICAL_URL,
  name: 'Software Development Services',
  serviceType: 'Software Development',
  description:
    'Custom software, web applications, enterprise systems, SaaS platforms, CRM, ERP, cloud solutions and API integrations for businesses across Kochi, Kerala, India and international markets.',
  webPageName: 'Software Development Company in Kochi, Kerala | Grehasoft',
});

/**
 * Temporary local preview of the flexible Software Development page (WordPress post 5476).
 *
 * The sections come from the local import file (wordpress/content/software-web-apps-service-sections-import.json)
 * because the post has not been migrated: its `layout_type` is still "main" and `service_sections_json` is empty.
 *
 * Not linked from navigation and not in the sitemap. Explicitly noindex/nofollow and canonicalised to the active
 * production route. No structured data is emitted here: the page's current schema describes the old content and the
 * approved Service schema is applied separately, after content approval.
 */
export const metadata: Metadata = {
  title: 'Software Development Company in Kochi, Kerala | Grehasoft',
  robots: { index: false, follow: false },
  alternates: { canonical: CANONICAL_URL },
};

export default function SoftwareWebAppsPreviewPage() {
  const { sections, issues } = adaptSections(softwareRows);
  if (issues.length > 0) {
    console.warn('[software-web-apps-new] skipped section rows:', issues);
  }

  return (
    <>
      <JsonLdList documents={withServiceBreadcrumb([SOFTWARE_SCHEMA_GRAPH], sections, CANONICAL_URL)} />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="local-json"
        data-service-id={String(SOFTWARE_SERVICE_ID)}
        data-sections-count={String(sections.length)}
      >
        <ServiceSections sections={sections} />
      </main>
    </>
  );
}
