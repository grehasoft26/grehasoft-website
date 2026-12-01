import type { RichTextSection as RichTextSectionData } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader from '../SectionHeader';
import CtaLink from '../CtaLink';
import { RichTextBlock } from '../parts';

/** Fallback free-text section: optional heading block and one readable column of rich text. */
export default function RichTextSection({ section, headingId }: { section: RichTextSectionData; headingId: string }) {
  const { settings, body } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={settings.heading ? headingId : undefined}>
      <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} className="mb-6" />
      <RichTextBlock text={body} tone={tone} className="mx-auto max-w-3xl" />
      {settings.cta && <div className="mt-6 flex justify-center"><CtaLink link={settings.cta} tone={tone} /></div>}
    </SectionShell>
  );
}
