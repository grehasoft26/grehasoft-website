import type { MediaFeaturesSection, TitledItem } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon, ItemIcon, RichTextBlock, Visual } from '../parts';
import AnimatedFeatureGrid from './AnimatedFeatureGrid';

type Tone = 'light' | 'dark';

/** Heading on the left half, body copy on the right half (stacked below 1024px). */
function WideHeader({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  const { settings, body } = section;
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-6">
        <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
        <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
      </div>
      <div className="lg:col-span-6 lg:pt-9">
        {settings.intro && <p className="mb-4 text-lg leading-relaxed text-dark">{settings.intro}</p>}
        <RichTextBlock text={body} tone={tone} />
        {settings.cta && <div className="mt-6"><CtaLink link={settings.cta} variant="text" tone={tone} /></div>}
      </div>
    </div>
  );
}

/**
 * Centred header for `annotated`: eyebrow and H2 centred; from 1280px the H2 sits on one line (about 1150px at 40px
 * inside the 1216px container), below that it wraps in balanced lines. Then the body paragraphs side by side in equal
 * columns from 768px (left aligned, 16px / 1.6, #444444, `text-wrap: pretty` against orphans), stacked below. From
 * 1280px the columns are 544px (1136px including the 48px gap), a width at which the first paragraph ends on a full
 * line. HTML bodies render as one column.
 */
