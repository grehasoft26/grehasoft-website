import Image from 'next/image';
import type { FinalCtaSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';

const CTA_HIGHLIGHT_GRADIENT = {
  backgroundImage: 'linear-gradient(90deg, #02A8FA 0%, #0753F6 42%, #1AB728 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

/**
 * Closing call to action. On navy it renders a clean, content-focused floating deep-navy conversion card
 * (badge, white + blue-to-green gradient heading, supporting copy, and primary/secondary CTAs) without
 * any hardcoded illustration, transitioning cleanly into the site footer.
 */
export default function FinalCta({ section, headingId }: { section: FinalCtaSection; headingId: string }) {
  const { settings, body } = section;
  const dark = settings.background === 'navy';
  const tone = dark ? 'dark' : 'light';

  if (!dark) {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <div className="relative mx-auto max-w-3xl text-center">
          <Eyebrow tone={tone} className="justify-center">{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
          {settings.intro && <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-dark md:text-xl">{settings.intro}</p>}
          {body && <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-text-gray md:text-base">{body}</p>}
          {(settings.cta || settings.ctaSecondary) && (
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <CtaLink link={settings.cta} tone={tone} />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
            </div>
          )}
        </div>
      </SectionShell>
    );
  }

  const headingMatch = settings.heading?.match(/^(.+?)\s+(Your Business\??)$/);
  const badgeText = settings.eyebrow || "Let's Build Together";
  const compactWide = settings.id === 'start-your-website-project';

  return (
    <section
      id={settings.id}
      aria-labelledby={headingId}
      className={`relative overflow-hidden scroll-mt-24 bg-[#F5F7FC] ${
        compactWide ? 'py-10 md:py-14' : 'py-16 md:py-24'
      }`}
    >
      {/* Subtle outer light-section corner washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.12)_0%,transparent_72%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(7,83,246,0.09)_0%,transparent_72%)] blur-2xl"
      />

      <div className="container-custom relative">
        {/* Standalone Floating Deep-Navy Content-Focused CTA Card */}
        <div
          className={`relative overflow-hidden rounded-[28px] bg-[#05044A] bg-[radial-gradient(ellipse_at_50%_0%,#0D276E_0%,#050938_55%,#030521_100%)] shadow-[0_28px_60px_-20px_rgba(5,4,74,0.45),0_12px_28px_-14px_rgba(7,83,246,0.3)] md:rounded-[40px] ${
            compactWide
              ? 'px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-11 xl:px-14 xl:py-12'
              : 'px-6 py-12 sm:px-10 sm:py-14 lg:px-16 lg:py-16 xl:py-20'
          }`}
        >
          {/* Flowing blue & green edge lighting accents inside the card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.35)_0%,rgba(7,83,246,0.35)_45%,transparent_75%)] blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-80 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.42)_0%,rgba(7,83,246,0.24)_52%,transparent_75%)] blur-2xl"
          />
          {/* Subtle top-left & bottom-right flowing light arcs */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 150"
            fill="none"
            className="pointer-events-none absolute left-0 top-0 h-32 w-56 opacity-70"
          >
            <path d="M -10 110 C 45 75, 95 45, 145 -10" stroke="#02A8FA" strokeWidth="18" strokeOpacity="0.22" />
            <path d="M -10 124 C 42 88, 86 58, 128 -10" stroke="#1AB728" strokeWidth="5" strokeOpacity="0.6" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 260 150"
            fill="none"
            className="pointer-events-none absolute bottom-0 right-0 h-32 w-56 opacity-75"
          >
            <path d="M 110 160 C 165 110, 210 85, 270 35" stroke="#0753F6" strokeWidth="22" strokeOpacity="0.28" />
            <path d="M 135 160 C 185 118, 222 92, 270 50" stroke="#1AB728" strokeWidth="5" strokeOpacity="0.65" />
          </svg>

          <div className={`relative mx-auto text-center ${compactWide ? 'w-full' : 'max-w-3xl'}`}>
            <p
              className={`inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-sm font-semibold text-white backdrop-blur-sm ${
                compactWide ? 'mb-2.5' : 'mb-4'
              }`}
            >
              <Image
                src="/images/icon.png"
                alt=""
                aria-hidden="true"
                width={20}
                height={18}
                className="h-[17px] w-auto shrink-0"
              />
              <span>{badgeText}</span>
            </p>

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS.replace(' text-balance', '')} ${
                  compactWide
                    ? 'text-[1.75rem] sm:text-[2.1rem] md:text-[2.25rem] lg:text-[2.35rem] xl:whitespace-nowrap xl:text-[2.65rem]'
                    : 'text-[1.9rem] sm:text-[2.25rem] md:text-[2.5rem] lg:text-[2.75rem] xl:text-[3rem]'
                }`}
              >
                {headingMatch ? (
                  compactWide ? (
                    <>
                      <span className="text-white">{headingMatch[1]}</span>{' '}
                      <span
                        className="bg-clip-text text-transparent"
                        style={CTA_HIGHLIGHT_GRADIENT}
                      >
                        {headingMatch[2]}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block text-white">{headingMatch[1]}</span>
                      <span
                        className="inline-block bg-clip-text text-transparent"
                        style={CTA_HIGHLIGHT_GRADIENT}
                      >
                        {headingMatch[2]}
                      </span>
                    </>
                  )
                ) : (
                  <span className="text-white">{settings.heading}</span>
                )}
              </h2>
            )}

            {/* Subtle curved green accent line below heading */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 12"
              fill="none"
              className={`mx-auto ${compactWide ? 'mt-2 h-2.5 w-36' : 'mt-3.5 h-3 w-40'}`}
            >
              <path
                d="M 3 9 Q 85 1 177 6"
                stroke="#1AB728"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>

            {settings.intro && (
              <p
                className={
                  compactWide
                    ? 'mt-3 text-[16.5px] font-semibold leading-[1.55] text-white md:text-[18px]'
                    : 'mx-auto mt-5 max-w-2xl text-[16.5px] font-semibold leading-[1.6] text-white md:text-[18px]'
                }
              >
                {settings.intro}
              </p>
            )}

            {body && (
              <p
                className={
                  compactWide
                    ? 'mt-2.5 text-[14.5px] leading-[1.65] text-white/75 md:text-[15.5px]'
                    : 'mx-auto mt-3.5 max-w-2xl text-[14.5px] leading-[1.7] text-white/75 md:text-[15.5px]'
                }
              >
                {body}
              </p>
            )}

            {(settings.cta || settings.ctaSecondary) && (
              <div
                className={
                  compactWide
                    ? 'mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row'
                    : 'mt-8 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center'
                }
              >
                <CtaLink link={settings.cta} tone="dark" />
                <CtaLink
                  link={settings.ctaSecondary}
                  variant="secondary"
                  tone="dark"
                  className="!border-[#3B82F6]/65 bg-white/[0.03] hover:!border-[#60A5FA] hover:!bg-[#0753F6]/15"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
