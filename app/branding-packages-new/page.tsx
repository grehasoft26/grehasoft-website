import type { Metadata } from 'next';
import { getService } from '@/lib/backend-api';
import { absoluteUrl } from '@/lib/seo';
import { faqItemsFromSections, faqPageJsonLd, servicePageJsonLd, withServiceBreadcrumb } from '@/lib/schema';
import JsonLd, { JsonLdList } from '@/components/seo/JsonLd';
import { adaptSections } from '@/lib/service-sections/adapters';
import { extractFeaturedMediaFromRecord } from '@/lib/service-sections/wordpress';
import type { IntroSplitSection, ServiceSection } from '@/lib/service-sections/types';
import ServiceSections from '@/components/service-sections/ServiceSections';
import brandingPackagesRows from '@/wordpress/content/branding-packages-service-sections-import.json';

const BRANDING_PACKAGES_SLUG = 'branding-packages';
const BRANDING_PACKAGES_SERVICE_ID = 5224;
const CANONICAL_URL = absoluteUrl(`/${BRANDING_PACKAGES_SLUG}`);

const BRANDING_PACKAGES_SCHEMA_GRAPH = servicePageJsonLd({
  url: CANONICAL_URL,
  name: 'Branding Packages',
  serviceType: 'Branding Packages',
  description:
    'Grehasoft offers logo design, brand identity, corporate branding, visual identity, brand guidelines, stationery, and complete branding solutions across Kerala.',
  webPageName: 'Branding Packages in Kochi, Kerala | Grehasoft',
});

/**
 * Temporary local preview of the flexible Branding Packages page (WordPress post 5224).
 *
 * The sections come from the local import file (wordpress/content/branding-packages-service-sections-import.json)
 * because Post 5224 has not been migrated yet: its `layout_type` remains "branding" and `service_sections_json`
 * remains empty. The live WordPress record is only read for the Featured Image (Media ID 5778) and Yoast
 * title/description metadata.
 *
 * Not linked from navigation and not in the sitemap. Explicitly noindex/nofollow and canonicalised to the active
 * production route `/branding-packages`.
 */
export async function generateMetadata(): Promise<Metadata> {
  let yoast: { title?: string; description?: string } | undefined;
  try {
    yoast = (await getService(BRANDING_PACKAGES_SLUG))?.yoast_head_json;
  } catch {
    yoast = undefined;
  }
  return {
    title: yoast?.title || 'Branding Packages in Kochi, Kerala | Grehasoft',
    ...(yoast?.description ? { description: yoast.description } : {}),
    robots: { index: false, follow: false },
    alternates: { canonical: CANONICAL_URL },
  };
}

export const revalidate = 300;

/** Uses the live WordPress Featured Image (Media ID 5778) for the intro; keeps the fallback alt when WordPress has none. */
function withFeaturedImage(sections: ServiceSection[], record: unknown): ServiceSection[] {
  const media = extractFeaturedMediaFromRecord(record as Parameters<typeof extractFeaturedMediaFromRecord>[0]);
  if (!media) return sections;
  return sections.map((section) => {
    if (section.layout !== 'intro_split' || section.settings.id !== 'bp-intro') return section;
    const intro = section as IntroSplitSection;
    const fallbackAlt = intro.visual?.kind === 'image' ? intro.visual.alt : '';
    return {
      ...intro,
      visual: {
        kind: 'image',
        url: media.url,
        alt: media.alt || fallbackAlt,
        ...(media.width ? { width: media.width } : {}),
        ...(media.height ? { height: media.height } : {}),
      },
    };
  });
}

export default async function BrandingPackagesPreviewPage() {
  const { sections: adapted, issues } = adaptSections(brandingPackagesRows);
  if (issues.length > 0) {
    console.warn('[branding-packages-new] skipped section rows:', issues);
  }

  let service: unknown = null;
  try {
    service = await getService(BRANDING_PACKAGES_SLUG);
  } catch (error) {
    // Sections come from the local JSON import, so the preview still renders if the backend is unavailable.
    console.warn('[branding-packages-new] could not load the WordPress record:', error);
  }

  const sections = service ? withFeaturedImage(adapted, service) : adapted;

  return (
    <>
      <JsonLdList documents={withServiceBreadcrumb([BRANDING_PACKAGES_SCHEMA_GRAPH], sections, CANONICAL_URL)} />
      <JsonLd data={faqPageJsonLd(faqItemsFromSections(sections), CANONICAL_URL)} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="local-json"
        data-service-id={String(BRANDING_PACKAGES_SERVICE_ID)}
        data-sections-count={String(sections.length)}
      >
        <ServiceSections sections={sections} />
      </main>
    </>
  );
}
