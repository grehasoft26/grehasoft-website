import type { Metadata } from 'next';
import { getService } from '@/lib/backend-api';
import { absoluteUrl } from '@/lib/seo';
import { faqItemsFromSections, prepareAcfJsonLd, withVisibleFaqs } from '@/lib/schema';
import { JsonLdList } from '@/components/seo/JsonLd';
import { adaptSections } from '@/lib/service-sections/adapters';
import { extractFeaturedMediaFromRecord } from '@/lib/service-sections/wordpress';
import type { IntroSplitSection, ServiceSection } from '@/lib/service-sections/types';
import ServiceSections from '@/components/service-sections/ServiceSections';
import brandingRows from '@/wordpress/content/branding-and-graphic-design-service-sections-import.json';

const BRANDING_SERVICE_SLUG = 'branding-and-graphic-design';
const BRANDING_SERVICE_ID = 5474;
const CANONICAL_URL = absoluteUrl(`/${BRANDING_SERVICE_SLUG}`);

/**
 * Temporary local preview of the flexible Branding and Graphic Design page.
 *
 * Unlike the other `-new` previews, the sections come from the local import file
 * (wordpress/content/branding-and-graphic-design-service-sections-import.json), because the WordPress post (5474)
 * has not been migrated: its `layout_type` is still "main" and `service_sections_json` is empty. The live record is
 * only read for the featured image, the Yoast title/description and the existing schema graph.
 *
 * Not linked from navigation and not in the sitemap. Explicitly noindex/nofollow and canonicalised to the production
 * route so it never competes with it.
 */
export async function generateMetadata(): Promise<Metadata> {
  let yoast: { title?: string; description?: string } | undefined;
  try {
    yoast = (await getService(BRANDING_SERVICE_SLUG))?.yoast_head_json;
  } catch {
    yoast = undefined;
  }
  return {
    title: yoast?.title || 'Branding Agency in Kochi, Kerala',
    ...(yoast?.description ? { description: yoast.description } : {}),
    robots: { index: false, follow: false },
    alternates: { canonical: CANONICAL_URL },
  };
}

export const revalidate = 300;

/** Uses the live WordPress Featured Image (URL and size) for the intro; keeps the page's alt text when WordPress has none. */
function withFeaturedImage(sections: ServiceSection[], record: unknown): ServiceSection[] {
  const media = extractFeaturedMediaFromRecord(record as Parameters<typeof extractFeaturedMediaFromRecord>[0]);
  if (!media) return sections;
  return sections.map((section) => {
    if (section.layout !== 'intro_split' || section.settings.id !== 'branding-intro') return section;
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

export default async function BrandingAndGraphicDesignPreviewPage() {
  const { sections: adapted, issues } = adaptSections(brandingRows);
  if (issues.length > 0) {
    console.warn('[branding-and-graphic-design-new] skipped section rows:', issues);
  }

  let service: { acf?: { schema_json?: unknown } } | null = null;
  try {
    service = await getService(BRANDING_SERVICE_SLUG);
  } catch (error) {
    // The sections are local, so the preview still renders; only the live image and schema are unavailable.
    console.warn('[branding-and-graphic-design-new] could not load the WordPress record:', error);
  }

  const sections = service ? withFeaturedImage(adapted, service) : adapted;
  // The page's ACF schema graph with its FAQPage rebuilt from the FAQs shown on the page (lib/schema).
  const schema = withVisibleFaqs(
    prepareAcfJsonLd(service?.acf?.schema_json, BRANDING_SERVICE_SLUG + '-new'),
    faqItemsFromSections(sections),
    CANONICAL_URL,
    BRANDING_SERVICE_SLUG + '-new',
  );

  return (
    <>
      <JsonLdList documents={schema} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="local-json"
        data-service-id={String(BRANDING_SERVICE_ID)}
        data-sections-count={String(sections.length)}
      >
        <ServiceSections sections={sections} />
      </main>
    </>
  );
}
