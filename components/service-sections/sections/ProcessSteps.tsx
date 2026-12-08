import { ChevronRight } from 'lucide-react';
import type { ProcessStepsSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon } from '../parts';

/**
 * Default icon cycle used when a step does not specify an explicit ACF `icon`.
 * Any ACF-provided `step.icon` always takes precedence via `getIcon(step.icon)`.
 */
const DEFAULT_STEP_ICONS = [
  'ClipboardList',
  'Target',
  'LayoutTemplate',
  'PenTool',
  'Code2',
  'CheckSquare',
  'Rocket',
  'Headset',
] as const;

/**
 * 8-column desktop slot classes for centering incomplete stepper rows (1, 2, or 3 cards)
 * while keeping full 4-card rows evenly distributed across all 8 tracks.
 * Static class strings ensure Tailwind JIT preserves every utility class.
 */
const DESKTOP_ROW_SLOTS: Record<1 | 2 | 3 | 4, readonly string[]> = {
  1: ['lg:col-span-2 lg:col-start-4'],
  2: ['lg:col-span-2 lg:col-start-3', 'lg:col-span-2 lg:col-start-5'],
  3: ['lg:col-span-2 lg:col-start-2', 'lg:col-span-2 lg:col-start-4', 'lg:col-span-2 lg:col-start-6'],
  4: [
    'lg:col-span-2 lg:col-start-1',
    'lg:col-span-2 lg:col-start-3',
    'lg:col-span-2 lg:col-start-5',
    'lg:col-span-2 lg:col-start-7',
  ],
};

function getDesktopStepperSlot(index: number, total: number): string {
  const rem = (total % 4) as 0 | 1 | 2 | 3;
  if (rem === 0) return '';
  const fullRowItems = Math.floor(total / 4) * 4;
  if (index < fullRowItems) {
    return DESKTOP_ROW_SLOTS[4][index % 4];
  }
  return DESKTOP_ROW_SLOTS[rem][index - fullRowItems];
}

/**
 * Process steps section driven by ACF `steps` and `variant`:
 * - `stepper` (default): 4-column desktop / 2-column tablet / 1-column mobile numbered step cards
 *   with connecting circular arrows, Lucide icons, and blue/green accent highlights.
 * - `vertical`: stacked vertical timeline with numbered nodes and vertical connector line.
 */
