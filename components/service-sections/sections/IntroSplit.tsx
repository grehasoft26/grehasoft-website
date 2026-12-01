import type { IntroSplitSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { RichTextBlock, Visual } from '../parts';

/**
 * Introduction. Without a visual it is an editorial spread: heading in the left five columns (sticky from 1024px),
 * the first paragraph set as a large lead and the rest as body copy on the right. With a visual it is a classic
 * content + visual split (`visual-right` / `visual-left`): eyebrow, two-line H2 from 1280px, green rule, body, green CTA.
 */
export default function IntroSplit({ section, headingId }: { section: IntroSplitSection; headingId: string }) {
  const { settings, body, visual, variant } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';

  if (!visual) {
    const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
          </div>
          <div className="lg:col-span-7 lg:border-l lg:border-dark/10 lg:pl-10">
            {settings.intro && <p className={`mb-5 text-lg leading-relaxed ${dark ? 'text-white/80' : 'text-dark'}`}>{settings.intro}</p>}
            {paragraphs ? (
              <>
                <p className={`text-xl md:text-[1.375rem] font-medium leading-[1.55] tracking-[-0.01em] ${dark ? 'text-white' : 'text-dark'}`}>{paragraphs[0]}</p>
                {paragraphs.length > 1 && (
                  <div className={`mt-6 space-y-4 text-base leading-[1.75] ${dark ? 'text-white/70' : 'text-text-gray'}`}>
                    {paragraphs.slice(1).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <RichTextBlock text={body} tone={tone} />
            )}
            {(settings.cta || settings.ctaSecondary) && (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <CtaLink link={settings.cta} tone={tone} />
                <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
              </div>
            )}
          </div>
        </div>
      </SectionShell>
    );
  }

  // With a visual: content column + art-directed visual. From 1280px the content column is 670px so the /services H2
  // (40px) sets in two lines; a short green rule follows the heading; the CTA is the green accent button.
  const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;
  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} className="relative overflow-hidden">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10 xl:grid-cols-[minmax(0,670px)_minmax(0,1fr)] xl:gap-12">
        <div className={variant === 'visual-left' ? 'lg:order-2' : ''}>
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="xl:max-w-[42rem] xl:text-wrap">{settings.heading}</SectionHeading>
          {settings.intro && <p className={`mt-4 text-lg leading-[1.7] ${dark ? 'text-white/80' : 'text-dark'}`}>{settings.intro}</p>}
          {paragraphs ? (
            <div className={`mt-4 max-w-[40rem] space-y-5 text-base md:text-[17px] lg:text-lg leading-[1.7] ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          ) : (
            <RichTextBlock text={body} tone={tone} className="mt-4" />
          )}
          {(settings.cta || settings.ctaSecondary) && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <CtaLink link={settings.cta} variant="accent" tone={tone} />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
            </div>
          )}
        </div>
        <div className={`mx-auto w-full max-w-[560px] lg:max-w-none ${variant === 'visual-left' ? 'lg:order-1' : ''}`}>
          <Visual visual={visual} sizes="(max-width: 1023px) 92vw, 520px" />
        </div>
      </div>
    </SectionShell>
  );
}
