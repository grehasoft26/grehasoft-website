import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd, servicePageJsonLd, withServiceBreadcrumb } from '@/lib/schema';
import JsonLd, { JsonLdList } from '@/components/seo/JsonLd';

const WEBSITE_DESIGN_SERVICE_ID = 4737;
const CANONICAL_URL = absoluteUrl('/website-design');

const WEBSITE_DESIGN_SCHEMA_GRAPH = servicePageJsonLd({
  url: CANONICAL_URL,
  name: 'Website Design Services',
  serviceType: 'Website Design',
  description:
    'Responsive, SEO-friendly website design services tailored to business requirements across Kochi, Kerala, India and international markets.',
});

/**
 * Phase D preview of the flexible Website Design page, rendered from live WordPress REST API data
 * (`acf.service_sections_json` on post 4737). Not linked from the site and not in the sitemap.
 * Explicitly noindex/nofollow and canonicalises to /website-design so it never competes with the
 * production route. Remove this route once the pilot switches over.
 */
export const metadata: Metadata = {
  title: 'Website Design (Preview) | Grehasoft',
  robots: { index: false, follow: false },
  alternates: { canonical: absoluteUrl('/website-design') },
};

export const revalidate = 300;

export default async function WebsiteDesignPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(WEBSITE_DESIGN_SERVICE_ID, {
    revalidate,
    includeFeaturedMedia: true,
  });

  if (result.issues.length > 0) {
    console.warn('[website-design-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[website-design-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(WEBSITE_DESIGN_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Website Design sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 4737.'}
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
      <JsonLdList documents={withServiceBreadcrumb([WEBSITE_DESIGN_SCHEMA_GRAPH], result.sections, CANONICAL_URL)} />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? WEBSITE_DESIGN_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections
          sections={result.sections}
          {...(result.featuredMedia ? { featuredMedia: result.featuredMedia } : {})}
        />
      </main>
    </>
  );
}
