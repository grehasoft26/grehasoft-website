import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { fetchWordPressServiceSectionsById } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';
import { faqItemsFromSections, faqPageJsonLd, withServiceBreadcrumb } from '@/lib/schema';
import JsonLd, { JsonLdList } from '@/components/seo/JsonLd';

const FACEBOOK_ADS_SERVICE_ID = 5016;

/**
 * Temporary preview of the flexible Facebook Ads service page, rendered from live WordPress
 * REST API data (`acf.service_sections_json` on post 5016). Not linked from navigation and excluded
 * from the sitemap. Explicitly noindex/nofollow and canonicalises to /facebook so it
 * never competes with the production route.
 */
export const metadata: Metadata = {
  title: 'Facebook Ads Agency in Kochi | Meta Ads Services – Grehasoft',
  description:
    'Looking for a Facebook Ads Agency in Kochi, Kerala? Grehasoft helps businesses generate leads and sales with targeted Meta Ads and retargeting.',
  robots: { index: false, follow: false },
  alternates: { canonical: absoluteUrl('/facebook') },
};

export const revalidate = 300;

export default async function FacebookAdsPreviewPage() {
  const result = await fetchWordPressServiceSectionsById(FACEBOOK_ADS_SERVICE_ID, {
    revalidate,
  });

  if (result.issues.length > 0) {
    console.warn('[facebook-new] skipped WordPress section rows:', result.issues);
  }

  if (result.source !== 'wordpress' || result.sections.length === 0) {
    console.error('[facebook-new] failed to load WordPress flexible sections:', result.error);
    return (
      <main
        className="min-h-screen bg-slate-50 px-6 py-24"
        data-sections-source="error"
        data-service-id={String(FACEBOOK_ADS_SERVICE_ID)}
      >
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Preview Data Unavailable
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Could not load Facebook Ads service sections from WordPress
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {result.error || 'No valid flexible sections were returned for WordPress service 5016.'}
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
      <JsonLdList documents={withServiceBreadcrumb([], result.sections, absoluteUrl('/facebook'))} />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(result.sections), absoluteUrl('/facebook'))} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress"
        data-service-id={String(result.serviceId ?? FACEBOOK_ADS_SERVICE_ID)}
        data-sections-count={String(result.sections.length)}
      >
        <ServiceSections sections={result.sections} />
      </main>
    </>
  );
}
