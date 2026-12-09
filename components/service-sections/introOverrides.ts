import type { RichText, SectionSettings } from '@/lib/service-sections/types';

/**
 * Presentation-only overrides for section body copy, keyed by section ID: paragraphs listed here are not rendered on
 * the website, while the WordPress content itself stays unchanged. A paragraph is matched by its full text (tags,
 * entities, quote style and whitespace ignored), so if the wording is edited in WordPress it simply renders again.
 */
const OMITTED_PARAGRAPHS: Record<string, string[]> = {
  'branding-intro': [
    "Whether you're launching a startup, rebranding an established business, introducing a new product, or refreshing your company's identity, our experienced branding specialists create impactful visual systems that strengthen your market presence and support long-term business growth.",
    "At Grehasoft, we don't just design brands—we build meaningful identities that create trust, inspire confidence, and help businesses grow in today's competitive digital landscape.",
  ],
};

const ENTITIES: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', apos: "'", rsquo: "'", lsquo: "'", mdash: '—', ndash: '–' };

/** Plain, comparable text of a paragraph's HTML or text. */
export function normalizeParagraph(htmlOrText: string): string {
  return htmlOrText
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The section body to render: its WordPress body without the paragraphs omitted for this section (if any). */
export function sectionBody(settings: Pick<SectionSettings, 'id'>, body: RichText): RichText {
  const omitted = settings.id ? OMITTED_PARAGRAPHS[settings.id] : undefined;
  if (!omitted?.length) return body;
  const skip = new Set(omitted.map(normalizeParagraph));
  if (body.kind === 'paragraphs') {
    return { kind: 'paragraphs', paragraphs: body.paragraphs.filter((p) => !skip.has(normalizeParagraph(p))) };
  }
  const html = body.html
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (block, inner: string) => (skip.has(normalizeParagraph(inner)) ? '' : block))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { kind: 'html', html };
}
