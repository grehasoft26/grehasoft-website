import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd, servicePageJsonLd, withServiceBreadcrumb } from '@/lib/schema';
import JsonLd, { JsonLdList } from '@/components/seo/JsonLd';

const STATIC_HTML_WEBSITES_SERVICE_ID = 5332;
const CANONICAL_URL = absoluteUrl('/static-html-websites');

const STATIC_HTML_WEBSITES_SCHEMA_GRAPH = servicePageJsonLd({
  url: CANONICAL_URL,
  name: 'Static Website Development Services',
  serviceType: 'Static Website Development',
  description:
    'Fast, secure and SEO-friendly static HTML website development services for startups and businesses across Kochi, Kerala, India and international markets.',
});

/**
 * Temporary preview of the flexible Static HTML Website Development page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5332). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /static-html-websites so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Static HTML Website Development (Preview) | Grehasoft',
  robots: { index: false, follow: false },
  alternates: { canonical: absoluteUrl('/static-html-websites') },
};

export const revalidate = 300;

export default async function StaticHtmlWebsitesPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(STATIC_HTML_WEBSITES_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[static-html-websites-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[static-html-websites-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(STATIC_HTML_WEBSITES_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Static HTML Website Development sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5332.'}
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
      <JsonLdList documents={withServiceBreadcrumb([STATIC_HTML_WEBSITES_SCHEMA_GRAPH], result.sections, CANONICAL_URL)} />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? STATIC_HTML_WEBSITES_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