function CenteredHeader({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  const { settings, body } = section;
  const dark = tone === 'dark';
  const paragraphs = body?.kind === 'paragraphs' ? body.paragraphs : null;
  const text = `text-base font-normal leading-[1.6] text-pretty ${dark ? 'text-white/75' : 'text-[#444444]'}`;
  return (
    <div className="mx-auto max-w-[71rem]">
      <div className="text-center">
        <Eyebrow tone={tone} className="justify-center">{settings.eyebrow}</Eyebrow>
        <SectionHeading id={headingId} tone={tone} className="mx-auto max-w-[42rem] xl:max-w-none xl:whitespace-nowrap">{settings.heading}</SectionHeading>
        {settings.intro && <p className={`mx-auto mt-4 max-w-[48rem] ${text}`}>{settings.intro}</p>}
      </div>
      {paragraphs && paragraphs.length > 0 ? (
        <div className={`mt-6 grid gap-5 md:mt-7 md:gap-10 xl:gap-12 ${paragraphs.length > 1 ? 'md:grid-cols-2' : 'mx-auto max-w-[48rem]'}`}>
          {paragraphs.map((p, i) => (
            <p key={i} className={text}>{p}</p>
          ))}
        </div>
      ) : (
        body && <RichTextBlock text={body} tone={tone} className="mx-auto mt-6 max-w-[48rem] md:mt-7" />
      )}
      {settings.cta && <div className="mt-6 text-center"><CtaLink link={settings.cta} variant="text" tone={tone} /></div>}
    </div>
  );
}

/**
 * One feature: icon, title and text, all left aligned. `side` is the column it sits in; the connector always points
 * towards the visual. Left-column blocks: from 1024px the description is indented by the icon + gap (48px) so its
 * left edge lines up with the title text; from 1280px the text box extends 24px into the gap beside the visual so the
 * longest title ("Mobile-Friendly Website Design") stays on one line at 17px; the connector is shifted by the same
 * amount, so it keeps its on-screen position. The visual and the right column are unchanged.
 */
function Annotation({ item, side = 'right' }: { item: TitledItem; side?: 'left' | 'right' }) {
  const left = side === 'left';
  return (
    <li className={`relative ${left ? 'xl:-mr-6' : ''}`}>
      <div className="flex items-center gap-3">
        <ItemIcon name={item.icon} size="sm" />
        <h3 className={`text-[17px] font-bold leading-snug text-dark ${left ? 'xl:whitespace-nowrap' : ''}`}>{item.title}</h3>
      </div>
      <p className={`mt-2.5 text-[15px] leading-relaxed text-text-gray ${left ? 'lg:pl-12' : ''}`}>{item.text}</p>
      {/* connector towards the visual (desktop only) */}
      <span aria-hidden="true" className={`absolute top-[18px] hidden h-px bg-primary/30 lg:block ${left ? '-right-12 w-8 xl:-right-6 xl:w-[18px]' : '-left-12 w-8'}`}>
        <span className={`absolute -top-[3px] h-[7px] w-[7px] rounded-full border-[1.5px] border-primary bg-white ${left ? 'right-0' : 'left-0'}`} />
      </span>
    </li>
  );
}

/**
 * `annotated`: centred header and two-column body, then the visual centre stage with the features placed either side
 * of it like design annotations.
 */
function Annotated({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  if (!section.visual) {
    return (
      <>
        <CenteredHeader section={section} headingId={headingId} tone={tone} />
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 md:mt-10 lg:gap-6">
          {section.items.map((item) => (
            <FeatureCard key={item.title} item={item} tone={tone} />
          ))}
        </ul>
      </>
    );
  }
  const half = Math.ceil(section.items.length / 2);
  const left = section.items.slice(0, half);
  const right = section.items.slice(half);
  return (
    <>
      <CenteredHeader section={section} headingId={headingId} tone={tone} />
      <div className="mt-8 grid items-center gap-10 md:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-16">
        <div className="mx-auto w-full max-w-[600px] lg:order-2 lg:max-w-none"><Visual visual={section.visual} /></div>
        <ul className="grid gap-8 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 lg:gap-12">
          {left.map((item) => <Annotation key={item.title} item={item} side="left" />)}
        </ul>
        <ul className="grid gap-8 sm:grid-cols-2 lg:order-3 lg:grid-cols-1 lg:gap-12">
          {right.map((item) => <Annotation key={item.title} item={item} side="right" />)}
        </ul>
      </div>
    </>
  );
}

/**
 * Text-height intros drawn with the IntroSplit default image card (as on the E-commerce intro): the same tinted
 * gradient card, border, ring, shadow, 24px radius, 12/16px padding and soft corner glows, an 18px inner frame, and
 * the whole image centred in it with object-contain (never cropped, stretched or enlarged); the card's background
 * shows around it. From lg the card spans the full right column at the text column's height.
 */
const INTRO_SPLIT_CARD_VISUAL_IDS = new Set(['redesign-intro']);
/** Split intros whose title-only feature rows are compact (see `isCompactFeatureList`). */
const COMPACT_FEATURE_LIST_IDS = new Set(['redesign-intro']);
/** Split intros whose feature points sit inside the left column with compact spacing, no dividers and green (#1AB728) titles. */
const COMPACT_GREEN_INLINE_LIST_IDS = new Set(['cloud-intro', 'crm-intro', 'backend-intro', 'workflow-intro']);
/** Split intros whose feature rows (title + description) are compact, without divider lines (see `isCompactDescribedList`). */
const COMPACT_DESCRIBED_LIST_IDS = new Set(['landing-campaign-goals']);
/** Split intros whose feature points move below the copy + image row into a full-width grid (see `isFeatureGridBelow`). */
const FEATURE_GRID_BELOW_IDS = new Set([
  'frontend-intro',
  'dm-strategy',
  'sem-intro',
  'smm-growth-partner',
  'linkedin-b2b-advertising',
  'swdev-intro',
  'erp-intro',
  'inventory-intro',
  'cbs-intro',
]);
/** Feature-grid-below intros whose grid stays two columns from 768px (see `isTwoColumnFeatureGrid`). */
const TWO_COLUMN_FEATURE_GRID_IDS = new Set([
  'sem-intro',
  'smm-growth-partner',
  'linkedin-b2b-advertising',
  'swdev-intro',
  'erp-intro',
  'inventory-intro',
  'cbs-intro',
]);
/** Two-column feature grids that become one compact row of four from 1280px (see `isFourColumnFeatureGrid`). */
const FOUR_COLUMN_FEATURE_GRID_IDS = new Set(['swdev-intro']);
/** Frontend Development's three feature points use 1 / 2 / 3 columns, with the tablet's last point centred. */
const THREE_COLUMN_FEATURE_GRID_IDS = new Set(['frontend-intro']);
/** Split intros that use the IntroSplit desktop column ratio (see `isIntroSplitRatio`). */
const INTRO_SPLIT_RATIO_IDS = new Set(['shopify-solutions', 'landing-campaign-goals', 'redesign-intro']);
const TEXT_HEIGHT_VISUAL_IDS = new Set([
  'frontend-intro',
  'cloud-intro',
  'workflow-intro',
  'backend-intro',
  'crm-intro',
  'shopify-solutions',
  'redesign-intro',
  'dm-strategy',
  'sem-intro',
  'smm-growth-partner',
  'linkedin-b2b-advertising',
  'swdev-intro',
  'erp-intro',
  'inventory-intro',
  'cbs-intro',
]);

/** Split: copy, CTA and a hairline feature list on one side; sticky visual on the other. Expands full-width when visual is omitted. */
function Split({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  const { settings, body, visual, items, variant } = section;
  const dark = tone === 'dark';
  const isSwdevIntro = settings.id === 'swdev-intro';
  // Frontend Development, Server & Cloud Solutions, Workflow Automation, Backend Development and CRM Software Development
  // intros: from 1024px the visual card takes exactly the height of the copy column (top and bottom edges aligned) and the
  // whole image is scaled down inside it.
  const isTextHeightVisual = TEXT_HEIGHT_VISUAL_IDS.has(settings.id ?? '');
  // Website Redesign intro: its feature points are titles only, so the rows are compact
  // (12px vertical padding instead of 20px, title centred on its icon, no empty description line) and the list starts
  // 4px sooner. Text, icons, dividers and type sizes are unchanged; the image card follows the shorter column
  // (isTextHeightVisual).
  const isCompactFeatureList = COMPACT_FEATURE_LIST_IDS.has(settings.id ?? '');
  // Landing Page Design intro: no divider lines; the four points sit 16px apart (instead of 20px padding above and below
  // each row) with the description 4px under its title. Icons, titles, descriptions and type sizes are unchanged.
  const isCompactDescribedList = COMPACT_DESCRIBED_LIST_IDS.has(settings.id ?? '');
  // Server & Cloud, CRM, Backend Development and Workflow Automation intros: feature lists stay in the left column
  // with no divider lines, compact spacing, green (#1AB728) titles and blue (#0753F6) icons; image cards fill their
  // full-column text-height framing.
  const isCompactGreenInlineList = COMPACT_GREEN_INLINE_LIST_IDS.has(settings.id ?? '');
  // Shopify Development intro: two rows. Row 1 keeps only the body copy beside the image card (IntroSplit ratio, card at
  // the copy's height); row 2 spans the full width with the experience badge (settings.intro) and the feature points as
  // light cards: icon + title, 3 x 2 from lg, 2 columns from sm, 1 below.
  const isStackedFeatures = settings.id === 'shopify-solutions';
  const isIntroSplitCardVisual = isTextHeightVisual && INTRO_SPLIT_CARD_VISUAL_IDS.has(settings.id ?? '');
  // Shopify Development, Landing Page Design and Website Redesign intros: the same desktop column ratio and gaps as the
  // IntroSplit intros (e.g. E-commerce): text 1.25fr : image 0.85fr with a 40px gap at lg, 1.3fr : 0.9fr with a 48px
  // gap from xl (~59% : 41%) instead of 6 + 6 columns. Each keeps its own image treatment.
  // Digital Marketing intro: row 1 is the body copy beside the image card (IntroSplit column ratio; from 1024px the card
  // spans the image column at exactly the copy's height, top and bottom aligned, with the whole image centred in it,
  // never cropped or stretched, as on Shopify); row 2 is every feature point (icon, green title and description) without
  // divider lines: 1 column, 2 from 768px, and from 1280px three equal columns with an incomplete last row centred.
  // Frontend Development intro: body copy beside the image card at the copy's height from 1024px, with the whole image
  // contained; its three feature points render in a separate row below.
  const isFeatureGridBelow = FEATURE_GRID_BELOW_IDS.has(settings.id ?? '');
  const isThreeColumnFeatureGrid = THREE_COLUMN_FEATURE_GRID_IDS.has(settings.id ?? '');
  // Google Ads / SEM, Social Media Marketing, LinkedIn, Software Programming, ERP, Inventory Management and Custom
  // Business Software intros: the same two rows as Digital Marketing, but their feature points form a 2-column grid from
  // 768px (1 column below), with the same green (#1AB728) titles; icons, descriptions and type sizes are unchanged.
  const isTwoColumnFeatureGrid = isFeatureGridBelow && TWO_COLUMN_FEATURE_GRID_IDS.has(settings.id ?? '');
  // Software Programming intro: its four short stat points sit in one row of four equal columns from 1280px (2 x 2 from
  // 768px, 1 column below), with tighter gaps (32px above the grid, 20px between rows) so the block is more compact.
  const isFourColumnFeatureGrid = isTwoColumnFeatureGrid && FOUR_COLUMN_FEATURE_GRID_IDS.has(settings.id ?? '');
  const isIntroSplitRatio = INTRO_SPLIT_RATIO_IDS.has(settings.id ?? '') || isFeatureGridBelow;

  if (!visual) {
    return (
      <div>
        <WideHeader section={section} headingId={headingId} tone={tone} />
        <ul className="mt-8 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-2 lg:gap-6">
          {items.map((item) => (
            <FeatureCard key={item.title} item={item} tone={tone} />
          ))}
        </ul>
        {(settings.cta || settings.ctaSecondary) && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CtaLink link={settings.cta} tone={tone} />
            <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Level 1: Full-width section header spanning across both columns */}
      <header className="mb-6 w-full max-w-none md:mb-8">
        <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
        {settings.heading && (
          <h2
            id={headingId}
            className={`${SECTION_H2_CLASS} w-full max-w-none`}
          >
            <span
              className={dark ? 'text-white' : 'box-decoration-slice bg-clip-text text-transparent'}
              style={dark ? undefined : LOGO_GRADIENT_TEXT}
            >
              {settings.heading}
            </span>
          </h2>
        )}
      </header>

      {/* Level 2: Two-column intro content + top-aligned sticky visual */}
      <div
        className={`grid gap-8 ${
          isIntroSplitRatio
            ? 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12'
            : 'lg:grid-cols-12 lg:gap-12 xl:gap-14'
        } ${isTextHeightVisual ? 'items-start lg:items-stretch' : 'items-start'}`}
      >
        <div className={`min-w-0 ${isIntroSplitRatio ? '' : 'lg:col-span-6'} ${variant === 'visual-left' ? 'lg:order-2' : ''}`}>
          {settings.intro && settings.id !== 'shopify-solutions' && (
            <p className={`mb-4 text-lg font-medium leading-[1.6] ${dark ? 'text-white/90' : 'text-[#05044A]'}`}>
              {settings.intro}
            </p>
          )}
          <RichTextBlock text={body} tone={tone} className={isSwdevIntro ? '!space-y-3' : ''} />
          {isStackedFeatures || isFeatureGridBelow ? null : (
          <ul
            className={
              isCompactGreenInlineList
                ? 'mt-5 space-y-3'
                : isCompactDescribedList
                  ? 'mt-5 space-y-4'
                  : `${isCompactFeatureList ? 'mt-5' : 'mt-6'} border-t ${dark ? 'border-white/10' : 'border-dark/10'}`
            }
          >
            {items.map((item) => (
              <li
                key={item.title}
                className={
                  isCompactGreenInlineList
                    ? `flex gap-4 ${item.text ? 'items-start' : 'items-center'}`
                    : isCompactDescribedList
                      ? 'flex gap-4'
                      : `flex gap-4 border-b ${isCompactFeatureList ? 'items-center py-3' : 'py-5'} ${dark ? 'border-white/10' : 'border-dark/10'}`
                }
              >
                <ItemIcon name={item.icon} tone={tone} plain />
                <div className="min-w-0">
                  <h3 className={`text-[17px] font-bold leading-snug ${isCompactGreenInlineList ? 'text-accent' : dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
                  {!((isCompactFeatureList || isCompactGreenInlineList) && !item.text) && (
                    <p className={`${isCompactDescribedList || isCompactGreenInlineList ? 'mt-1' : 'mt-1.5'} text-[15px] leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          )}
          {(settings.cta || settings.ctaSecondary) && (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <CtaLink link={settings.cta} tone={tone} />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
            </div>
          )}
        </div>
        <div
          className={`min-w-0 ${isIntroSplitRatio ? '' : 'lg:col-span-6'} ${
            isTextHeightVisual ? 'lg:relative' : 'lg:sticky lg:top-28 lg:self-start'
          } ${variant === 'visual-left' ? 'lg:order-1' : ''}`}
        >
          {isIntroSplitCardVisual ? (
            // Same markup and classes as IntroSplit's default image card (E-commerce intro, light tone).
            <div className="relative overflow-hidden rounded-[24px] border border-[#0753F6]/12 bg-[linear-gradient(150deg,#F6FAFF_0%,#FFFFFF_55%,#F2FCF5_100%)] p-3 shadow-[0_22px_50px_-26px_rgba(5,4,74,0.24)] ring-1 ring-[#1AB728]/12 sm:p-4 lg:absolute lg:inset-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.16)_0%,rgba(7,83,246,0.1)_55%,transparent_75%)] blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(7,83,246,0.14)_0%,transparent_72%)] blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[18px] lg:flex lg:h-full lg:w-full lg:items-center lg:justify-center">
                <Visual
                  visual={visual}
                  sizes="(max-width: 1023px) 92vw, 520px"
                  className="block h-auto w-full !rounded-[18px] lg:!h-auto lg:!w-auto lg:max-h-full lg:max-w-full lg:!object-contain"
                />
              </div>
            </div>
          ) : isTextHeightVisual ? (
            // Out of flow from 1024px so the copy alone sets the row height; the card fills that height and shrinks to
            // the width of the image scaled to fit it (aspect ratio kept, nothing cropped), hugging the column's outer
            // edge. Below 1024px it stacks under the copy at full width, as before.
            <div className={`lg:absolute lg:inset-0 lg:flex ${variant === 'visual-left' ? 'lg:justify-start' : 'lg:justify-end'}${isFeatureGridBelow || settings.id === 'crm-intro' ? ' max-lg:mx-auto max-lg:max-w-[520px]' : ''}`}>
              <div
                className={`rounded-[24px] border border-dark/[0.07] bg-[#F6F8FD] p-4 sm:p-6 md:p-8 lg:h-full lg:max-w-full ${
                  // Shopify, DM/SEM/SMM, CRM and Backend: the card spans the whole column with the image centred in it, so no gap
                  // opens between the copy and a narrow image-width card.
                  isStackedFeatures || isFeatureGridBelow || isCompactGreenInlineList ? 'lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4' : 'lg:p-6 xl:p-7'
                }`}
              >
                <Visual
                  visual={visual}
                  className="lg:!h-full lg:!w-auto lg:max-w-full !object-contain"
                />
              </div>
            </div>
          ) : (
          <div className="rounded-[24px] border border-dark/[0.07] bg-[#F6F8FD] p-4 sm:p-6 md:p-8">
            <Visual visual={visual} />
          </div>
          )}
        </div>
      </div>

      {isFeatureGridBelow && (
        <ul
          className={
            isThreeColumnFeatureGrid
              ? 'mt-8 grid grid-cols-1 gap-x-8 gap-y-5 md:mt-10 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-10'
              : isFourColumnFeatureGrid
              ? 'mt-8 grid grid-cols-1 gap-x-8 gap-y-5 md:mt-10 md:grid-cols-2 lg:gap-x-12 xl:grid-cols-4 xl:gap-x-8'
              : isTwoColumnFeatureGrid
              ? 'mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 lg:gap-x-12'
              : 'mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 xl:flex xl:flex-wrap xl:justify-center xl:gap-x-10'
          }
        >
          {items.map((item) => (
            <li
              key={item.title}
              className={
                isThreeColumnFeatureGrid
                  ? item === items[items.length - 1]
                    ? 'flex gap-4 md:col-span-2 md:mx-auto md:w-1/2 xl:col-span-1 xl:mx-0 xl:w-auto'
                    : 'flex gap-4'
                  : isTwoColumnFeatureGrid
                    ? 'flex gap-4'
                    : 'flex gap-4 xl:w-[calc((100%-5rem)/3)]'
              }
            >
              <ItemIcon name={item.icon} tone={tone} plain />
              <div className="min-w-0">
                <h3 className="text-[17px] font-bold leading-snug text-accent">{item.title}</h3>
                <p className={`mt-1.5 text-[15px] leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {isStackedFeatures && (
        <div className="mt-8 md:mt-10">
          {settings.intro && (
            <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#1AB728]/30 bg-[#F2FCF5] px-4 py-2.5 text-[15px] font-bold text-[#05044A]">
              <ItemIcon name="BadgeCheck" tone="light" size="sm" />
              <span>{settings.intro}</span>
            </div>
          )}
          <ul className={`grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 ${settings.intro ? 'mt-5' : ''}`}>
            {items.map((item) => (
              <li
                key={item.title}
                className={`flex h-full items-center gap-3.5 rounded-2xl border px-5 py-4 ${dark ? 'border-white/10 bg-white/[0.05]' : 'border-[#0753F6]/10 bg-[#F6F8FD]'}`}
              >
                <ItemIcon name={item.icon} tone={tone} plain />
                <div className="min-w-0">
                  <h3 className={`text-[17px] font-bold leading-snug ${dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
                  {item.text && (
                    <p className={`mt-1 text-[15px] leading-snug ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Compact feature card: white, light border, 16px radius; icon tile beside the bold title, description below. */
function FeatureCard({ item, tone, className = '' }: { item: TitledItem; tone: Tone; className?: string }) {
  const dark = tone === 'dark';
  return (
    <li className={`rounded-[16px] p-5 ${dark ? 'bg-white/[0.05] ring-1 ring-white/10' : 'border border-dark/[0.08] bg-white shadow-[0_12px_28px_-24px_rgba(5,4,74,0.35)]'} ${className}`}>
      <div className="flex items-center gap-3">
        <ItemIcon name={item.icon} tone={tone} size="sm" />
        <h3 className="text-[17px] font-bold leading-snug text-accent">{item.title}</h3>
      </div>
      <p className={`mt-2.5 text-[15px] leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
    </li>
  );
}

/**
 * `panel` (UI/UX): full-width header (eyebrow, H2 on one line from 1280px, body paragraphs below it), then a balanced
 * three-column composition on desktop: two cards stacked on the left, the visual at the top of the centre column with
 * the fifth card directly below it, and two cards stacked on the right. Top edges of all three columns align.
 * On tablet and mobile, the visual sits cleanly at the top followed by the cards in a responsive two- or one-column flow.
 */
function Panel({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  const { settings, body, items } = section;
  const dark = tone === 'dark';
  const paragraphs = body?.kind === 'paragraphs' ? body.paragraphs : null;
  // The 3-column visual composition is designed for compact 4-5 card panels (e.g. Website Design UI/UX).
  // When no visual is configured OR when the section has >5 dense feature cards (e.g. 8 SEO items),
  // omit the center illustration and render a clean, balanced animated card grid across the full width.
  const showCenterVisual = Boolean(section.visual) && items.length <= 5;
  const isEcommerceRealProject = settings.id === 'ecommerce-project-experience';
  const leftItems = items.slice(0, 2);
  const rightItems = items.slice(2, 4);
  const centerItems = items.slice(4);

  if (isEcommerceRealProject && !showCenterVisual) {
    // Combine split intro paragraphs and split subsection paragraphs into single continuous paragraphs
    // if WordPress still serves them as separate <p> elements.
    const normalizedBody =
      body?.kind === 'html'
        ? {
            kind: 'html' as const,
            html: body.html
              .replace(
                /(<p>Effective eCommerce development[\s\S]*?<\/p>)\s*<p>(Grehasoft brings together[\s\S]*?<\/p>)/i,
                (_, first: string, second: string) => `${first.replace(/<\/p>$/i, '')} ${second}`,
              )
              .replace(
                /<p>Where project details can be publicly shared, each case study can highlight:?\s*<\/p>\s*<p>(Real project details provide[\s\S]*?<\/p>)/i,
                (_, second: string) =>
                  `<p>Where project details can be publicly shared, each case study can highlight. ${second}`,
              ),
          }
        : body;

    return (
      <>
        <div className="w-full max-w-none">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none !text-[1.625rem] !leading-[1.18] sm:!text-[1.9rem] md:!text-[2.125rem] lg:!text-[2.25rem] xl:!text-[2.45rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
          {normalizedBody && (
            <RichTextBlock
              text={normalizedBody}
              tone={tone}
              className="mt-4 !space-y-3.5 !text-[15px] !leading-[1.68] md:!text-base [&>p:first-of-type]:max-w-5xl [&>p:nth-of-type(2)]:pt-1 [&>p:nth-of-type(2)]:font-semibold [&>p:nth-of-type(2)]:text-[#05044A] [&_ul]:!mt-2.5 [&_ul]:grid [&_ul]:grid-cols-1 [&_ul]:gap-x-6 [&_ul]:gap-y-2.5 [&_ul]:rounded-2xl [&_ul]:border [&_ul]:border-[#0753F6]/10 [&_ul]:bg-[#F6FAFF]/80 [&_ul]:p-4 sm:[&_ul]:grid-cols-2 sm:[&_ul]:p-5 lg:[&_ul]:grid-cols-3 [&_li]:relative [&_li]:pl-4 [&_li]:text-[14.5px] [&_li]:font-medium [&_li]:leading-[1.45] [&_li]:text-[#05044A]/90 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.45rem] [&_li]:before:h-2 [&_li]:before:w-2 [&_li]:before:rounded-full [&_li]:before:bg-[#1AB728] [&_li]:before:content-[''] [&_h3]:!mt-7 [&_h3]:border-t [&_h3]:border-[#05044A]/10 [&_h3]:pt-6 [&_h3]:text-[1.2rem] [&_h3]:font-bold [&_h3]:tracking-[-0.01em] [&_h3]:text-[#05044A] md:[&_h3]:text-[1.35rem]"
            />
          )}
          {settings.cta && <div className="mt-6"><CtaLink link={settings.cta} variant="text" tone={tone} /></div>}
        </div>

        <AnimatedFeatureGrid items={items} tone={tone} columns={2} centerOddLast className="mt-6 md:mt-7" />
      </>
    );
  }

  return (
    <>
      <div>
        <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
        <SectionHeading
          id={headingId}
          tone={tone}
          className={
            settings.id === 'ecommerce-seo-architecture' ||
            settings.id === 'facebook-ads-reach' ||
            settings.id === 'instagram-advertising'
              ? undefined
              : 'xl:whitespace-nowrap'
          }
        >
          {settings.heading}
        </SectionHeading>
        {settings.intro && <p className={`mt-4 text-lg leading-relaxed ${dark ? 'text-white/80' : 'text-dark'}`}>{settings.intro}</p>}
        {paragraphs ? (
          !showCenterVisual ? (
            <p className={`mt-4 w-full max-w-none text-base leading-relaxed ${dark ? 'text-white/75' : 'text-text-gray'}`}>
              {paragraphs.join(' ')}
            </p>
          ) : (
            <div className={`mt-4 space-y-3 text-base leading-relaxed ${dark ? 'text-white/75' : 'text-text-gray'}`}>
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )
        ) : (
          body && <RichTextBlock text={body} tone={tone} className="mt-4" />
        )}
        {settings.cta && <div className="mt-6"><CtaLink link={settings.cta} variant="text" tone={tone} /></div>}
      </div>

      {!showCenterVisual ? (
        <AnimatedFeatureGrid items={items} tone={tone} />
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:mt-9 lg:grid-cols-[minmax(0,30fr)_minmax(0,40fr)_minmax(0,30fr)] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,28fr)_minmax(0,44fr)_minmax(0,28fr)] xl:gap-7">
          {/* Centre column: illustration at top, fifth card directly below it (appears first on mobile/tablet) */}
          <div className="flex flex-col items-center gap-5 lg:order-2 xl:gap-6">
            <div className="mx-auto w-full max-w-[420px] xl:max-w-[410px]">
              <Visual visual={section.visual} sizes="(max-width: 1023px) 420px, 410px" />
            </div>
            {centerItems.length > 0 && (
              <ul className="w-full max-w-[420px] space-y-5 xl:max-w-[410px] xl:space-y-6">
                {centerItems.map((item) => (
                  <FeatureCard key={item.title} item={item} tone={tone} />
                ))}
              </ul>
            )}
          </div>

          {/* Left column: two cards stacked vertically */}
          {leftItems.length > 0 && (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 xl:gap-6">
              {leftItems.map((item) => (
                <FeatureCard key={item.title} item={item} tone={tone} />
              ))}
            </ul>
          )}

          {/* Right column: two cards stacked vertically */}
          {rightItems.length > 0 && (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:order-3 lg:grid-cols-1 xl:gap-6">
              {rightItems.map((item) => (
                <FeatureCard key={item.title} item={item} tone={tone} />
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

/** Desktop 3 + 2 grid slots (6-column grid so row 2's two cards sit centred beneath row 1 at identical card width). */
const COMPARE_SLOTS_5 = [
  'lg:col-span-2 lg:col-start-1',
  'lg:col-span-2 lg:col-start-3',
  'lg:col-span-2 lg:col-start-5',
  'lg:col-span-2 lg:col-start-2',
  'lg:col-span-2 lg:col-start-4',
];

/** `compare`: 3-column top-aligned header (heading, para 1, para 2) above compact white cards (3 + 2 on desktop). */
function Compare({ section, headingId, tone }: { section: MediaFeaturesSection; headingId: string; tone: Tone }) {
  const { settings, body, items } = section;
  const n = items.length;
  const fiveCardLayout = n === 5;
  const paragraphs = body?.kind === 'paragraphs' ? body.paragraphs : null;

  const isFullWidthRedesignHeader =
    settings.id === 'website-redesign' || settings.id === 'website-redesign-support';
  const isStackedFacebookPerformance = settings.id === 'facebook-ads-performance';
  // Graphic Design "Creative Strategy": full-width left-aligned header (heading on one line where it fits) and its two
  // WordPress paragraphs shown as one continuous paragraph (joined with a space; wording unchanged) below it.
  const isGraphicDesignStrategy = settings.id === 'graphic-design-strategy';
  const isFullWidthStackedHeader = isFullWidthRedesignHeader || isStackedFacebookPerformance || isGraphicDesignStrategy;

  const combinedRedesignParagraph =
    (isFullWidthRedesignHeader || isGraphicDesignStrategy) && paragraphs && paragraphs.length > 0
      ? paragraphs.map((p) => p.trim()).filter(Boolean).join(' ')
      : null;

  return (
    <>
      {isFullWidthStackedHeader ? (
        <header className="w-full text-left">
          <div className="mb-3 flex items-center gap-3">
            <Eyebrow tone={tone} className="!mb-0">
              {settings.eyebrow}
            </Eyebrow>
            <span
              aria-hidden="true"
              className="hidden h-[1.5px] w-14 bg-gradient-to-r from-[#0753F6]/45 to-transparent sm:inline-block"
            />
          </div>

          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.85rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2rem] xl:text-[2.25rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}

          {settings.intro && (
            <p className="mt-4 w-full max-w-none text-base font-medium leading-relaxed text-[#05044A]">
              {settings.intro}
            </p>
          )}

          {combinedRedesignParagraph ? (
            <p className="mt-4 w-full max-w-none text-[15px] leading-[1.7] text-[#444444] md:text-[15.5px]">
              {combinedRedesignParagraph}
            </p>
          ) : isStackedFacebookPerformance && paragraphs && paragraphs.length > 0 ? (
            <div className="mt-4 w-full max-w-none space-y-3.5 text-left text-[15px] leading-[1.7] text-[#444444] md:text-[15.5px]">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          ) : (
            body && <RichTextBlock text={body} tone={tone} className="mt-4 w-full max-w-none" />
          )}

          {settings.cta && (
            <div className="mt-5">
              <CtaLink link={settings.cta} variant="text" tone={tone} />
            </div>
          )}
        </header>
      ) : (
        /* Three Equal Columns (Top-Aligned) */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:items-start lg:gap-0">
          {/* Column 1 – Eyebrow & Heading */}
          <div className="text-left md:col-span-2 lg:col-span-1 lg:pr-8">
            <div className="mb-3 flex items-center gap-3">
              <Eyebrow tone={tone} className="!mb-0">
                {settings.eyebrow}
              </Eyebrow>
              <span
                aria-hidden="true"
                className="hidden h-[1.5px] w-14 bg-gradient-to-r from-[#0753F6]/45 to-transparent sm:inline-block"
              />
            </div>

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} text-[1.85rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2rem] xl:text-[2.25rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
          </div>

          {/* Column 2 – First Paragraph */}
          <div className="border-t border-[#1AB728]/25 pt-4 md:border-t-0 md:pt-0 lg:border-l lg:border-[#1AB728]/35 lg:px-8">
            {settings.intro && (
              <p className="mb-3 text-base font-medium leading-relaxed text-[#05044A]">
                {settings.intro}
              </p>
            )}
            {paragraphs && paragraphs[0] ? (
              <p className="text-[15px] leading-[1.7] text-[#444444] md:text-[15.5px]">
                {paragraphs[0]}
              </p>
            ) : (
              body && <RichTextBlock text={body} tone={tone} />
            )}
          </div>

          {/* Column 3 – Second Paragraph */}
          <div className="border-t border-[#1AB728]/25 pt-4 md:border-t-0 md:border-l md:border-[#1AB728]/35 md:pl-6 md:pt-0 lg:border-l lg:border-[#1AB728]/35 lg:pl-8">
            {paragraphs && paragraphs.length > 1 && (
              <div className="space-y-4 text-[15px] leading-[1.7] text-[#444444] md:text-[15.5px]">
                {paragraphs.slice(1).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
            {settings.cta && (
              <div className="mt-5">
                <CtaLink link={settings.cta} variant="text" tone={tone} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Service Cards (3 + 2 Centred on Desktop, 2-col Tablet, 1-col Mobile) */}
      <ul
        className={`mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:mt-10 ${
          fiveCardLayout ? 'lg:grid-cols-6 lg:gap-5 xl:gap-6' : 'lg:grid-cols-4 lg:gap-6'
        }`}
      >
        {items.map((item, i) => {
          const loneLastTablet = n % 2 === 1 && i === n - 1;
          const desktopSlot = fiveCardLayout ? COMPARE_SLOTS_5[i] : '';
          const Icon = getIcon(item.icon);
          const isGreen = i % 2 === 1;
          return (
            <li
              key={item.title}
              className={`flex h-full items-start gap-3.5 rounded-[20px] border border-dark/[0.07] bg-white p-5 shadow-[0_12px_30px_-22px_rgba(5,4,74,0.2)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/25 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                loneLastTablet ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.625rem)] lg:mx-0 lg:w-full' : ''
              } ${desktopSlot}`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isGreen ? 'bg-[#1AB728]/12 text-[#1AB728]' : 'bg-[#0753F6]/10 text-[#0753F6]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </span>

              <span aria-hidden="true" className="mt-1 hidden h-6 w-px shrink-0 bg-dark/10 sm:inline-block" />

              <div className="min-w-0 flex-1">
                <h3 className="text-[16.5px] font-bold leading-snug text-[#1AB728]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.62] text-[#444444]">
                  {item.text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * Copy + visual + features, in one of several compositions so consecutive sections never look alike:
 * `annotated`, `panel`, `compare`, or a `visual-left` / `visual-right` split.
 */
export default function MediaFeatures({ section, headingId }: { section: MediaFeaturesSection; headingId: string }) {
  const tone: Tone = section.settings.background === 'navy' ? 'dark' : 'light';
  const { variant } = section;
  const hasVisual = !!section.visual;

  if (variant === 'compare') {
    return (
      <SectionShell
        id={section.settings.id}
        background={section.settings.background}
        labelledBy={headingId}
        className="relative overflow-hidden !bg-[#F7FAFF] bg-[linear-gradient(180deg,#FFFFFF_0%,#F3F7FF_100%)] py-12 md:py-16"
      >
        {/* Subtle bottom-left green & bottom-right blue decorative corner waves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 280 90"
          fill="none"
          className="pointer-events-none absolute bottom-0 left-0 h-20 w-64 opacity-70"
        >
          <path d="M 0 90 V 18 C 72 34, 148 66, 280 90 H 0 Z" fill="#1AB728" fillOpacity="0.14" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 280 90"
          fill="none"
          className="pointer-events-none absolute bottom-0 right-0 h-20 w-64 opacity-75"
        >
          <path d="M 280 90 V 14 C 204 34, 128 64, 0 90 H 280 Z" fill="#0753F6" fillOpacity="0.14" />
        </svg>

        <Compare section={section} headingId={headingId} tone={tone} />
      </SectionShell>
    );
  }

  return (
    <SectionShell id={section.settings.id} background={section.settings.background} labelledBy={headingId}>
      {variant === 'annotated' ? (
        <Annotated section={section} headingId={headingId} tone={tone} />
      ) : variant === 'panel' ? (
        <Panel section={section} headingId={headingId} tone={tone} />
      ) : (
        <Split section={section} headingId={headingId} tone={tone} />
      )}
    </SectionShell>
  );
}

