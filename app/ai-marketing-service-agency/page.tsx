import type { Metadata } from 'next';
import { reconcileSitewideEntities, resolveServiceSchema } from '@/lib/schema';
import { cache } from 'react';
import AiMarketingTemplate from '@/components/templates/AiMarketingTemplate';
import { mapAiMarketingAcf } from '@/lib/adapters/ai-marketing-acf';
import { getPage } from '@/lib/backend-api';
import { aiMarketingContent } from '@/lib/content/ai-marketing';
import { buildAiMarketingJsonLd } from '@/lib/ai-marketing-schema';
import {
  buildPageMetadata,
  readWordPressCanonical,
  resolveServiceCanonicalUrl,
  serializeJsonLd,
} from '@/lib/seo';
import type { AiMarketingContent } from '@/types/ai-marketing';

export const revalidate = 60;

// Content comes from the WordPress page's ACF fields (via NestJS GET /pages/:slug),
// mapped by lib/adapters/ai-marketing-acf.ts. The local content file is the
// whole-page fallback when the API, the page or any ACF field is unavailable or invalid.
// The canonical path, JSON-LD and enquiry form configuration stay code-controlled.

const PAGE_SLUG = 'ai-marketing-service-agency';

/** One NestJS request per render, shared by generateMetadata and the page. */
const getAiMarketingPage = cache(
  async (): Promise<{ content: AiMarketingContent; wpCanonical?: string; wpSchemaJson?: unknown }> => {
    let page: unknown = null;
    try {
      page = await getPage(PAGE_SLUG);
    } catch (error) {
      console.error('[AI marketing] Failed to load WordPress page:', error);
    }

    if (!page) {
      console.warn('[AI marketing] WordPress page unavailable; using local content.');
      return { content: aiMarketingContent };
    }

    const acf = typeof page === 'object' && page !== null && 'acf' in page ? (page as { acf?: Record<string, unknown> }).acf : undefined;
    return {
      content: mapAiMarketingAcf(acf) ?? aiMarketingContent,
      wpCanonical: readWordPressCanonical(page),
      wpSchemaJson: acf?.schema_json,
    };
  },
);

export async function generateMetadata(): Promise<Metadata> {
  // Title and description come from the ACF SEO tab (local content as fallback), not Yoast.
  const { content, wpCanonical } = await getAiMarketingPage();
  const { seo } = content;

  return buildPageMetadata({
    path: seo.path,
    wpCanonical,
    canonicalSource: PAGE_SLUG,
    fallbackTitle: seo.title,
    fallbackDescription: seo.description,
  });
}

export default async function AiMarketingServiceAgencyPage() {
  const { content, wpCanonical, wpSchemaJson } = await getAiMarketingPage();
  const pageUrl = resolveServiceCanonicalUrl(wpCanonical, content.seo.path, PAGE_SLUG);
  const fallbackDoc = reconcileSitewideEntities(buildAiMarketingJsonLd(content), PAGE_SLUG);
  const { document: jsonLd } = resolveServiceSchema({
    wpRawSchema: wpSchemaJson,
    fallbackSchema: fallbackDoc,
    expectedCanonicalUrl: pageUrl,
    source: PAGE_SLUG,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <AiMarketingTemplate content={content} />
    </>
  );
}
