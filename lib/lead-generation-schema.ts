import type { LeadGenerationContent } from '@/types/lead-generation';
import { buildBreadcrumbJsonLd } from '@/lib/seo';
import { normalizeServiceName } from '@/lib/schema/service';
import { webPageId, webPageNode } from '@/lib/schema/webpage';

export { serializeJsonLd } from '@/lib/seo';

/**
 * Builds the WebPage + Service + FAQPage + BreadcrumbList JSON-LD graph from the same content
 * the page renders, so structured data always matches the visible copy word for word.
 */
export function buildLeadGenerationJsonLd(content: LeadGenerationContent) {
  const { seo, solutions, faq } = content;
  const pageUrl = seo.canonical;
  const serviceId = `${pageUrl}#service`;

  // Mirrors the visible LeadHero breadcrumb: Home > {breadcrumbLabel}.
  const { '@context': _context, ...breadcrumb } = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: seo.breadcrumbLabel, path: new URL(pageUrl).pathname },
  ]);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({
        url: pageUrl,
        name: seo.title,
        description: seo.description,
        breadcrumbId: `${pageUrl}#breadcrumb`,
        mainEntityId: serviceId,
      }),
      { ...breadcrumb, '@id': `${pageUrl}#breadcrumb` },
      {
        '@type': 'Service',
        '@id': serviceId,
        name: normalizeServiceName(seo.service.name),
        alternateName: seo.service.alternateName,
        serviceType: seo.service.serviceType,
        url: pageUrl,
        description: seo.service.description,
        provider: {
          '@type': 'Organization',
          '@id': seo.service.providerId,
          name: seo.service.providerName,
          url: seo.service.providerUrl,
        },
        areaServed: seo.service.areaServed.map((area) => ({
          '@type': area.type,
          name: area.name,
        })),
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: solutions.title,
          itemListElement: solutions.items.map((item) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: item.schemaName,
              description: item.schemaDescription,
            },
          })),
        },
        mainEntityOfPage: { '@id': webPageId(pageUrl) },
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        isPartOf: { '@id': webPageId(pageUrl) },
        about: { '@id': serviceId },
        mainEntity: faq.items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };
}
