import { ChevronRight } from 'lucide-react';
import type { ProcessStepsSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon } from '../parts';

/**
 * Process steps section driven by ACF `steps` and `variant`:
 * - `stepper` (default): 4-column desktop / 2-column tablet / 1-column mobile numbered step cards with connecting arrows.
 * - `vertical`: stacked vertical timeline with numbered nodes and vertical connector line.
 * Renders each step's ACF `icon` when provided and falls back cleanly to automatic step numbering (`01`, `02`, ...).
 */
export default function ProcessSteps({ section, headingId }: { section: ProcessStepsSection; headingId: string }) {
  const { settings, steps, variant = 'stepper' } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';
  const n = steps.length;

  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
      {/* Section header */}
      <div className="mb-10 grid gap-4 md:mb-12 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="lg:col-span-6">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
        </div>
        {settings.intro && (
          <p
            className={`text-[15px] leading-relaxed md:text-base lg:col-span-6 lg:border-l lg:pl-8 ${
              dark ? 'border-white/15 text-white/75' : 'border-[#05044A]/10 text-[#444444]'
            }`}
          >
            {settings.intro}
          </p>
        )}
      </div>

      {variant === 'vertical' ? (
        <ol className="relative mx-auto max-w-4xl space-y-5">
          {steps.map((step, i) => {
            const stepNum = String(i + 1).padStart(2, '0');
            const Icon = step.icon ? getIcon(step.icon) : null;
            const isLast = i === n - 1;
            return (
              <li
                key={step.title}
                className={`relative flex items-start gap-4 rounded-[20px] border p-5 sm:gap-5 sm:p-6 ${
                  dark
                    ? 'border-white/12 bg-white/[0.05]'
                    : 'border-[#05044A]/[0.08] bg-white shadow-[0_12px_28px_-20px_rgba(5,4,74,0.2)]'
                }`}
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[38px] top-[64px] -bottom-6 w-px bg-[#0753F6]/20 sm:left-[44px]"
                  />
                )}
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-sm font-bold tabular-nums text-[#0753F6] ring-1 ring-[#0753F6]/15">
                  {Icon ? <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} /> : stepNum}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex rounded-md bg-[#EEF4FF] px-2 py-0.5 text-xs font-bold tabular-nums text-[#05044A]">
                      {stepNum}
                    </span>
                    <h3 className={`text-[17px] font-bold leading-snug ${dark ? 'text-white' : 'text-[#05044A]'}`}>
                      {step.title}
                    </h3>
                  </div>
                  {step.text && (
                    <p className={`mt-2 text-[14.5px] leading-relaxed ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
                      {step.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        /* Stepper: 4-col desktop, 2-col tablet, 1-col mobile */
        <ol className="grid grid-cols-1 gap-y-8 md:grid-cols-2 md:gap-x-8 md:gap-y-9 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-10">
          {steps.map((step, i) => {
            const stepNum = String(i + 1).padStart(2, '0');
            const isLast = i === n - 1;
            const endOfTabletRow = (i + 1) % 2 === 0 || isLast;
            const endOfDesktopRow = (i + 1) % 4 === 0 || isLast;
            const Icon = step.icon ? getIcon(step.icon) : null;

            return (
              <li
                key={step.title}
                className={`relative flex flex-col rounded-[20px] border px-5 pt-7 pb-5 transition-[border-color,box-shadow] duration-300 xl:px-6 xl:pt-8 xl:pb-6 ${
                  dark
                    ? 'border-white/12 bg-white/[0.05]'
                    : 'border-[#05044A]/[0.08] bg-white shadow-[0_12px_28px_-20px_rgba(5,4,74,0.22)] hover:border-[#0753F6]/30 hover:shadow-[0_16px_34px_-18px_rgba(7,83,246,0.22)]'
                }`}
              >
                {/* Floating top-edge number badge */}
                <span className="absolute -top-3.5 left-5 inline-flex h-7 min-w-[44px] items-center justify-center rounded-lg bg-[#EEF4FF] px-2.5 text-xs font-bold tabular-nums tracking-wide text-[#05044A] ring-1 ring-[#0753F6]/15">
                  {stepNum}
                </span>

                {/* Optional ACF icon (or automatic step number fallback) + step title */}
                <div className="flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-sm font-bold tabular-nums text-[#0753F6]"
                  >
                    {Icon ? <Icon className="h-5 w-5" strokeWidth={2} /> : stepNum}
                  </span>
                  <h3 className={`text-[16.5px] font-bold leading-snug ${dark ? 'text-white' : 'text-[#05044A]'}`}>
                    {step.title}
                  </h3>
                </div>

                {step.text && (
                  <p className={`mt-3.5 text-[14.5px] leading-relaxed ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
                    {step.text}
                  </p>
                )}

                {/* Connecting arrow on tablet (768px–1023px: between col 1 and col 2) */}
                {!endOfTabletRow && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-[calc(100%+16px)] z-10 hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#05044A]/10 bg-white text-[#0753F6] shadow-[0_4px_12px_-4px_rgba(5,4,74,0.25)] md:flex lg:hidden"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                )}

                {/* Connecting arrow on desktop (1024px+: between cards in each 4-card row) */}
                {!endOfDesktopRow && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-[calc(100%+16px)] z-10 hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#05044A]/10 bg-white text-[#0753F6] shadow-[0_4px_12px_-4px_rgba(5,4,74,0.25)] lg:flex"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {settings.cta && (
        <div className="mt-10">
          <CtaLink link={settings.cta} tone={tone} />
        </div>
      )}
    </SectionShell>
  );
}
