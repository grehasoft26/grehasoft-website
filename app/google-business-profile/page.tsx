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

const SERVICE_SLUG = 'google-business-profile';
const EXPECTED_WP_SERVICE_ID = 7635;
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}`;

// Preserves the existing production ISR cadence. Content comes directly from
// WordPress Services CPT entry 7635 via NestJS `GET /services/google-business-profile`.
export const revalidate = 60;

interface GbpServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/** One NestJS/WordPress request per render, shared by generateMetadata and the page. */
const getGoogleBusinessProfileServiceData = cache(async () => {
  const service = (await getService(SERVICE_SLUG)) as GbpServiceRecord | null;

  if (!service) {
    throw new Error(
      `[google-business-profile] WordPress service "${SERVICE_SLUG}" (ID ${EXPECTED_WP_SERVICE_ID}) could not be loaded.`,
    );
  }

  if (service.id !== EXPECTED_WP_SERVICE_ID) {
    console.warn(
      `[google-business-profile] Expected WordPress service ID ${EXPECTED_WP_SERVICE_ID}, received ${service.id}.`,
    );
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[google-business-profile] skipped WordPress flexible section rows:', flexible.issues);
  }

  if (!flexible.useFlexible || flexible.sections.length === 0) {
    throw new Error(
      `[google-business-profile] WordPress service ${service.id} did not return valid flexible sections.`,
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
  const { service } = await getGoogleBusinessProfileServiceData();

  // Production route omits any noindex/nofollow override so it remains indexable.
  const metadata = buildPageMetadata({
    path: '/google-business-profile',
    yoast: service.yoast_head_json,
    wpCanonical: readWordPressCanonical(service),
    canonicalSource: SCHEMA_SOURCE,
    fallbackTitle: service.title?.rendered,
  });

  return { ...metadata, openGraph: { ...metadata.openGraph, siteName: 'Grehasoft' } };
}

export default async function GoogleBusinessProfilePage() {
  const { service, serviceId, sections, featuredMedia, canonical } =
    await getGoogleBusinessProfileServiceData();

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
    service.title?.rendered ?? 'Google Business Profile',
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
