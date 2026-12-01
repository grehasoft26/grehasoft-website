import type { ServiceSection } from '@/lib/service-sections/types';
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

/**
 * Flexible service-page renderer: renders the given (already adapted and validated) sections in order. Each section
 * gets a stable heading id for aria-labelledby. A page renders only the sections it has, in whatever order it lists
 * them; the hero, when present, is expected first (it holds the page's H1).
 */
export default function ServiceSections({ sections }: { sections: ServiceSection[] }) {
  return (
    <>
      {sections.map((section, i) => {
        const headingId = `${section.settings.id || `section-${i + 1}`}-heading`;
        const key = `${section.layout}-${i}`;
        switch (section.layout) {
          case 'service_hero': return <ServiceHero key={key} section={section} />;
          case 'intro_split': return <IntroSplit key={key} section={section} headingId={headingId} />;
          case 'card_grid': return <CardGrid key={key} section={section} headingId={headingId} />;
          case 'media_features': return <MediaFeatures key={key} section={section} headingId={headingId} />;
          case 'text_band': return <TextBand key={key} section={section} headingId={headingId} />;
          case 'icon_grid': return <IconGrid key={key} section={section} headingId={headingId} />;
          case 'process_steps': return <ProcessSteps key={key} section={section} headingId={headingId} />;
          case 'tech_groups': return <TechGroups key={key} section={section} headingId={headingId} />;
          case 'proof': return <Proof key={key} section={section} headingId={headingId} />;
          case 'location_band': return <LocationBand key={key} section={section} headingId={headingId} />;
          case 'faq': return <Faq key={key} section={section} headingId={headingId} />;
          case 'final_cta': return <FinalCta key={key} section={section} headingId={headingId} />;
          case 'rich_text': return <RichTextSection key={key} section={section} headingId={headingId} />;
          default: return null;
        }
      })}
    </>
  );
}
