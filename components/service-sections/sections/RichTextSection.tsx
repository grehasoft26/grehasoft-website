import type { RichText, RichTextSection as RichTextSectionData } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { RichTextBlock } from '../parts';

/** Inline-link styling for the Software Development experience section (brand blue, underlined, green on hover, focus ring). */
const SWDEV_LINK_CLASS =
  '[&_a]:font-medium [&_a]:text-[#0753f6] [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a]:transition-colors [&_a:hover]:text-[#1ab728] [&_a:focus-visible]:rounded-sm [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-[#0753f6]';

/** Splits rich text into one RichText per paragraph (HTML `<p>` blocks or plain paragraphs), keeping each paragraph's markup. */
function splitParagraphs(body: RichText): RichText[] {
  if (body.kind === 'paragraphs') return body.paragraphs.map((p) => ({ kind: 'paragraphs', paragraphs: [p] }));
  const blocks = [...body.html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/gi)].map((m) => m[0]);
  return (blocks.length ? blocks : [body.html]).map((html) => ({ kind: 'html', html }));
}

/** Fallback free-text section: optional heading block and one readable column of rich text. */
export default function RichTextSection({ section, headingId }: { section: RichTextSectionData; headingId: string }) {
  const { settings, body } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';

  // Software Development "Experience & Engineering Approach": editorial layout. Left-aligned eyebrow and heading, then
  // the section's paragraphs as compact blocks (alternating blue/green left accent) in a 2 x 2 grid (2 columns from
  // 768px, 1 column below). Every paragraph and its inline links are rendered unchanged.
  if (settings.id === 'swdev-experience') {
    const paragraphs = splitParagraphs(body);
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={settings.heading ? headingId : undefined}
        className="!bg-[#F5F8FF] !py-12 md:!py-14"
      >
        <header className="mb-7 text-left md:mb-8">
          <Eyebrow tone="light">{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone="light" className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
        </header>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-x-4 md:gap-y-3">
          {paragraphs.map((paragraph, i) => {
            const green = i % 2 === 1;
            return (
              <li
                key={i}
                className={`rounded-[14px] border border-[#0753F6]/10 border-l-[3px] bg-white px-4 py-4 md:px-5 ${
                  green ? 'border-l-[#1AB728]' : 'border-l-[#0753F6]'
                }`}
              >
                <RichTextBlock
                  text={paragraph}
                  tone="light"
                  className={`!text-[15px] !leading-[1.75] !text-[#05044A]/80 md:!text-base ${SWDEV_LINK_CLASS}`}
                />
              </li>
            );
          })}
        </ol>
        {settings.cta && <div className="mt-6"><CtaLink link={settings.cta} tone={tone} /></div>}
      </SectionShell>
    );
  }

  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={settings.heading ? headingId : undefined}>
      <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} className="mb-6" />
      <RichTextBlock text={body} tone={tone} className="mx-auto max-w-3xl" />
      {settings.cta && <div className="mt-6 flex justify-center"><CtaLink link={settings.cta} tone={tone} /></div>}
    </SectionShell>
  );
}
