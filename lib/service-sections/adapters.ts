/**
 * Turn raw flexible-section data into typed `ServiceSection`s.
 *
 * The raw shape follows the planned ACF Flexible Content field `service_sections`: each row has `acf_fc_layout`, a
 * cloned `section_settings` group and the layout's own fields (repeaters as arrays, links as ACF link objects
 * `{ title, url }`, images as ACF Image Arrays `{ url, alt, width, height }`). Local preview data uses the same shape.
 *
 * Invalid rows (unknown layout, missing required content) are skipped, never thrown, so one bad row cannot break a
 * page. `issues` collects why rows were skipped (for logging/tests).
 */
import type {
  FaqSection,
  IllustrationName,
  RichText,
  SectionBackground,
  SectionLink,
  SectionSettings,
  SectionVisual,
  ServiceSection,
  TitledItem,
} from './types';

type Raw = Record<string, unknown>;

const BACKGROUNDS: SectionBackground[] = ['white', 'tint', 'navy'];
const ILLUSTRATIONS: IllustrationName[] = ['website-design-hero', 'responsive-devices', 'seo-structure', 'uiux-wireframe', 'redesign-before-after', 'design-development', 'website-workspace', 'website-showcase'];

const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
export const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const opt = (v: unknown): string | undefined => str(v) || undefined;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** ACF link `{ title, url }` (or `{ label, href }`) to a SectionLink; undefined when either part is missing. */
export function toLink(v: unknown): SectionLink | undefined {
  if (!isObj(v)) return undefined;
  const label = str(v.title ?? v.label);
  const href = str(v.url ?? v.href);
  return label && href ? { label, href } : undefined;
}

/** WYSIWYG HTML (contains a tag) stays HTML; plain text splits on blank lines; a string array is used as paragraphs. */
export function toRichText(v: unknown): RichText {
  if (Array.isArray(v)) return { kind: 'paragraphs', paragraphs: v.map(str).filter(Boolean) };
  const s = str(v);
  if (/<[a-z][\s\S]*>/i.test(s)) return { kind: 'html', html: s };
  return { kind: 'paragraphs', paragraphs: s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) };
}

export const isEmptyRichText = (t: RichText) => (t.kind === 'html' ? !t.html : t.paragraphs.length === 0);

/** ACF Image Array or `{ illustration, label }` to a SectionVisual; images without a URL are dropped. */
export function toVisual(v: unknown): SectionVisual | undefined {
  if (!isObj(v)) return undefined;
  const name = str(v.illustration) as IllustrationName;
  if (name) return ILLUSTRATIONS.includes(name) ? { kind: 'illustration', name, label: str(v.label) || str(v.alt) } : undefined;
  const url = str(v.url);
  if (!url) return undefined;
  const width = Number(v.width) || undefined;
  const height = Number(v.height) || undefined;
  return { kind: 'image', url, alt: str(v.alt), ...(width ? { width } : {}), ...(height ? { height } : {}) };
}

const toItems = (v: unknown): TitledItem[] =>
  arr(v)
    .filter(isObj)
    .map((it) => {
      const img = isObj(it.image) && str(it.image.url) ? { url: str(it.image.url), alt: str(it.image.alt) } : undefined;
      const cta = toLink(it.cta);
      return {
        title: str(it.title),
        text: str(it.text),
        ...(opt(it.icon) ? { icon: str(it.icon) } : {}),
        ...(img ? { image: img } : {}),
        ...(cta ? { cta } : {}),
        ...(opt(it.subtitle) ? { subtitle: str(it.subtitle) } : {}),
        ...(opt(it.label) ? { label: str(it.label) } : {}),
      };
    })
    .filter((it) => it.title);

function toSettings(raw: Raw): SectionSettings & { variant?: string } {
  const s = isObj(raw.section_settings) ? raw.section_settings : {};
  const bg = str(s.background) as SectionBackground;
  return {
    id: opt(s.section_id)?.replace(/[^a-z0-9-_]/gi, '-'),
    eyebrow: opt(s.eyebrow),
    heading: opt(s.heading),
    intro: opt(s.intro),
    background: BACKGROUNDS.includes(bg) ? bg : 'white',
    cta: toLink(s.cta),
    ctaSecondary: toLink(s.cta_secondary),
    variant: opt(s.variant),
  };
}

