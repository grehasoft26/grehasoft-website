import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';

const SEO_SERVICE_ID = 4788;

/**
 * Temporary preview of the flexible SEO Service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 4788). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /seo so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'SEO Company in Kochi, Kerala | Professional SEO Services | Grehasoft',
  description:
    'Grehasoft is an SEO company in Kochi, Kerala, offering technical, on-page, local and e-commerce SEO to improve organic visibility and enquiries.',
  robots: { index: false, follow: false },
  alternates: { canonical: absoluteUrl('/seo') },
};

export const revalidate = 300;

export default async function SeoPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(SEO_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[seo-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[seo-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(SEO_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load SEO service sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 4788.'}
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
    <main
      className="min-h-screen bg-white"
      data-sections-source="wordpress"
      data-service-id={String(result.serviceId ?? SEO_SERVICE_ID)}
      data-sections-count={String(result.sections.length)}
    >
      <ServiceSections sections={result.sections} />
    </main>
  );
}
