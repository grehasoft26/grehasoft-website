import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getLogoGallery } from '@/lib/api';
import { getService } from '@/lib/backend-api';
import { rewriteServiceUrlAliases } from '@/lib/internal-href';
import {
  buildPageMetadata,
  readWordPressCanonical,
  resolveServiceCanonicalUrl,
} from '@/lib/seo';
import {
  faqItemsFromLegacyAcf,
  faqItemsFromSections,
  prepareAcfJsonLd,
  resolveServiceSchema,
  withServiceBreadcrumb,
  withVisibleFaqs,
  type FaqItem,
} from '@/lib/schema';
import { JsonLdList } from '@/components/seo/JsonLd';
import { resolveFlexibleLayoutForService } from '@/lib/service-sections/wordpress';
import ServiceSections from '@/components/service-sections/ServiceSections';

import WebDesignTemplate from '@/components/templates/WebDesignTemplate';
import DigitalMarketingTemplate from '@/components/templates/DigitalMarketingTemplate';
import BrandingTemplate from '@/components/templates/BrandingTemplate';
import MobileAppTemplate from '@/components/templates/MobileAppTemplate';
import TechnologyTemplate from '@/components/templates/TechnologyTemplate';
import MainTemplate from '@/components/templates/MainTemplate';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// ISR: each service page is rendered on its first request (nothing is
// prerendered at build) and regenerated at most every 5 minutes. A failed
// regeneration keeps serving the last good page; backend errors are never
// turned into a cached 404 because only a backend 404 calls notFound().
export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

/** One backend/WordPress request per render, shared by generateMetadata and Page. */
const getCachedService = cache((slug: string) => getService(slug));

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const service = await getCachedService(slug);

    if (!service) return {};

    return buildPageMetadata({
      path: `/${slug}`,
      yoast: service?.yoast_head_json,
      wpCanonical: readWordPressCanonical(service),
      canonicalSource: `service/${slug}`,
      fallbackTitle: service?.title?.rendered,
    });
  } catch (error) {
    console.error('Metadata Error:', error);
    return {};
  }
}

export default async function Page({
  params,
}: PageProps) {
  const { slug } = await params;

  let service: any = null;

  try {
    service = await getCachedService(slug);
  } catch (error) {
    // Backend/network failure: surface as a server error, not a 404.
    console.error(
      'Error loading service data for slug:',
      slug,
      error
    );
    throw error;
  }

  if (!service) {
    notFound();
  }

  const acf = service.acf || {};

  // Hero Image (Pre-resolved by NestJS backend!)
  const heroImageUrl = service.heroImageUrl || '';

  // Schema from ACF `schema_json`, parsed and checked (not rendered when malformed) and reconciled with the sitewide
  // entities. Its FAQPage is rebuilt from the FAQs the page actually shows (`faqItems`); when the ACF schema has no
  // FAQPage, or is missing or invalid, a generated FAQPage is rendered on its own. `faqItems` undefined (templates
  // whose FAQs are not modelled in lib/schema) leaves the ACF schema as stored.
  const pageUrl = resolveServiceCanonicalUrl(
    readWordPressCanonical(service),
    `/${slug}`,
    `service/${slug}`,
  );
  // Some services' ACF schema_json still names an alternative URL (SERVICE_URL_ALIASES); point it at this page's URL
  // so the WordPress Service schema matches the canonical instead of being rejected.
  const preparedAcf = prepareAcfJsonLd(rewriteServiceUrlAliases(acf.schema_json), `service/${slug}`, pageUrl);
  const { document: acfSchema } = resolveServiceSchema({
    wpRawSchema: preparedAcf,
    fallbackSchema: null,
    expectedCanonicalUrl: pageUrl,
    source: `service/${slug}`,
  });
  const renderSchema = (faqItems: FaqItem[] | undefined) => (
    <JsonLdList documents={withVisibleFaqs(acfSchema, faqItems, pageUrl, `service/${slug}`)} />
  );

  const flexible = resolveFlexibleLayoutForService(service);
  if (flexible.useFlexible) {
    // ACF schema with its FAQPage from the visible FAQs and its BreadcrumbList from the hero's visible breadcrumb
    // (an existing ACF BreadcrumbList is replaced, so there is exactly one). The -new previews use the same helpers.
    const flexibleSchema = withServiceBreadcrumb(
      withVisibleFaqs(acfSchema, faqItemsFromSections(flexible.sections), pageUrl, `service/${slug}`),
      flexible.sections,
      pageUrl,
      service?.title?.rendered,
    );
    if (flexible.issues.length > 0) {
      console.warn(`[service/${slug}] skipped flexible section rows:`, flexible.issues);
    }
    const logoGallery = acf.show_logo_gallery ? await getLogoGallery() : undefined;
    const seoCaseStudies =
      acf.digital_marketing?.seo_case_studies &&
      typeof acf.digital_marketing.seo_case_studies === 'object'
        ? acf.digital_marketing.seo_case_studies
        : undefined;
    return (
      <>
        <JsonLdList documents={flexibleSchema} />
        <main className="min-h-screen bg-white">
          {logoGallery || seoCaseStudies || flexible.featuredMedia ? (
            <ServiceSections
              sections={flexible.sections}
              {...(logoGallery ? { logoGallery } : {})}
              {...(seoCaseStudies ? { seoCaseStudies } : {})}
              {...(flexible.featuredMedia ? { featuredMedia: flexible.featuredMedia } : {})}
            />
          ) : (
            <ServiceSections sections={flexible.sections} />
          )}
        </main>
      </>
    );
  }
  if (acf.layout_type === 'flexible') {
    console.warn(
      `[service/${slug}] layout_type is "flexible" but no valid sections were parsed; falling back to legacy template.`,
      flexible.issues
    );
  }

  // Branding, Main, Technology and Digital Marketing templates show the FAQs of `acf.digital_marketing.faq_section`.
  const legacyFaqSchema = renderSchema(faqItemsFromLegacyAcf(acf));
  const storedSchema = renderSchema(undefined);

  switch (acf.layout_type) {
    case 'web-design':
      return (
        <>
          {storedSchema}
          <WebDesignTemplate
            service={service}
            heroImageUrl={heroImageUrl}
          />
        </>
      );

    case 'digital-marketing':
      return (
        <>
          {legacyFaqSchema}
          <DigitalMarketingTemplate
            service={service}
            heroImageUrl={heroImageUrl}
          />
        </>
      );

    case 'branding':
      return (
        <>
          {legacyFaqSchema}
          <BrandingTemplate
            service={service}
          />
        </>
      );

    case 'mobile-app':
      return (
        <>
          {storedSchema}
          <MobileAppTemplate
            service={service}
          />
        </>
      );

    case 'main':
      return (
        <>
          {legacyFaqSchema}
          <MainTemplate
            service={service}
          />
        </>
      );

    case 'technology':
      return (
        <>
          {legacyFaqSchema}
          <TechnologyTemplate
            service={service}
          />
        </>
      );

    default:
      return (
        <>
          {storedSchema}
          <WebDesignTemplate
            service={service}
            heroImageUrl={heroImageUrl}
          />
        </>
      );
  }
}