/** One raw row to a typed section, or a reason string when it must be skipped. */
export function adaptSection(raw: unknown): ServiceSection | string {
  if (!isObj(raw)) return 'row is not an object';
  const layout = str(raw.acf_fc_layout);
  const { variant, ...settings } = toSettings(raw);
  // `const T` keeps the literal union of allowed variants (e.g. 'icon' | 'numbered') instead of widening to string.
  const v = <const T extends string>(allowed: readonly T[], fallback: NoInfer<T>): T => (allowed.includes(variant as T) ? (variant as T) : fallback);

  switch (layout) {
    case 'service_hero': {
      const h1 = str(raw.h1);
      if (!h1) return 'service_hero: missing h1';
      return {
        layout, settings, variant: v(['split-visual', 'centred'], 'split-visual'), h1, subtitle: opt(raw.subtitle), visual: toVisual(raw.visual),
        breadcrumb: arr(raw.breadcrumb).map(toLink).filter((l): l is SectionLink => !!l),
      };
    }
    case 'intro_split': {
      const body = toRichText(raw.body);
      if (isEmptyRichText(body)) return 'intro_split: missing body';
      const stats = arr(raw.stats)
        .filter(isObj)
        .map((st) => ({ ...(opt(st.value) ? { value: str(st.value) } : {}), label: str(st.label) }))
        .filter((st) => st.label);
      return {
        layout, settings, variant: v(['visual-right', 'visual-left'], 'visual-right'), body, visual: toVisual(raw.visual),
        ...(stats.length ? { stats } : {}),
      };
    }
    case 'card_grid': {
      const items = toItems(raw.items);
      if (!items.length) return 'card_grid: no items';
      const visual = toVisual(raw.visual);
      const note = opt(raw.note);
      return {
        layout,
        settings,
        variant: v(['icon', 'numbered', 'list', 'dark', 'bento', 'checklist', 'showcase'], 'icon'),
        items,
        ...(visual ? { visual } : {}),
        ...(note ? { note } : {}),
      };
    }
    case 'media_features': {
      const items = toItems(raw.items);
      if (!items.length) return 'media_features: no items';
      const body = toRichText(raw.body);
      return { layout, settings, variant: v(['visual-left', 'visual-right', 'annotated', 'panel', 'compare'], 'visual-left'), items, visual: toVisual(raw.visual), ...(isEmptyRichText(body) ? {} : { body }) };
    }
    case 'text_band': {
      const body = toRichText(raw.body);
      if (isEmptyRichText(body)) return 'text_band: missing body';
      return { layout, settings, variant: v(['split', 'centred', 'cta-card'], 'split'), body, visual: toVisual(raw.visual) };
    }
    case 'icon_grid': {
      const items = toItems(raw.items);
      if (!items.length) return 'icon_grid: no items';
      const note = opt(raw.note);
      return { layout, settings, variant: v(['5-col', '4-col', 'index'], '5-col'), items, ...(note ? { note } : {}) };
    }
    case 'process_steps': {
      const steps = toItems(raw.steps);
      if (!steps.length) return 'process_steps: no steps';
      const note = opt(raw.note);
      return { layout, settings, variant: v(['stepper', 'vertical'], 'stepper'), steps, ...(note ? { note } : {}) };
    }
    case 'tech_groups': {
      const groups = arr(raw.groups)
        .filter(isObj)
        .map((g) => {
          const chips = Array.isArray(g.chips)
            ? g.chips.map(str).filter(Boolean)
            : str(g.chips).split(',').map((c) => c.trim()).filter(Boolean);
          const subtitle = opt(g.subtitle ?? g.price);
          return {
            title: str(g.title),
            text: str(g.text),
            ...(opt(g.icon) ? { icon: str(g.icon) } : {}),
            ...(subtitle ? { subtitle } : {}),
            chips,
          };
        })
        .filter((g) => g.title);
      if (!groups.length) return 'tech_groups: no groups';
      const note = opt(raw.note);
      return { layout, settings, groups, ...(note ? { note } : {}) };
    }
    case 'proof': {
      const body = toRichText(raw.body);
      const points = toItems(raw.points);
      if (isEmptyRichText(body) && !points.length) return 'proof: no body or points';
      return { layout, settings, statValue: opt(raw.stat_value), statLabel: opt(raw.stat_label), body, points };
    }
    case 'location_band': {
      const body = toRichText(raw.body);
      if (isEmptyRichText(body)) return 'location_band: missing body';
      return { layout, settings, body, address: opt(raw.address), areas: str(raw.areas).split(',').map((a) => a.trim()).filter(Boolean) };
    }
    case 'faq': {
      const items = arr(raw.items)
        .filter(isObj)
        .map((q) => ({ question: str(q.question), answer: str(q.answer) }))
        .filter((q) => q.question && q.answer);
      if (!items.length) return 'faq: no questions';
      const note = opt(raw.note);
      const section: FaqSection = {
        layout, settings, variant: v(['split', 'stacked'], 'split'), items, includeInSchema: raw.include_in_schema !== false,
        ...(note ? { note } : {}),
      };
      return section;
    }
    case 'final_cta': {
      if (!settings.heading) return 'final_cta: missing heading';
      return { layout, settings, body: opt(raw.body) };
    }
    case 'rich_text': {
      const body = toRichText(raw.body);
      if (isEmptyRichText(body)) return 'rich_text: missing body';
      return { layout, settings, body };
    }
    default:
      return `unknown layout "${layout || '(none)'}"`;
  }
}

/** Adapt every row, keeping valid sections in order and collecting the reasons for skipped rows. */
export function adaptSections(rows: unknown): { sections: ServiceSection[]; issues: string[] } {
  const sections: ServiceSection[] = [];
  const issues: string[] = [];
  arr(rows).forEach((row, i) => {
    const result = adaptSection(row);
    if (typeof result === 'string') issues.push(`row ${i + 1}: ${result}`);
    else sections.push(result);
  });
  return { sections, issues };
}

/**
 * Safely parse and adapt the ACF Free `service_sections_json` textarea string (or an already-parsed array).
 * Never throws on empty, missing, malformed, or non-array JSON; returns any parse/validation problems in `issues`.
 */
export function parseServiceSectionsJson(raw: unknown): { sections: ServiceSection[]; issues: string[] } {
  if (raw === null || raw === undefined) return { sections: [], issues: [] };
  if (Array.isArray(raw)) return adaptSections(raw);
  if (typeof raw !== 'string') return { sections: [], issues: ['service_sections_json is not a string or array'] };

  const trimmed = raw.trim();
  if (!trimmed) return { sections: [], issues: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'invalid JSON';
    return { sections: [], issues: [`service_sections_json: JSON parse error (${message})`] };
  }

  if (!Array.isArray(parsed)) {
    return { sections: [], issues: ['service_sections_json: root value must be a JSON array'] };
  }
  return adaptSections(parsed);
}
