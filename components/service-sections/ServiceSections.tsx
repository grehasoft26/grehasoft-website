import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { Logo } from '@/types/logo';
import type { IntroSplitSection, ServiceSection, TextBandSection } from '@/lib/service-sections/types';
import type { WordPressFeaturedMedia } from '@/lib/service-sections/wordpress';
import LogoSliderClient from '@/components/service/digital-marketing/LogoSliderClient';
import SolutionsSection from '@/components/service/lead-generation/SolutionsSection';
import { leadGenerationContent } from '@/lib/content/lead-generation';

const SeoCaseStudiesSection = dynamic(
  () => import('@/components/service/digital-marketing/SeoCaseStudiesSection'),
);
const MetricsFunnelSection = dynamic(
  () => import('@/components/service/lead-generation/MetricsFunnelSection'),
);
import SectionShell from './SectionShell';
import { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from './SectionHeader';
import CtaLink from './CtaLink';
import { RichTextBlock } from './parts';
import ServiceHero from './sections/ServiceHero';
import IntroSplit from './sections/IntroSplit';
import CardGrid from './sections/CardGrid';
import MediaFeatures from './sections/MediaFeatures';
import TextBand from './sections/TextBand';
import IconGrid from './sections/IconGrid';
import ProcessSteps from './sections/ProcessSteps';
import TechGroups from './sections/TechGroups';
import Proof from './sections/Proof';
import LocationBand from './sections/LocationBand';
import Faq from './sections/Faq';
import FinalCta from './sections/FinalCta';
import RichTextSection from './sections/RichTextSection';

function PairedTextBands({
  left,
  right,
  leftHeadingId,
  rightHeadingId,
}: {
  left: TextBandSection;
  right: TextBandSection;
  leftHeadingId: string;
  rightHeadingId: string;
}) {
  return (
    <SectionShell
      id={left.settings.id}
      background={left.settings.background}
      labelledBy={leftHeadingId}
      guides={false}
      className="!py-10 md:!py-14"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch lg:gap-10 xl:gap-12">
        {[
          { sec: left, headingId: leftHeadingId, includeId: false },
          { sec: right, headingId: rightHeadingId, includeId: true },
        ].map(({ sec, headingId, includeId }) => (
          <article
            key={headingId}
            id={includeId ? sec.settings.id : undefined}
            aria-labelledby={headingId}
            className="flex h-full flex-col"
          >
            <Eyebrow tone="light">{sec.settings.eyebrow}</Eyebrow>
            <SectionHeading
              id={headingId}
              tone="light"
              className="!text-[1.5rem] !leading-[1.18] sm:!text-[1.75rem] lg:!text-[1.85rem] xl:!text-[2rem]"
            >
              {sec.settings.heading}
            </SectionHeading>
            <div className="mt-4 rounded-[22px] border border-dark/[0.08] bg-white p-5 shadow-[0_12px_30px_-24px_rgba(5,4,74,0.18)] md:p-6 lg:flex-1">
              <RichTextBlock
                text={sec.body}
                tone="light"
                className="!space-y-3.5 !text-[15px] !leading-[1.68]"
              />
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

/** Format a WordPress logo_gallery project title into factual, project-specific alt text. */
export function formatLogoProjectAlt(rawTitle: string): string {
  const cleaned = (rawTitle || '').trim();
  if (!cleaned) return 'Logo design project by Grehasoft';
  if (/logo design project by grehasoft$/i.test(cleaned)) return cleaned;
  const titleCased = cleaned
    .split(/\s+/)
    .map((word) =>
      word === word.toUpperCase() && word.length > 1
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
  return `${titleCased} logo design project by Grehasoft`;
}

export const WEBSITE_DESIGN_INTRO_SECTION_ID = 'website-design-strategy';
export const WEBSITE_DESIGN_INTRO_FALLBACK_ALT = 'Website design services in Kochi, Kerala by Grehasoft';

/**
 * Website Design Intro (`website-design-strategy`): replace the obsolete `website-workspace` SVG
 * illustration (or missing visual) with the post's live WordPress Featured Image. If the Featured
 * Image is unavailable, suppress the illustration rather than falling back to `website-workspace`.
 * All other `intro_split` sections are returned completely unchanged.
 */
export function resolveWebsiteDesignIntroSection(
  section: IntroSplitSection,
  featuredMedia?: WordPressFeaturedMedia,
): IntroSplitSection {
  if (section.settings.id !== WEBSITE_DESIGN_INTRO_SECTION_ID) return section;
  if (section.visual?.kind === 'image') return section;

  if (featuredMedia?.url) {
    return {
      ...section,
      visual: {
        kind: 'image',
        url: featuredMedia.url,
        alt: featuredMedia.alt.trim() || WEBSITE_DESIGN_INTRO_FALLBACK_ALT,
        ...(featuredMedia.width ? { width: featuredMedia.width } : {}),
        ...(featuredMedia.height ? { height: featuredMedia.height } : {}),
      },
    };
  }

  return {
    ...section,
    visual: undefined,
  };
}

/**
 * Flexible service-page renderer: renders the given (already adapted and validated) sections in order. Each section
 * gets a stable heading id for aria-labelledby. A page renders only the sections it has, in whatever order it lists
 * them; the hero, when present, is expected first (it holds the page's H1).
 */
/**
 * Sections that are still stored in WordPress but are not rendered on the site, by section ID. The page renders as if
 * the row were absent: no wrapper, padding or background is output and every other section is unchanged.
 * - `graphic-design-project-cta`: the mid-page "Start Your Design Project" band on Graphic Design; the page keeps its
 *   closing CTA (`start-graphic-design`).
 */
export const HIDDEN_SECTION_IDS: ReadonlySet<string> = new Set(['graphic-design-project-cta']);

export default function ServiceSections({
  sections,
  logoGallery,
  seoCaseStudies,
  featuredMedia,
}: {
  sections: ServiceSection[];
  logoGallery?: Logo[];
  seoCaseStudies?: Record<string, unknown>;
  featuredMedia?: WordPressFeaturedMedia;
}) {
  const rendered: ReactNode[] = [];

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (section.settings.id && HIDDEN_SECTION_IDS.has(section.settings.id)) continue;
    const next = sections[i + 1];

    // WordPress Development: display "Custom WordPress Website Development" and
    // "SEO-Friendly WordPress Development" side-by-side in a single compact two-column band.
    if (
      section.layout === 'text_band' &&
      section.settings.id === 'custom-wordpress-website-development' &&
      next?.layout === 'text_band' &&
      next.settings.id === 'seo-friendly-wordpress-development'
    ) {
      const leftHeadingId = `${section.settings.id || `section-${i + 1}`}-heading`;
      const rightHeadingId = `${next.settings.id || `section-${i + 2}`}-heading`;
      rendered.push(
        <PairedTextBands
          key={`paired-${i}`}
          left={section}
          right={next}
          leftHeadingId={leftHeadingId}
          rightHeadingId={rightHeadingId}
        />,
      );
      i += 1;
      continue;
    }

    const headingId = `${section.settings.id || `section-${i + 1}`}-heading`;
    const key = `${section.layout}-${i}`;

    // Logo Design: render the Selected Logo Design Work section once, followed by the dynamic WordPress logo gallery.
    if (section.layout === 'text_band' && section.settings.id === 'logo-design-portfolio') {
      const formattedLogos = (logoGallery || []).map((logo) => ({
        ...logo,
        title: formatLogoProjectAlt(logo.title),
      }));
      const combinedBody =
        section.body.kind === 'paragraphs'
          ? {
              kind: 'paragraphs' as const,
              paragraphs: [section.body.paragraphs.map((p) => p.trim()).filter(Boolean).join(' ')],
            }
          : section.body;
      rendered.push(
        <SectionShell
          key={key}
          id={section.settings.id}
          background={section.settings.background}
          labelledBy={headingId}
          guides={false}
          className="!py-10 md:!py-14 overflow-hidden"
        >
          <header className="w-full max-w-none text-left">
            <Eyebrow tone="light">{section.settings.eyebrow}</Eyebrow>
            {section.settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {section.settings.heading}
                </span>
              </h2>
            )}
            <RichTextBlock text={combinedBody} tone="light" className="mt-4 w-full max-w-none" />
          </header>
          {formattedLogos.length > 0 && (
            <div className="mt-8">
              <LogoSliderClient logos={formattedLogos} />
            </div>
          )}
        </SectionShell>,
      );
      continue;
    }
    // SEO Services: render the Our SEO Case Studies header with top-right CTA, balanced intro,
    // and the 6-card WordPress ACF seo_case_studies portfolio grid.
    if (section.layout === 'text_band' && section.settings.id === 'seo-case-studies') {
      rendered.push(
        <SectionShell
          key={key}
          id={section.settings.id}
          background={section.settings.background}
          labelledBy={headingId}
          guides={false}
          className="!py-12 md:!py-16 overflow-hidden"
        >
          <header className="w-full max-w-none text-left">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-6">
              <div className="min-w-0">
                <Eyebrow tone="light">{section.settings.eyebrow}</Eyebrow>
                {section.settings.heading && (
                  <h2
                    id={headingId}
                    className={`${SECTION_H2_CLASS} w-full max-w-none`}
                  >
                    <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                      {section.settings.heading}
                    </span>
                  </h2>
                )}
              </div>
              {(section.settings.cta || section.settings.ctaSecondary) && (
                <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:pb-1">
                  <CtaLink link={section.settings.cta} tone="light" />
                  <CtaLink link={section.settings.ctaSecondary} variant="secondary" tone="light" />
                </div>
              )}
            </div>
            <RichTextBlock
              text={section.body}
              tone="light"
              className="mt-4 w-full max-w-none !text-[15px] !leading-[1.68] text-pretty md:!text-[16px]"
            />
          </header>
          {seoCaseStudies && (
            <div className="mt-8 md:mt-10">
              <SeoCaseStudiesSection caseStudiesData={seoCaseStudies} embedded />
            </div>
          )}
        </SectionShell>,
      );
      continue;
    }

    // Lead Generation: preserve the existing interactive SolutionsAccordion + sticky callout
    // (with #enquiry-form updated to /contact-us) and MetricsFunnelSection verbatim.
    if (section.settings.id === 'leadgen-solutions') {
      const leadgenSolutions = {
        ...leadGenerationContent.solutions,
        id: 'leadgen-solutions',
        closing: leadGenerationContent.solutions.closing.map((part) =>
          typeof part === 'string'
            ? part
            : { ...part, href: part.href === '#enquiry-form' ? '/contact-us' : part.href },
        ),
      };
      rendered.push(<SolutionsSection key={key} solutions={leadgenSolutions} />);
      continue;
    }

    if (section.settings.id === 'leadgen-metrics') {
      rendered.push(
        <div key={key} id="leadgen-metrics">
          <MetricsFunnelSection metrics={leadGenerationContent.metrics} />
        </div>,
      );
      continue;
    }

    switch (section.layout) {
      case 'service_hero': rendered.push(<ServiceHero key={key} section={section} />); break;
      case 'intro_split':
        rendered.push(
          <IntroSplit
            key={key}
            section={resolveWebsiteDesignIntroSection(section, featuredMedia)}
            headingId={headingId}
          />,
        );
        break;
      case 'card_grid': rendered.push(<CardGrid key={key} section={section} headingId={headingId} />); break;
      case 'media_features': rendered.push(<MediaFeatures key={key} section={section} headingId={headingId} />); break;
      case 'text_band': rendered.push(<TextBand key={key} section={section} headingId={headingId} />); break;
      case 'icon_grid': rendered.push(<IconGrid key={key} section={section} headingId={headingId} />); break;
      case 'process_steps': rendered.push(<ProcessSteps key={key} section={section} headingId={headingId} />); break;
      case 'tech_groups': rendered.push(<TechGroups key={key} section={section} headingId={headingId} />); break;
      case 'proof': rendered.push(<Proof key={key} section={section} headingId={headingId} />); break;
      case 'location_band': rendered.push(<LocationBand key={key} section={section} headingId={headingId} />); break;
      case 'faq': rendered.push(<Faq key={key} section={section} headingId={headingId} />); break;
      case 'final_cta': rendered.push(<FinalCta key={key} section={section} headingId={headingId} />); break;
      case 'rich_text': rendered.push(<RichTextSection key={key} section={section} headingId={headingId} />); break;
      default: break;
    }
  }

  return <>{rendered}</>;
}
