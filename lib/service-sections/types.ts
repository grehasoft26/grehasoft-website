/**
 * Flexible service-page sections: the typed shape the section components render.
 *
 * Raw data (today a local file; later the ACF Flexible Content field `service_sections`) is turned into these types
 * by `adaptSections` in ./adapters.ts. Field names mirror the planned ACF layouts so the switch to WordPress data is
 * a data-source change, not a component change.
 */

export type SectionBackground = 'white' | 'tint' | 'navy';

/** A link/CTA. `href` may be internal ("/contact-us") or absolute. */
export interface SectionLink {
  label: string;
  href: string;
}

/** Settings every section shares (ACF: the cloned "Section settings" group). */
export interface SectionSettings {
  /** Optional anchor id (#id) for in-page links. */
  id?: string;
  eyebrow?: string;
  /** The section's H2. */
  heading?: string;
  intro?: string;
  background: SectionBackground;
  cta?: SectionLink;
  ctaSecondary?: SectionLink;
}

/** Rich text: an ordered list of paragraphs (plain text) or a trusted HTML string. */
export type RichText = { kind: 'paragraphs'; paragraphs: string[] } | { kind: 'html'; html: string };

/** Built-in code illustrations (see components/service-sections/illustrations). */
export type IllustrationName = 'website-design-hero' | 'responsive-devices' | 'seo-structure' | 'uiux-wireframe' | 'redesign-before-after' | 'design-development' | 'website-workspace' | 'website-showcase';

/** A visual slot: an uploaded image (with alt text) or a built-in illustration. */
export type SectionVisual =
  | { kind: 'image'; url: string; alt: string; width?: number; height?: number }
  | { kind: 'illustration'; name: IllustrationName; label: string };

export interface TitledItem {
  title: string;
  text: string;
  /** Lucide icon name (resolved through the section icon map). */
  icon?: string;
  /** Optional item-level image (used by scoped image-backed card grids such as case studies). */
  image?: { url: string; alt: string };
  /** Optional item-level CTA link (used by scoped service-card grids such as dm-services). */
  cta?: SectionLink;
  /** Optional small line above the title (rendered only by scoped sections: `bp-collaboration`, `branding-advantages`). */
  subtitle?: string;
  /** Optional visible step label replacing the automatic number (rendered only by `branding-process`). */
  label?: string;
}

/** An intro statistic: a value (may be empty) and its label. */
export interface IntroStat {
  value?: string;
  label: string;
}

interface Base<L extends string, V extends string = never> {
  layout: L;
  settings: SectionSettings;
  variant?: V;
}

export interface ServiceHeroSection extends Base<'service_hero', 'split-visual' | 'centred'> {
  h1: string;
  subtitle?: string;
  visual?: SectionVisual;
  breadcrumb: SectionLink[];
}
export interface IntroSplitSection extends Base<'intro_split', 'visual-right' | 'visual-left'> {
  body: RichText;
  visual?: SectionVisual;
  /** Optional statistics row below the body (rendered by scoped intro sections such as `bp-intro`; hidden on `branding-intro`). */
  stats?: IntroStat[];
}
export interface CardGridSection extends Base<'card_grid', 'icon' | 'numbered' | 'list' | 'dark' | 'bento' | 'checklist' | 'showcase'> {
  items: TitledItem[];
  /** Optional visual (used by `showcase`, beside the intro). */
  visual?: SectionVisual;
  /** Optional compact closing note rendered below the grid when supported. */
  note?: string;
}
export interface MediaFeaturesSection extends Base<'media_features', 'visual-left' | 'visual-right' | 'annotated' | 'panel' | 'compare'> {
  body?: RichText;
  visual?: SectionVisual;
  items: TitledItem[];
}
/** `cta-card`: opt-in CTA card (white card, soft blue/green corner washes, gradient headline, paragraphs, buttons). */
export interface TextBandSection extends Base<'text_band', 'split' | 'centred' | 'cta-card'> {
  body: RichText;
  visual?: SectionVisual;
}
export interface IconGridSection extends Base<'icon_grid', '5-col' | '4-col' | 'index'> {
  items: TitledItem[];
  /** Optional closing note rendered below the grid when supported by exact section ID. */
  note?: string;
}
export interface ProcessStepsSection extends Base<'process_steps', 'stepper' | 'vertical'> {
  steps: TitledItem[];
  /** Optional closing note rendered below the steps when supported by exact section ID. */
  note?: string;
}
export interface TechGroupsSection extends Base<'tech_groups'> {
  groups: (TitledItem & { chips: string[]; subtitle?: string })[];
  /** Optional closing note rendered below the grid when supported by exact section ID. */
  note?: string;
}
export interface ProofSection extends Base<'proof'> {
  statValue?: string;
  statLabel?: string;
  body: RichText;
  points: TitledItem[];
}
export interface LocationBandSection extends Base<'location_band'> {
  body: RichText;
  address?: string;
  areas: string[];
}
export interface FaqSection extends Base<'faq', 'split' | 'stacked'> {
  items: { question: string; answer: string }[];
  /** Feeds the future FAQ schema generator (SEO phase); not used for output yet. */
  includeInSchema: boolean;
  /** Optional tip below the heading: first line is its label, the rest its text (rendered only by `bp-faq` and `branding-faq`). */
  note?: string;
}
export interface FinalCtaSection extends Base<'final_cta'> {
  body?: string;
}
export interface RichTextSection extends Base<'rich_text'> {
  body: RichText;
}

export type ServiceSection =
  | ServiceHeroSection
  | IntroSplitSection
  | CardGridSection
  | MediaFeaturesSection
  | TextBandSection
  | IconGridSection
  | ProcessStepsSection
  | TechGroupsSection
  | ProofSection
  | LocationBandSection
  | FaqSection
  | FinalCtaSection
  | RichTextSection;

export type SectionLayout = ServiceSection['layout'];
