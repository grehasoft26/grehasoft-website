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
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}`;

// Preserves the existing production ISR cadence. Content comes directly from
// WordPress Services CPT entry 7634 via NestJS `GET /services/ai-marketing-service-agency`.
export const revalidate = 60;

interface AiMarketingServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/** One NestJS/WordPress request per render, shared by generateMetadata and the page. */
const getAiMarketingServiceData = cache(async () => {
  const service = (await getService(SERVICE_SLUG)) as AiMarketingServiceRecord | null;

  if (!service) {
    throw new Error(
      `[ai-marketing-service-agency] WordPress service "${SERVICE_SLUG}" (ID ${EXPECTED_WP_SERVICE_ID}) could not be loaded.`,
    );
  }

  if (service.id !== EXPECTED_WP_SERVICE_ID) {
    console.warn(
      `[ai-marketing-service-agency] Expected WordPress service ID ${EXPECTED_WP_SERVICE_ID}, received ${service.id}.`,
    );
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[ai-marketing-service-agency] skipped WordPress flexible section rows:', flexible.issues);
  }

  if (!flexible.useFlexible || flexible.sections.length === 0) {
    throw new Error(
      `[ai-marketing-service-agency] WordPress service ${service.id} did not return valid flexible sections.`,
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

export async function generateMetadata(): Promise<Metadata> {
  const { service } = await getAiMarketingServiceData();

  // Production route omits any noindex/nofollow override so it remains indexable.
  return buildPageMetadata({
    path: `/${SERVICE_SLUG}`,
    yoast: service.yoast_head_json,
    wpCanonical: readWordPressCanonical(service),
    canonicalSource: SCHEMA_SOURCE,
    fallbackTitle: service.title?.rendered,
  });
}

export default async function AiMarketingServiceAgencyPage() {
  const { service, serviceId, sections, featuredMedia, canonical } =
    await getAiMarketingServiceData();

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