export default function ProcessSteps({ section, headingId }: { section: ProcessStepsSection; headingId: string }) {
  const { settings, steps, variant = 'stepper' } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';
  const n = steps.length;
  const isWordPressProcess = settings.id === 'wordpress-development-process';
  const isSeoProcess =
    settings.id === 'seo-process' ||
    settings.id === 'facebook-ads-process' ||
    settings.id === 'instagram-process' ||
    settings.id === 'youtube-campaign-process' ||
    settings.id === 'graphic-design-process' ||
    settings.id === 'logo-design-process' ||
    settings.id === 'design-workflow' ||
    settings.id === 'design-process' ||
    settings.id === 'ui-ux-methodology' ||
    settings.id === 'ui-ux-process' ||
    settings.id === 'mobile-app-process' ||
    settings.id === 'android-app-process' ||
    settings.id === 'hybrid-app-process' ||
    settings.id === 'ios-app-process' ||
    settings.id === 'utility-app-process' ||
    settings.id === 'business-app-process' ||
    settings.id === 'technology-delivery-process' ||
    settings.id === 'backend-process' ||
    settings.id === 'frontend-process' ||
    settings.id === 'database-process' ||
    settings.id === 'cloud-process' ||
    settings.id === 'workflow-process' ||
    settings.id === 'webapp-process' ||
    settings.id === 'erp-process' ||
    settings.id === 'crm-process' ||
    settings.id === 'lms-process' ||
    settings.id === 'booking-process' ||
    settings.id === 'inventory-process' ||
    settings.id === 'api-process' ||
    settings.id === 'cbs-process' ||
    settings.id === 'sem-process';
  const isStaticHtmlProcess =
    settings.id === 'static-html-development-process' ||
    settings.id === 'instagram-strategy-steps' ||
    settings.id === 'experience-approach' ||
    settings.id === 'ui-ux-methodology';
  const useLeftHeader =
    isWordPressProcess ||
    isStaticHtmlProcess ||
    isSeoProcess ||
    settings.id === 'smm-process' ||
    settings.id === 'dm-process' ||
    settings.id === 'redesign-process' ||
    settings.id === 'landing-process' ||
    settings.id === 'shopify-process' ||
    settings.id === 'woocommerce-process' ||
    settings.id === 'linkedin-campaign-planning' ||
    settings.id === 'linkedin-management-process' ||
    settings.id === 'pinterest-process' ||
    settings.id === 'twitter-process' ||
    settings.id === 'bp-process';
  const hideFloatingNumberBadges = isWordPressProcess || isSeoProcess;

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      className={
        dark
          ? isStaticHtmlProcess
            ? '!py-10 md:!py-14'
            : undefined
          : `relative overflow-hidden bg-gradient-to-br from-[#F7FAFF] via-[#FBFEFF] to-[#F2FCF5]${
              isStaticHtmlProcess ? ' !py-10 md:!py-14' : ''
            }`
      }
    >
      {/* Subtle top-right & bottom-left ambient washes matching approved design */}
      {!dark && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-gradient-to-br from-[#0DC54A]/12 to-[#0753F6]/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-gradient-to-tr from-[#0DC54A]/12 to-[#0753F6]/10 blur-3xl"
          />
        </>
      )}

      {/* Section header */}
      {useLeftHeader ? (
        <header className={`${isStaticHtmlProcess ? 'mb-7 md:mb-8' : 'mb-8 md:mb-9'} w-full max-w-none text-left`}>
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
          <span
            aria-hidden="true"
            className="mt-2.5 block h-[3px] w-12 rounded-full bg-[#16C64F]"
          />
          {settings.intro && (
            <p
              className={`mt-3 w-full max-w-none text-[15px] leading-[1.68] md:text-base ${
                dark ? 'text-white/75' : 'text-[#444444]'
              }`}
            >
              {settings.intro}
            </p>
          )}
        </header>
      ) : (
        <div className="mb-10 grid gap-4 md:mb-12 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="lg:col-span-6">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
            <span
              aria-hidden="true"
              className="mt-3 block h-[3px] w-12 rounded-full bg-[#16C64F]"
            />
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
      )}

      {variant === 'vertical' ? (
        <ol
          className={
            isStaticHtmlProcess
              ? 'grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'
              : 'relative mx-auto max-w-4xl space-y-5'
          }
        >
          {steps.map((step, i) => {
            const stepNum = String(i + 1).padStart(2, '0');
            const Icon = getIcon(step.icon || DEFAULT_STEP_ICONS[i % DEFAULT_STEP_ICONS.length]);
            const isLast = i === n - 1;
            const isBlueHighlight = !dark && n >= 3 && i === 1;
            const isGreenHighlight = !dark && n >= 4 && isLast;

            const cardClasses = dark
              ? 'border-white/12 bg-white/[0.05]'
              : isGreenHighlight
                ? 'border-[#1CC955]/55 bg-[#EEFCF1] shadow-[0_12px_28px_-20px_rgba(16,201,75,0.24)] hover:border-[#16C64F]'
                : isBlueHighlight
                  ? 'border-[#2E77FA]/55 bg-[#EFF5FF] shadow-[0_12px_28px_-20px_rgba(7,83,246,0.24)] hover:border-[#0B63F6]'
                  : 'border-[#05044A]/[0.08] bg-white shadow-[0_12px_28px_-20px_rgba(5,4,74,0.18)] hover:border-[#0753F6]/30 hover:shadow-[0_14px_30px_-18px_rgba(7,83,246,0.22)]';

            return (
              <li
                key={step.title}
                className={`relative flex items-start rounded-[20px] border transition-[border-color,box-shadow] duration-200 ${
                  isStaticHtmlProcess ? 'h-full gap-3.5 p-4 sm:gap-4 sm:p-5' : 'gap-4 p-5 sm:gap-5 sm:p-6'
                } ${cardClasses}`}
              >
                {!isLast && !isStaticHtmlProcess && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[38px] top-[64px] -bottom-6 w-px bg-[#0753F6]/20 sm:left-[44px]"
                  />
                )}
                <span
                  className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums ring-1 ${
                    isGreenHighlight
                      ? 'bg-[#D7F7DF] text-[#14B547] ring-[#16C64F]/20'
                      : 'bg-[#EEF4FF] text-[#0753F6] ring-[#0753F6]/15'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {!hideFloatingNumberBadges && (
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                          isGreenHighlight
                            ? 'bg-[#16C64F] text-white'
                            : isBlueHighlight
                              ? 'bg-[#0B63F6] text-white'
                              : 'bg-[#E5EEFF] text-[#05044A]'
                        }`}
                      >
                        {stepNum}
                      </span>
                    )}
                    <h3
                      className={`text-[16.5px] font-bold leading-snug sm:text-[17px] ${
                        dark ? 'text-white' : isGreenHighlight ? 'text-[#14B547]' : 'text-[#05044A]'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>
                  {step.text && (
                    <p
                      className={`${isStaticHtmlProcess ? 'mt-1.5' : 'mt-2'} text-[14.5px] leading-relaxed ${
                        dark ? 'text-white/75' : 'text-[#444444]'
                      }`}
                    >
                      {step.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        /* Stepper: 4-col desktop when divisible by 4, or 8-col desktop with centered incomplete final rows (1, 2, or 3 cards); 2-col tablet with centered odd final card; 1-col mobile */
        <ol
          className={`grid grid-cols-1 gap-y-8 md:grid-cols-2 md:gap-x-7 md:gap-y-9 lg:gap-x-7 lg:gap-y-10 ${
            n % 4 !== 0 ? 'lg:grid-cols-8' : 'lg:grid-cols-4'
          }`}
        >
          {steps.map((step, i) => {
            const stepNum = String(i + 1).padStart(2, '0');
            const isLast = i === n - 1;
            const endOfTabletRow = (i + 1) % 2 === 0 || isLast;
            const endOfDesktopRow = (i + 1) % 4 === 0 || isLast;
            const desktopSlot = getDesktopStepperSlot(i, n);
            const tabletOddLast =
              n % 2 === 1 && isLast
                ? 'md:col-span-2 md:mx-auto md:w-[calc(50%-0.875rem)] lg:mx-0 lg:w-full'
                : '';
            const Icon = getIcon(step.icon || DEFAULT_STEP_ICONS[i % DEFAULT_STEP_ICONS.length]);

            const isBlueHighlight = !dark && n >= 3 && i === 1;
            const isGreenHighlight = !dark && n >= 4 && isLast;

            const cardClasses = dark
              ? 'border-white/12 bg-white/[0.05]'
              : isGreenHighlight
                ? 'border-[#1CC955]/60 bg-[#EEFCF1] shadow-[0_14px_30px_-20px_rgba(16,201,75,0.28)] hover:border-[#16C64F]'
                : isBlueHighlight
                  ? 'border-[#2E77FA]/60 bg-[#EFF5FF] shadow-[0_14px_30px_-20px_rgba(7,83,246,0.28)] hover:border-[#0B63F6]'
                  : 'border-[#05044A]/[0.07] bg-white shadow-[0_12px_28px_-18px_rgba(5,4,74,0.16)] hover:border-[#0753F6]/30 hover:shadow-[0_16px_34px_-18px_rgba(7,83,246,0.22)]';

            const badgeClasses = isGreenHighlight
              ? 'bg-[#16C64F] text-white shadow-[0_4px_10px_-3px_rgba(22,198,79,0.5)]'
              : isBlueHighlight
                ? 'bg-[#0B63F6] text-white shadow-[0_4px_10px_-3px_rgba(11,99,246,0.5)]'
                : 'bg-[#E5EEFF] text-[#05044A] ring-1 ring-[#0753F6]/12';

            const iconClasses = isGreenHighlight
              ? 'bg-[#D7F7DF] text-[#14B547]'
              : isBlueHighlight
                ? 'bg-[#DCEBFF] text-[#0753F6]'
                : 'bg-[#EEF4FF] text-[#0753F6]';

            const titleClasses = dark
              ? 'text-white'
              : isGreenHighlight
                ? 'text-[#14B547]'
                : 'text-[#05044A]';

            return (
              <li
                key={step.title}
                className={`relative flex flex-col rounded-[20px] border transition-[border-color,box-shadow] duration-300 ${
                  hideFloatingNumberBadges ? 'px-5 py-5 xl:px-6 xl:py-6' : 'px-5 pt-7 pb-5 xl:px-6 xl:pt-7 xl:pb-6'
                } ${cardClasses} ${tabletOddLast} ${desktopSlot}`}
              >
                {/* Floating top-edge number badge (omitted when step titles already carry internal numbering) */}
                {!hideFloatingNumberBadges && (
                  <span
                    className={`absolute -top-3.5 left-5 inline-flex h-7 min-w-[44px] items-center justify-center rounded-lg px-2.5 text-xs font-bold tabular-nums tracking-wide ${badgeClasses}`}
                  >
                    {stepNum}
                  </span>
                )}

                {/* Icon tile + step title */}
                <div className="flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClasses}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <h3 className={`text-[16px] font-bold leading-snug ${titleClasses}`}>
                    {step.title}
                  </h3>
                </div>

                {step.text && (
                  <p className={`mt-3.5 text-[14px] leading-relaxed ${dark ? 'text-white/75' : 'text-[#444444]'}`}>
                    {step.text}
                  </p>
                )}

                {/* Connecting arrow on tablet (768px–1023px: between col 1 and col 2) */}
                {!endOfTabletRow && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] z-10 hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#05044A]/10 bg-white text-[#0753F6] shadow-[0_4px_12px_-4px_rgba(5,4,74,0.22)] md:flex lg:hidden"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                )}

                {/* Connecting arrow on desktop (1024px+: between cards in each 4-card row) */}
                {!endOfDesktopRow && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] z-10 hidden h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#05044A]/10 bg-white text-[#0753F6] shadow-[0_4px_12px_-4px_rgba(5,4,74,0.22)] lg:flex"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {settings.id === 'landing-process' && section.note && (
        <p
          className={`mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed md:text-base ${
            dark ? 'text-white/85' : 'text-[#05044A]'
          }`}
        >
          {section.note}
        </p>
      )}

      {settings.cta && (
        <div className="mt-10">
          <CtaLink link={settings.cta} tone={tone} />
        </div>
      )}
    </SectionShell>
  );
}
