import type { ReactNode } from 'react';
import type { ServiceSection, TextBandSection } from '@/lib/service-sections/types';
import SectionShell from './SectionShell';
import { Eyebrow, SectionHeading } from './SectionHeader';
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

/**
 * Flexible service-page renderer: renders the given (already adapted and validated) sections in order. Each section
 * gets a stable heading id for aria-labelledby. A page renders only the sections it has, in whatever order it lists
 * them; the hero, when present, is expected first (it holds the page's H1).
 */
export default function ServiceSections({ sections }: { sections: ServiceSection[] }) {
  const rendered: ReactNode[] = [];

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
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
    switch (section.layout) {
      case 'service_hero': rendered.push(<ServiceHero key={key} section={section} />); break;
      case 'intro_split': rendered.push(<IntroSplit key={key} section={section} headingId={headingId} />); break;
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
