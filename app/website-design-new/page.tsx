import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { adaptSections } from '@/lib/service-sections/adapters';
import { websiteDesignSections } from '@/lib/service-sections/data/website-design';
import ServiceSections from '@/components/service-sections/ServiceSections';

/**
 * TEMPORARY Phase B preview of the flexible Website Design page, rendered from local data only (no WordPress/ACF).
 * Not linked from the site and not in the sitemap. It is explicitly noindex/nofollow and canonicalises to the live
 * /website-design page so it can never compete with it. Remove this route once the flexible template is connected
 * (Phase D) and the pilot switches over.
 */
export const metadata: Metadata = {
  title: 'Website Design (Preview) | Grehasoft',
  robots: { index: false, follow: false },
  alternates: { canonical: absoluteUrl('/website-design') },
};

export default function WebsiteDesignPreviewPage() {
  const { sections, issues } = adaptSections(websiteDesignSections);
  if (issues.length) console.warn('[website-design-new] skipped section rows:', issues);
  return (
    <main className="min-h-screen bg-white">
      <ServiceSections sections={sections} />
    </main>
  );
}
