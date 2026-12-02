import { Layers } from 'lucide-react';
import type { TechGroupsSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon } from '../parts';

/**
 * Technology stack: centred header followed by a 2-column grid of compact white cards with ACF-driven icon tiles
 * (falling back to a generic Layers icon when omitted), Grehasoft brand green headings, subtle corner washes,
 * and dynamic technology chip pills.
 */
export default function TechGroups({ section, headingId }: { section: TechGroupsSection; headingId: string }) {
  const { settings, groups } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';
  const isLeftAlignedHeader = settings.id === 'wordpress-technologies';

  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
      {isLeftAlignedHeader ? (
        <header className="mb-7 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS.replace(' text-balance', '')} w-full max-w-none [text-wrap:wrap]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
          {settings.intro && (
            <p className={`mt-2.5 max-w-5xl text-[15px] leading-[1.68] md:text-base ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
              {settings.intro}
            </p>
          )}
        </header>
      ) : (
        <header className="mx-auto mb-7 max-w-4xl text-center md:mb-9">
          <Eyebrow tone={tone} className="justify-center">
            {settings.eyebrow}
          </Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="mx-auto max-w-4xl">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mx-auto mt-3 max-w-3xl text-[15px] leading-relaxed md:text-base ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
              {settings.intro}
            </p>
          )}
        </header>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        {groups.map((group, i) => {
          const isGreen = i % 2 === 1;
          const isOddLast = groups.length % 2 === 1 && i === groups.length - 1;
          const Icon = getIcon(group.icon, Layers);

          return (
            <li
              key={group.title}
              className={`relative flex flex-col overflow-hidden rounded-[24px] border border-[#05044A]/[0.08] bg-white p-5 shadow-[0_14px_36px_-24px_rgba(5,4,74,0.22)] transition-shadow duration-300 hover:shadow-[0_18px_42px_-22px_rgba(5,4,74,0.28)] xl:p-6 ${isOddLast ? 'md:col-span-2' : ''}`}
            >
              {/* Subtle decorative bottom-right corner accent */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-10 -bottom-10 h-28 w-44 rounded-tl-[100%] ${
                  isGreen
                    ? 'bg-gradient-to-tl from-[#1AB728]/[0.15] via-[#1AB728]/[0.05] to-transparent'
                    : 'bg-gradient-to-tl from-[#0753F6]/[0.14] via-[#0753F6]/[0.05] to-transparent'
                }`}
              />

              {/* Top row: ACF-driven icon tile + heading & description */}
              <div className="relative z-10 flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                    isGreen ? 'bg-[#ECFBF0] text-[#1AB728]' : 'bg-[#EEF4FF] text-[#0753F6]'
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold leading-snug text-[#1AB728] xl:text-[19px]">
                    {group.title}
                  </h3>
                  {group.text && (
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#444444]">
                      {group.text}
                    </p>
                  )}
                </div>
              </div>

              {/* Technology pills */}
              {group.chips.length > 0 && (
                <ul
                  className="relative z-10 mt-4 flex flex-wrap gap-2"
                  aria-label={`${group.title} technologies`}
                >
                  {group.chips.map((chip) => (
                    <li
                      key={chip}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold text-[#05044A] ${
                        isGreen ? 'bg-[#ECFBF0]' : 'bg-[#EEF4FF]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${isGreen ? 'bg-[#1AB728]' : 'bg-[#0753F6]'}`}
                      />
                      {chip}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {settings.cta && (
        <div className="mt-10 text-center">
          <CtaLink link={settings.cta} tone={tone} />
        </div>
      )}
    </SectionShell>
  );
}
