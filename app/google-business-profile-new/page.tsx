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
const SCHEMA_SOURCE = `service/${SERVICE_SLUG}-new`;

export const revalidate = 300;

interface GbpServiceRecord extends WordPressServiceSectionsRecord {
  title?: { rendered?: string };
  yoast_canonical?: string;
  yoast_head_json?: Record<string, unknown>;
  acf?: WordPressServiceSectionsRecord['acf'] & {
    schema_json?: unknown;
  };
}

/**
 * Deduplicated per-render loader for `/google-business-profile-new`.
 *
 * Fetches live WordPress Services CPT entry ID 7635 (`slug: google-business-profile`)
 * directly via `getService('google-business-profile')` and resolves flexible sections
 * with `resolveFlexibleLayoutForService`. Never silently substitutes local fixture data.
 */
const getGbpPreviewData = cache(async () => {
  const service = (await getService(SERVICE_SLUG)) as GbpServiceRecord | null;

  if (!service) {
    throw new Error(
      `[google-business-profile-new] WordPress service "${SERVICE_SLUG}" (ID ${EXPECTED_WP_SERVICE_ID}) could not be loaded.`,
    );
  }

  if (service.id !== EXPECTED_WP_SERVICE_ID) {
    console.warn(
      `[google-business-profile-new] Expected WordPress service ID ${EXPECTED_WP_SERVICE_ID}, received ${service.id}.`,
    );
  }

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.issues.length > 0) {
    console.warn('[google-business-profile-new] skipped WordPress flexible section rows:', flexible.issues);
  }

  if (!flexible.useFlexible || flexible.sections.length === 0) {
    throw new Error(
      `[google-business-profile-new] WordPress service ${service.id} did not return valid flexible sections.`,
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
 * Isolated noindex preview of the flexible Google Business Profile service page
 * backed by WordPress Service 7635. Explicitly `noindex, nofollow` and canonicalised
 * to `/google-business-profile`.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { service } = await getGbpPreviewData();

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

export default async function GoogleBusinessProfileFlexiblePreviewPage() {
  const { service, serviceId, sections, featuredMedia, canonical } =
    await getGbpPreviewData();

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
