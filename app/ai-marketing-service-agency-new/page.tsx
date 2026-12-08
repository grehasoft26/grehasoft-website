import type { Metadata } from 'next';
import { cache } from 'react';
import { getService } from '@/lib/backend-api';
import {
  faqItemsFromSections,
  prepareAcfJsonLd,
  resolveServiceSchema,
  withServiceBreadcrumb,
  withVisibleFaqs,
} from '@/lib/schema';
import {
  buildPageMetadata,
  readWordPressCanonical,
  resolveServiceCanonicalUrl,
} from '@/lib/seo';
import {
  resolveFlexibleLayoutForService,
  type WordPressServiceSectionsRecord,
} from '@/lib/service-sections/wordpress';
import { JsonLdList } from '@/components/seo/JsonLd';
import ServiceSections from '@/components/service-sections/ServiceSections';

const SERVICE_SLUG = 'ai-marketing-service-agency';
const EXPECTED_WP_SERVICE_ID = 7634;
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}-new`;

export const revalidate = 300;

interface AiMarketingServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/**
 * Deduplicated per-render loader for `/ai-marketing-service-agency-new`.
 *
 * Fetches live WordPress Services CPT entry ID 7634 (`slug: ai-marketing-service-agency`)
 * directly via `getService('ai-marketing-service-agency')` and resolves flexible sections
 * with `resolveFlexibleLayoutForService`. Never silently substitutes local fixture data.
 */
const getAiMarketingPreviewData = cache(async () => {
  const service = (await getService(SERVICE_SLUG)) as AiMarketingServiceRecord | null;

  if (!service) {
    throw new Error(
      `[ai-marketing-service-agency-new] WordPress service "${SERVICE_SLUG}" (ID ${EXPECTED_WP_SERVICE_ID}) could not be loaded.`,
    );
  }

  if (service.id !== EXPECTED_WP_SERVICE_ID) {
    console.warn(
      `[ai-marketing-service-agency-new] Expected WordPress service ID ${EXPECTED_WP_SERVICE_ID}, received ${service.id}.`,
    );
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[ai-marketing-service-agency-new] skipped WordPress flexible section rows:', flexible.issues);
  }

  if (!flexible.useFlexible || flexible.sections.length === 0) {
    throw new Error(
      `[ai-marketing-service-agency-new] WordPress service ${service.id} did not return valid flexible sections.`,
    );
  }

  const canonical = resolveServiceCanonicalUrl(
    readWordPressCanonical(service),
    `/${SERVICE_SLUG}`,
    SCHEMA_SOURCE,
  );

  return {
    service,
    serviceId: service.id,
    sections: flexible.sections,
    featuredMedia: flexible.featuredMedia,
    canonical,
  };
});

/**
 * Isolated noindex preview of the flexible AI Marketing service page backed by WordPress Service 7634.
 * Explicitly `noindex, nofollow` and canonicalised to `/ai-marketing-service-agency`.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { service } = await getAiMarketingPreviewData();

  return {
    ...buildPageMetadata({
      path: `/${SERVICE_SLUG}`,
      yoast: service.yoast_head_json,
      wpCanonical: readWordPressCanonical(service),
      canonicalSource: SCHEMA_SOURCE,
      fallbackTitle: service.title?.rendered,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function AiMarketingFlexiblePreviewPage() {
  const { service, serviceId, sections, featuredMedia, canonical } =
    await getAiMarketingPreviewData();

  const preparedAcf = prepareAcfJsonLd(service.acf?.schema_json, SCHEMA_SOURCE, canonical);
  const { document: acfSchema } = resolveServiceSchema({
    wpRawSchema: preparedAcf,
    fallbackSchema: null,
    expectedCanonicalUrl: canonical,
    source: SCHEMA_SOURCE,
  });
  const flexibleSchema = withServiceBreadcrumb(
    withVisibleFaqs(acfSchema, faqItemsFromSections(sections), canonical, SCHEMA_SOURCE),
    sections,
    canonical,
    service.title?.rendered ?? 'AI Marketing Services',
  );

  return (
    <>
      <JsonLdList documents={flexibleSchema} />
      <main
        className="min-h-screen bg-white"
        data-sections-source="wordpress-services"
        data-wp-cpt="services"
        data-wp-service-id={String(serviceId)}
        data-sections-count={String(sections.length)}
      >
        {featuredMedia ? (
          <ServiceSections sections={sections} featuredMedia={featuredMedia} />
        ) : (
          <ServiceSections sections={sections} />
        )}
      </main>
    </>
  );
}
