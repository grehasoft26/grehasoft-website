import type { ServiceSection } from '../service-sections/types';
import { hasType, mapGraphNodes } from './graph';
import type { JsonLdDocument, JsonLdNode } from './serialize';

/** One visible question and its answer, as rendered on the page. */
export interface FaqItem {
  question: string;
  answer: string;
}

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Drops empty items and repeated questions (first occurrence wins), keeping the display order. */
function uniqueItems(items: readonly FaqItem[]): FaqItem[] {
  const seen = new Set<string>();
  return items
    .map((item) => ({ question: clean(item.question), answer: clean(item.answer) }))
    .filter((item) => {
      const key = item.question.toLowerCase();
      if (!item.question || !item.answer || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * FAQ items of a flexible service page: the `items` of every FAQ section, the same data `ServiceSections` renders.
 *
 * The section's `include_in_schema` flag is deliberately not applied: it was set to false by default on almost every
 * imported page before any FAQ schema generator existed (no renderer read it), so honouring it would drop the FAQ
 * schema of pages that show FAQs. Every rendered FAQ is therefore included, matching the visible page.
 */
export function faqItemsFromSections(sections: readonly ServiceSection[]): FaqItem[] {
  return uniqueItems(sections.flatMap((section) => (section.layout === 'faq' ? section.items : [])));
}

/** Number of legacy question/answer pairs in `acf.digital_marketing.faq_section` (faq1_… to faq12_…). */
const LEGACY_FAQ_COUNT = 12;

/**
 * FAQ items of the legacy service templates (Branding, Main, Technology and Digital Marketing): the pairs of
 * `acf.digital_marketing.faq_section`. Shared with `components/service/digital-marketing/FAQSection.tsx`, which
 * renders exactly these items and nothing when the section has no title, so this returns [] in that case too.
 */
export function legacyFaqSectionItems(acf: unknown): { q: string; a: string }[] {
  const faq = (acf as { digital_marketing?: { faq_section?: Record<string, unknown> } } | null)?.digital_marketing
    ?.faq_section;
  if (!faq || typeof faq !== 'object') return [];
  return Array.from({ length: LEGACY_FAQ_COUNT }, (_, i) => ({
    q: faq[`faq${i + 1}_question`] as string,
    a: faq[`faq${i + 1}_answer`] as string,
  })).filter((item) => item.q && item.a);
}

/** The legacy FAQ items as shown: none when the FAQ section has no title (the section is not rendered then). */
export function faqItemsFromLegacyAcf(acf: unknown): FaqItem[] {
  const faq = (acf as { digital_marketing?: { faq_section?: { faq_title?: unknown } } } | null)?.digital_marketing
    ?.faq_section;
  if (!faq?.faq_title) return [];
  return uniqueItems(legacyFaqSectionItems(acf).map(({ q, a }) => ({ question: String(q), answer: String(a) })));
}

const questions = (items: readonly FaqItem[]) =>
  items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  }));

/**
 * FAQPage JSON-LD for the visible FAQs of a page, or null when there are none (no FAQPage without visible FAQs).
 * `pageUrl` is the page's canonical URL.
 */
export function faqPageJsonLd(items: readonly FaqItem[], pageUrl?: string): JsonLdNode | null {
  const unique = uniqueItems(items);
  if (!unique.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(pageUrl ? { '@id': `${pageUrl}#faq`, url: pageUrl } : {}),
    mainEntity: questions(unique),
  };
}

/**
 * The JSON-LD documents to render for a page that has an ACF schema and visible FAQs.
 *
 * - `items` undefined: the page's FAQs are not known here, so the schema is returned as it is.
 * - The schema already has a FAQPage: its questions are replaced by the visible ones (its `@id` and other
 *   properties are kept, so references to it still resolve). Further FAQPage nodes are removed, so there is one.
 *   With no visible FAQs every FAQPage is removed, and that is logged.
 * - The schema has no FAQPage: a generated FAQPage is added as its own document.
 */
export function withVisibleFaqs(
  doc: JsonLdDocument | null,
  items: readonly FaqItem[] | undefined,
  pageUrl: string,
  source = 'JSON-LD',
): JsonLdDocument[] {
  if (items === undefined) return doc ? [doc] : [];

  const unique = uniqueItems(items);
  let replaced = false;
  let removed = 0;
  const updated = mapGraphNodes(doc, (node) => {
    if (!hasType(node, 'FAQPage')) return node;
    if (!unique.length || replaced) {
      removed++;
      return null;
    }
    replaced = true;
    return { ...node, mainEntity: questions(unique) };
  });

  if (removed && !unique.length) {
    console.warn(`[schema] ${source}: FAQPage removed from the page schema because the page shows no FAQs.`);
  }

  const generated = replaced ? null : faqPageJsonLd(unique, pageUrl);
  return [updated, generated].filter((d): d is JsonLdDocument => d !== null);
}
