import type { Metadata } from 'next';
import { cache } from 'react';
import { getService } from '@/lib/backend-api';
import { leadGenerationContent } from '@/lib/content/lead-generation';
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
import { adaptSections } from '@/lib/service-sections/adapters';
import {
  resolveFlexibleLayoutForService,
  type WordPressServiceSectionsRecord,
} from '@/lib/service-sections/wordpress';
import { JsonLdList } from '@/components/seo/JsonLd';
import ServiceSections from '@/components/service-sections/ServiceSections';
import leadGenerationRows from '@/wordpress/content/lead-generation-service-sections-import.json';

const SERVICE_SLUG = 'lead-generation-services';
const WP_SERVICE_ID = 7633;
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}-new`;

export const revalidate = 300;

interface LeadGenerationServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/**
 * Deduplicated per-render loader for the `/lead-generation-services-new` flexible preview.
 *
 * Fetches the live WordPress `services` CPT entry (Post ID 7633, slug `lead-generation-services`)
 * via `getService('lead-generation-services')` and resolves flexible sections using the shared
 * `resolveFlexibleLayoutForService` helper. Falls back to the local import fixture only if
 * WordPress/NestJS is unreachable (e.g. offline build).
 */
const getLeadGenerationPreviewData = cache(async () => {
  let service: LeadGenerationServiceRecord | null = null;
  try {
    service = (await getService(SERVICE_SLUG)) as LeadGenerationServiceRecord | null;
  } catch (error) {
    console.warn('[lead-generation-services-new] Failed to load WordPress service 7633:', error);
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[lead-generation-services-new] skipped WordPress flexible section rows:', flexible.issues);
  }

  const useWordPressFlexible = flexible.useFlexible && flexible.sections.length > 0;
  const adaptedFallback = useWordPressFlexible ? null : adaptSections(leadGenerationRows);

  if (adaptedFallback && adaptedFallback.issues.length > 0) {
    console.warn('[lead-generation-services-new] skipped fallback section rows:', adaptedFallback.issues);
  }

  const sections = useWordPressFlexible ? flexible.sections : adaptedFallback!.sections;
  const canonical = resolveServiceCanonicalUrl(
    readWordPressCanonical(service),
    `/${SERVICE_SLUG}`,
    SCHEMA_SOURCE,
  );

  return {
    service,
    serviceId: service?.id ?? WP_SERVICE_ID,
    source: useWordPressFlexible ? ('wordpress-services' as const) : ('local-json-fallback' as const),
    sections,
    featuredMedia: flexible.featuredMedia,
    canonical,
  };
});

/**
 * Isolated preview of the flexible Lead Generation service page backed by WordPress Service ID 7633.
 * Explicitly `noindex, nofollow` and canonicalised to `/lead-generation-services`
 * so it never competes with the active production route.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { service } = await getLeadGenerationPreviewData();

  return {
    ...buildPageMetadata({
      path: `/${SERVICE_SLUG}`,
      yoast: service?.yoast_head_json,
      wpCanonical: readWordPressCanonical(service),
      canonicalSource: SCHEMA_SOURCE,
      fallbackTitle: service?.title?.rendered ?? leadGenerationContent.seo.title,
      fallbackDescription: leadGenerationContent.seo.description,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function LeadGenerationFlexiblePreviewPage() {
  const { service, serviceId, source, sections, featuredMedia, canonical } =
    await getLeadGenerationPreviewData();

  const preparedAcf = prepareAcfJsonLd(service?.acf?.schema_json, SCHEMA_SOURCE, canonical);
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
    service?.title?.rendered ?? 'Lead Generation Services',
  );

  return (
    <>
      <JsonLdList documents={flexibleSchema} />
      <main
        className="min-h-screen bg-white"
        data-sections-source={source}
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
