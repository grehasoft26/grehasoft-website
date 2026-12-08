import type { Metadata } from 'next';
import { cache } from 'react';
import { getService } from '@/lib/backend-api';
import { leadGenerationContent } from '@/lib/content/lead-generation';
import { buildLeadGenerationJsonLd } from '@/lib/lead-generation-schema';
import {
  faqItemsFromSections,
  prepareAcfJsonLd,
  reconcileSitewideEntities,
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
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}`;

// Preserves the existing production ISR cadence. Content comes from WordPress
// Services CPT entry 7633 via NestJS `GET /services/lead-generation-services`,
// with the local import fixture retained strictly as an outage/offline fallback.
export const revalidate = 60;

interface LeadGenerationServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/** One NestJS/WordPress request per render, shared by generateMetadata and the page. */
const getLeadGenerationServiceData = cache(async () => {
  let service: LeadGenerationServiceRecord | null = null;
  try {
    service = (await getService(SERVICE_SLUG)) as LeadGenerationServiceRecord | null;
  } catch (error) {
    console.error('[Lead generation] Failed to load WordPress service 7633:', error);
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[Lead generation] skipped WordPress flexible section rows:', flexible.issues);
  }

  const useWordPressFlexible = flexible.useFlexible && flexible.sections.length > 0;
  const adaptedFallback = useWordPressFlexible ? null : adaptSections(leadGenerationRows);

  if (!useWordPressFlexible) {
    console.warn('[Lead generation] WordPress service 7633 unavailable; using local fallback fixture.');
  }
  if (adaptedFallback && adaptedFallback.issues.length > 0) {
    console.warn('[Lead generation] skipped fallback section rows:', adaptedFallback.issues);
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

export async function generateMetadata(): Promise<Metadata> {
  const { service } = await getLeadGenerationServiceData();

  // Production route remains indexable (no robots noindex/nofollow override).
  return buildPageMetadata({
    path: `/${SERVICE_SLUG}`,
    yoast: service?.yoast_head_json,
    wpCanonical: readWordPressCanonical(service),
    canonicalSource: SCHEMA_SOURCE,
    fallbackTitle: service?.title?.rendered ?? leadGenerationContent.seo.title,
    fallbackDescription: leadGenerationContent.seo.description,
  });
}

export default async function LeadGenerationServicesPage() {
  const { service, serviceId, source, sections, featuredMedia, canonical } =
    await getLeadGenerationServiceData();

  const preparedAcf = prepareAcfJsonLd(service?.acf?.schema_json, SCHEMA_SOURCE, canonical);
  const fallbackSchema = reconcileSitewideEntities(
    buildLeadGenerationJsonLd({
      ...leadGenerationContent,
      seo: { ...leadGenerationContent.seo, canonical },
    }),
    SCHEMA_SOURCE,
  );
  const { document: resolvedSchema } = resolveServiceSchema({
    wpRawSchema: preparedAcf,
    fallbackSchema,
    expectedCanonicalUrl: canonical,
    source: SCHEMA_SOURCE,
  });
  const flexibleSchema = withServiceBreadcrumb(
    withVisibleFaqs(resolvedSchema, faqItemsFromSections(sections), canonical, SCHEMA_SOURCE),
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
