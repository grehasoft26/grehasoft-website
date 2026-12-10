import { BadgeCheck, Folder } from 'lucide-react';
import type { ProofSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { BRAND_GRADIENT_TEXT, Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon, RichTextBlock } from '../parts';

/** Compact stat highlight used in single-paragraph Proof headers (no oversized card or empty space). */
function CompactStatHighlight({ statValue, statLabel }: { statValue?: string; statLabel?: string }) {
  if (!statValue && !statLabel) return null;
  return (
    <div className="inline-flex items-center gap-3.5 rounded-2xl border border-[#0753F6]/15 bg-[linear-gradient(145deg,#F6FAFF_0%,#EDF4FF_60%,#EFFBF2_100%)] px-4 py-2.5 shadow-[0_8px_22px_-16px_rgba(5,4,74,0.22)]">
      {statValue && (
        <span
          className="text-[2rem] font-black leading-none tracking-[-0.04em] sm:text-[2.25rem]"
          style={BRAND_GRADIENT_TEXT}
        >
          {statValue}
        </span>
      )}
      {statLabel && (
        <span className="border-l-2 border-[#1AB728]/45 pl-3.5 text-[13.5px] font-semibold leading-tight text-[#05044A] sm:text-[14px]">
          {statLabel}
        </span>
      )}
    </div>
  );
}

/** Generic stat highlight card driven entirely by ACF `statValue` and `statLabel`. */
function StatHighlight({ statValue, statLabel }: { statValue?: string; statLabel?: string }) {
  if (!statValue && !statLabel) return null;
  return (
    <div className="relative mt-6 overflow-hidden rounded-[22px] border border-[#0753F6]/12 bg-[linear-gradient(145deg,#F6FAFF_0%,#EDF4FF_60%,#EFFBF2_100%)] p-5 shadow-[0_14px_34px_-22px_rgba(5,4,74,0.2)] sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.2)_0%,rgba(7,83,246,0.1)_60%,transparent_75%)]"
      />
      <div className="relative z-10 flex flex-wrap items-center gap-4 sm:gap-5">
        {statValue && (
          <span
            className="text-[3rem] font-black leading-none tracking-[-0.04em] sm:text-[3.5rem]"
            style={BRAND_GRADIENT_TEXT}
          >
            {statValue}
          </span>
        )}
        {statLabel && (
          <p className="min-w-[10rem] flex-1 border-l-2 border-[#1AB728]/40 pl-4 text-[14.5px] font-semibold leading-snug text-[#05044A] sm:text-[15px]">
            {statLabel}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Backend Development "Local Expertise, Global Delivery" top block: eyebrow and H2 in a full-width row (one or two
 * balanced lines); below it, the lead and supporting paragraphs in the left column and the evidence / CTA card in the
 * right column, stretched to the same height as the paragraphs (stacked below 1024px, card at its natural height).
 * Every paragraph and the CTA come from the section's own data.
 */
function FullWidthHeaderTop({
  section,
  headingId,
  introParagraph,
  middleParagraphs,
  evidenceParagraph,
}: {
  section: ProofSection;
  headingId: string;
  introParagraph?: string;
  middleParagraphs: string[];
  evidenceParagraph: string | null;
}) {
  const { settings, body, statValue, statLabel } = section;
  const hasCard = Boolean(evidenceParagraph || settings.cta || settings.ctaSecondary);
  return (
    <div>
      <header className="w-full max-w-none text-left">
        {settings.eyebrow && (
          <div className="mb-3 flex items-center gap-3">
            <Eyebrow tone="light" className="!mb-0">
              {settings.eyebrow}
            </Eyebrow>
            <span aria-hidden="true" className="hidden h-px w-16 bg-gradient-to-r from-[#1AB728]/55 to-transparent sm:inline-block" />
          </div>
        )}
        {settings.heading && (
          <h2
            id={headingId}
            className={`${SECTION_H2_CLASS} w-full max-w-none text-[1.75rem] sm:text-[2rem] md:text-[2.25rem] xl:text-[2.5rem]`}
          >
            <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
              {settings.heading}
            </span>
          </h2>
        )}
      </header>

      <div className="mt-5 grid grid-cols-1 gap-6 md:mt-6 lg:grid-cols-12 lg:items-stretch lg:gap-10">
        <div className={`text-left ${hasCard ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {introParagraph ? (
            <p className="text-[15px] font-medium leading-[1.68] text-[#05044A]/90 md:text-[15.5px]">{introParagraph}</p>
          ) : (
            <RichTextBlock text={body} tone="light" />
          )}
          {middleParagraphs.length > 0 && (
            <div className="mt-4 space-y-4 text-[15px] leading-[1.72] text-[#444444]">
              {middleParagraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          )}
          <StatHighlight statValue={statValue} statLabel={statLabel} />
        </div>
        {hasCard && (
          <div className="flex lg:col-span-5">
            <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[22px] border border-[#0753F6]/12 bg-[linear-gradient(165deg,#F5F9FF_0%,#EDF4FF_100%)] p-5 shadow-[0_12px_30px_-22px_rgba(5,4,74,0.22)] md:px-6">
              <svg aria-hidden="true" viewBox="0 0 120 72" fill="none" className="pointer-events-none absolute bottom-0 right-0 h-16 w-28">
                <path d="M 120 72 H 16 C 46 56, 78 32, 120 12 V 72 Z" fill="#0753F6" fillOpacity="0.09" />
                <path d="M 120 72 H 54 C 76 60, 96 44, 120 30 V 72 Z" fill="#02A8FA" fillOpacity="0.14" />
              </svg>
              <div className="relative z-10">
                {evidenceParagraph && <p className="text-[15px] leading-[1.68] text-[#333B52]">{evidenceParagraph}</p>}
              </div>
              {(settings.cta || settings.ctaSecondary) && (
                <div className="relative z-10 mt-5 flex flex-col items-start gap-3">
                  <CtaLink link={settings.cta} tone="dark" className="focus-visible:outline-primary" />
                  <CtaLink link={settings.ctaSecondary} variant="secondary" tone="light" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const FULL_WIDTH_HEADER_IDS = new Set(['backend-local-global']);

/**
 * Experience & Proof section: 3-column desktop layout (left: eyebrow, gradient H2, intro + dynamic stat highlight;
 * middle: supporting body paragraphs with vertical divider; right: softly tinted evidence card with CTA) above
 * equal-width white feature cards driven by ACF `points` and `point.icon`.
 */
export default function Proof({ section, headingId }: { section: ProofSection; headingId: string }) {
  const { settings, statValue, statLabel, body, points } = section;
  const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;

  const introParagraph = paragraphs?.[0];
  const middleParagraphs = paragraphs ? paragraphs.slice(1, Math.max(1, paragraphs.length - 1)) : [];
  const evidenceParagraph = paragraphs && paragraphs.length > 1 ? paragraphs[paragraphs.length - 1] : null;
  const hasMiddle = middleParagraphs.length > 0;
  const useCompactHeader = !hasMiddle && !evidenceParagraph;
  const isWordPressExperience =
    settings.id === 'wordpress-experience' ||
    settings.id === 'seo-experience-results' ||
    settings.id === 'facebook-ads-experience' ||
    settings.id === 'experience-expertise';
  const pointsGridCols = points.length === 4 ? 'md:grid-cols-2 xl:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3';

  if (settings.id === 'bp-global-experience') {
    const leadParagraphs = paragraphs && paragraphs.length > 1 ? paragraphs.slice(0, -1) : paragraphs ?? [];
    const quoteText = paragraphs && paragraphs.length > 1 ? paragraphs[paragraphs.length - 1] : null;
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="relative overflow-hidden !py-10 md:!py-14"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          <div className="flex flex-col justify-center lg:col-span-7">
            <Eyebrow tone="light">{settings.eyebrow}</Eyebrow>
            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none !text-[1.6rem] !leading-[1.16] sm:!text-[1.9rem] md:!text-[2.05rem] lg:!text-[2.15rem] xl:!text-[2.35rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
            <div className="mt-4 space-y-3 text-[15px] leading-[1.7] text-text-gray md:text-base">
              {leadParagraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'font-medium text-[#05044A]' : undefined}>
                  {p}
                </p>
              ))}
            </div>
          </div>

          {quoteText && (
            <div className="flex lg:col-span-5">
              <blockquote className="relative flex w-full flex-col justify-center overflow-hidden rounded-[22px] border border-[#0753F6]/15 bg-[linear-gradient(155deg,#F5F9FF_0%,#EDF4FF_60%,#EFFBF2_100%)] p-6 shadow-[0_14px_34px_-22px_rgba(5,4,74,0.22)]">
                <span aria-hidden="true" className="mb-3 block h-1 w-12 rounded-full bg-[#1AB728]" />
                <p className="text-[15.5px] font-medium italic leading-[1.68] text-[#05044A] md:text-base">
                  &ldquo;{quoteText}&rdquo;
                </p>
              </blockquote>
            </div>
          )}
        </div>

        {settings.intro && (
          <h3 className="mt-8 text-[17px] font-bold leading-snug text-[#05044A] md:mt-10 md:text-lg">
            {settings.intro}
          </h3>
        )}

        {points.length > 0 && (
          <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
            {points.map((point, i) => {
              const Icon = getIcon(point.icon, BadgeCheck);
              const isGreen = i % 2 === 1;
              const desktopSlot =
                points.length === 5
                  ? i === 3
                    ? 'lg:col-span-2 lg:col-start-2'
                    : i === 4
                      ? 'lg:col-span-2 lg:col-start-4'
                      : 'lg:col-span-2'
                  : 'lg:col-span-2';
              const tabletOddLast =
                points.length % 2 === 1 && i === points.length - 1
                  ? 'md:col-span-2 md:mx-auto md:w-1/2 lg:mx-0 lg:w-full'
                  : '';
              return (
                <li
                  key={point.title}
                  className={`flex h-full items-start gap-3.5 rounded-[20px] border border-dark/[0.08] bg-white p-5 shadow-[0_12px_28px_-22px_rgba(5,4,74,0.18)] ${tabletOddLast} ${desktopSlot}`}
                >
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isGreen ? 'bg-[#1AB728]/12 text-[#1AB728]' : 'bg-[#0753F6]/10 text-[#0753F6]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[16px] font-bold leading-snug text-[#1AB728]">{point.title}</h4>
                    <p className="mt-1.5 text-[14.5px] leading-[1.6] text-[#444444]">{point.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionShell>
    );
  }

  if (settings.id === 'bp-collaboration') {
    const assetTitle = paragraphs?.[0];
    const assetDesc = paragraphs?.[1];
    const geoNote = paragraphs?.[2];
    const strategicPanel = points[0];
    const strategicParas = strategicPanel ? strategicPanel.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : [];
    const expBlock = points[1];
    const ctaBox = points[2];
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="relative overflow-hidden !py-10 md:!py-14"
      >
        {/* Full-width left-aligned section header at original heading size */}
        <header className="mb-6 w-full max-w-none text-left md:mb-7">
          <Eyebrow tone="light">{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none text-left !text-[1.6rem] !leading-[1.16] sm:!text-[1.9rem] md:!text-[2.05rem] lg:!text-[2.15rem] xl:!text-[2.3rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
        </header>

        {/* Equal-height two-column content below the full-width heading */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch lg:gap-6">
          {/* Left column: Brand asset card + Scalable Geographic Integration card */}
          <div className="flex flex-col gap-4 text-left lg:col-span-5">
            {(assetTitle || assetDesc) && (
              <div className="flex flex-1 flex-col justify-center rounded-[20px] border border-[#0753F6]/12 bg-white p-5 text-left shadow-[0_12px_30px_-22px_rgba(5,4,74,0.2)]">
                {assetTitle && <h3 className="text-[17px] font-bold leading-snug text-[#05044A]">{assetTitle}</h3>}
                {assetDesc && <p className="mt-2 text-[15px] leading-[1.65] text-text-gray">{assetDesc}</p>}
              </div>
            )}

            {geoNote && (
              <div className="flex flex-1 flex-col justify-center rounded-[20px] border border-[#C9E8D1] bg-[#EAF8EE] p-5 text-left text-[15px] leading-[1.65] text-[#05044A]">
                <p>{geoNote}</p>
              </div>
            )}
          </div>

          {/* Right column: Complete Strategic Solutions panel (natural content height, zero excess whitespace) */}
          <div className="flex flex-col text-left lg:col-span-7">
            {strategicPanel && (
              <div className="flex h-full flex-col justify-center rounded-[22px] border border-dark/[0.08] bg-white p-5 text-left shadow-[0_14px_34px_-22px_rgba(5,4,74,0.2)] md:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dark/[0.08] pb-3">
                  <h3 className="text-lg font-bold leading-snug text-[#05044A]">{strategicPanel.title}</h3>
                  {strategicPanel.subtitle && (
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#1AB728]">
                      {strategicPanel.subtitle}
                    </span>
                  )}
                </div>

                {strategicParas[0] && (
                  <p className="mt-3.5 text-left text-[15px] leading-[1.65] text-text-gray">{strategicParas[0]}</p>
                )}

                {(statValue || statLabel || expBlock) && (
                  <div className="mt-3.5 rounded-2xl border border-[#0753F6]/12 bg-[linear-gradient(145deg,#F6FAFF_0%,#EDF4FF_60%,#EFFBF2_100%)] p-4 text-left">
                    <div className="flex flex-wrap items-center gap-3.5">
                      <span
                        className="text-[2rem] font-black leading-none tracking-[-0.04em]"
                        style={BRAND_GRADIENT_TEXT}
                      >
                        {statValue || expBlock?.subtitle}
                      </span>
                      <span className="border-l-2 border-[#1AB728]/45 pl-3.5 text-sm font-bold text-[#05044A]">
                        {statLabel || expBlock?.title}
                      </span>
                    </div>
                    {expBlock?.text && (
                      <p className="mt-2 text-left text-[14.5px] leading-[1.62] text-[#333B52]">{expBlock.text}</p>
                    )}
                  </div>
                )}

                {strategicParas.slice(1).map((p, i) => (
                  <p key={i} className="mt-3.5 text-left text-[15px] leading-[1.65] text-text-gray">
                    {p}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Compact full-width CTA bar preserving original collaboration CTA */}
        {(ctaBox || settings.cta) && (
          <div className="mt-5 flex flex-col gap-4 rounded-[22px] bg-[#05044A] bg-[linear-gradient(145deg,#05044A_0%,#0B1E66_70%,#0F4A4A_100%)] p-5 text-left text-white shadow-[0_18px_38px_-20px_rgba(5,4,74,0.45)] sm:flex-row sm:items-center sm:justify-between md:p-6">
            <div className="min-w-0">
              {ctaBox?.title && <h3 className="text-lg font-bold leading-snug text-white">{ctaBox.title}</h3>}
              {ctaBox?.text && <p className="mt-1.5 text-[15px] leading-[1.6] text-white/80">{ctaBox.text}</p>}
            </div>
            {settings.cta && (
              <div className="shrink-0">
                <CtaLink link={settings.cta} tone="dark" />
              </div>
            )}
          </div>
        )}
      </SectionShell>
    );
  }

  if (isWordPressExperience) {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className={`relative overflow-hidden !py-10 md:!py-14 ${settings.background === 'tint' ? '' : 'bg-white'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.12)_0%,rgba(7,83,246,0.08)_55%,transparent_75%)] blur-2xl"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left Column: Eyebrow, single-line desktop heading & lead paragraph */}
          <div className="flex h-full flex-col justify-center lg:col-span-7">
            {settings.eyebrow && (
              <div className="mb-2.5 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-px w-16 bg-gradient-to-r from-[#1AB728]/55 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none !text-[1.55rem] !leading-[1.18] !tracking-[-0.025em] sm:!text-[1.8rem] md:!text-[1.95rem] lg:!text-[1.6rem] xl:!text-[1.8rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}

            {introParagraph ? (
              <div className="mt-3 space-y-3">
                <p className="text-[15px] font-medium leading-[1.66] text-[#05044A]/90 md:text-[15.5px]">
                  {introParagraph}
                </p>
                {middleParagraphs.map((paragraph, i) => (
                  <p key={i} className="text-[15px] leading-[1.66] text-[#333B52]">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              <RichTextBlock text={body} tone="light" className="mt-3" />
            )}

            {settings.id === 'experience-expertise' && (statValue || statLabel) && (
              <div className="mt-4">
                <CompactStatHighlight statValue={statValue} statLabel={statLabel} />
              </div>
            )}
          </div>

          {/* Right Column: Compact equal-height evidence card */}
          {(evidenceParagraph || settings.cta || settings.ctaSecondary) && (
            <div className="flex h-full lg:col-span-5">
              <div className="relative flex h-full w-full flex-col justify-center overflow-hidden rounded-[22px] border border-[#0753F6]/12 bg-[linear-gradient(165deg,#F5F9FF_0%,#EDF4FF_100%)] p-5 shadow-[0_12px_30px_-22px_rgba(5,4,74,0.22)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 72"
                  fill="none"
                  className="pointer-events-none absolute bottom-0 right-0 h-14 w-24"
                >
                  <path d="M 120 72 H 16 C 46 56, 78 32, 120 12 V 72 Z" fill="#0753F6" fillOpacity="0.09" />
                  <path d="M 120 72 H 54 C 76 60, 96 44, 120 30 V 72 Z" fill="#02A8FA" fillOpacity="0.14" />
                </svg>

                <div className="relative z-10">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1AB728]/14 text-[#1AB728]">
                    <Folder aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  {evidenceParagraph && (
                    <p className="mt-2.5 text-[15px] leading-[1.64] text-[#333B52]">
                      {evidenceParagraph}
                    </p>
                  )}
                </div>

                {(settings.cta || settings.ctaSecondary) && (
                  <div className="relative z-10 mt-4 flex flex-col items-start gap-3">
                    <CtaLink link={settings.cta} tone="dark" className="focus-visible:outline-primary" />
                    <CtaLink link={settings.ctaSecondary} variant="secondary" tone="light" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      className="relative overflow-hidden bg-white py-14 md:py-20"
    >
      {/* Subtle decorative top-right light wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.12)_0%,rgba(7,83,246,0.08)_55%,transparent_75%)] blur-2xl"
      />

      {FULL_WIDTH_HEADER_IDS.has(settings.id ?? '') ? (
        <FullWidthHeaderTop
          section={section}
          headingId={headingId}
          introParagraph={introParagraph}
          middleParagraphs={middleParagraphs}
          evidenceParagraph={evidenceParagraph}
        />
      ) : useCompactHeader ? (
        /* Compact Header: full-width single-line desktop heading above intro (left) + compact stat & CTA (right) */
        <div>
          {settings.eyebrow && (
            <div className="mb-3 flex items-center gap-3">
              <Eyebrow tone="light" className="!mb-0">
                {settings.eyebrow}
              </Eyebrow>
              <span
                aria-hidden="true"
                className="hidden h-px w-16 bg-gradient-to-r from-[#1AB728]/55 to-transparent sm:inline-block"
              />
            </div>
          )}

          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} text-[1.75rem] sm:text-[2rem] md:text-[2.125rem] xl:text-[2.25rem]${
                settings.id === 'leadgen-partner' ? '' : ' xl:whitespace-nowrap'
              }`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}

          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-2xl">
              {introParagraph ? (
                <p className="text-[15px] font-medium leading-[1.68] text-[#05044A]/90 md:text-[15.5px]">
                  {introParagraph}
                </p>
              ) : (
                <RichTextBlock text={body} tone="light" />
              )}
            </div>

            {(statValue || statLabel || settings.cta || settings.ctaSecondary) && (
              <div className="flex flex-wrap items-center gap-4 lg:shrink-0 lg:justify-end">
                <CompactStatHighlight statValue={statValue} statLabel={statLabel} />
                {(settings.cta || settings.ctaSecondary) && (
                  <div className="flex flex-wrap items-center gap-3">
                    <CtaLink link={settings.cta} tone="dark" className="focus-visible:outline-primary" />
                    <CtaLink link={settings.ctaSecondary} variant="secondary" tone="light" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Existing 3-Column Top Layout (Website Design & multi-paragraph proof sections, unchanged) */
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8 xl:items-stretch xl:gap-8">
          {/* Left Column – Heading, Lead Copy & Dynamic Stat Highlight */}
          <div className={hasMiddle ? 'md:col-span-12 xl:col-span-5' : 'md:col-span-12 xl:col-span-7'}>
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-px w-16 bg-gradient-to-r from-[#1AB728]/55 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} text-[1.875rem] sm:text-[2.125rem] md:text-[2.25rem] xl:text-[2.5rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}

            {introParagraph ? (
              <p className="mt-4 text-[15px] font-medium leading-[1.68] text-[#05044A]/90 md:text-[15.5px]">
                {introParagraph}
              </p>
            ) : (
              <RichTextBlock text={body} tone="light" className="mt-4" />
            )}

            <StatHighlight statValue={statValue} statLabel={statLabel} />
          </div>

          {/* Middle Column – Supporting Content */}
          {middleParagraphs.length > 0 && (
            <div className="flex flex-col justify-center space-y-5 text-[15px] leading-[1.72] text-[#444444] md:col-span-6 xl:col-span-4 xl:border-l xl:border-dark/10 xl:pl-8 xl:pt-6">
              {middleParagraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          )}

          {/* Right Column – Evidence / CTA Card */}
          {(evidenceParagraph || settings.cta || settings.ctaSecondary) && (
            <div className={hasMiddle ? 'md:col-span-6 xl:col-span-3 xl:flex xl:items-center' : 'md:col-span-12 xl:col-span-5 xl:flex xl:items-center'}>
              <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[22px] border border-[#0753F6]/12 bg-[linear-gradient(165deg,#F5F9FF_0%,#EDF4FF_100%)] p-6 shadow-[0_12px_30px_-22px_rgba(5,4,74,0.22)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 72"
                  fill="none"
                  className="pointer-events-none absolute bottom-0 right-0 h-16 w-28"
                >
                  <path d="M 120 72 H 16 C 46 56, 78 32, 120 12 V 72 Z" fill="#0753F6" fillOpacity="0.09" />
                  <path d="M 120 72 H 54 C 76 60, 96 44, 120 30 V 72 Z" fill="#02A8FA" fillOpacity="0.14" />
                </svg>

                <div className="relative z-10">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1AB728]/14 text-[#1AB728]">
                    <Folder aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                  </span>
                  {evidenceParagraph && (
                    <p className="mt-4 text-[15px] leading-[1.68] text-[#333B52]">
                      {evidenceParagraph}
                    </p>
                  )}
                </div>

                {(settings.cta || settings.ctaSecondary) && (
                  <div className="relative z-10 mt-6 flex flex-col items-start gap-3">
                    <CtaLink link={settings.cta} tone="dark" className="focus-visible:outline-primary" />
                    <CtaLink link={settings.ctaSecondary} variant="secondary" tone="light" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Feature Cards driven by ACF points & point.icon */}
      {points.length > 0 && (
        <ul className={`mt-10 grid grid-cols-1 gap-5 md:mt-12 ${pointsGridCols}`}>
          {points.map((point, i) => {
            const Icon = getIcon(point.icon, BadgeCheck);
            const isGreen = i % 2 === 1;
            const isCenteredLastTablet = points.length === 3 && i === 2;
            // Backend "Local Expertise" points have titles only: icon and title centred, shorter vertical padding.
            const isCompactPoint = FULL_WIDTH_HEADER_IDS.has(settings.id ?? '') && !point.text;
            return (
              <li
                key={point.title}
                className={`relative flex gap-4 overflow-hidden rounded-[22px] border border-dark/[0.08] bg-white ${isCompactPoint ? 'items-center px-6 py-[18px]' : 'items-start p-6'} shadow-[0_12px_32px_-20px_rgba(5,4,74,0.18)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/25 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                  isCenteredLastTablet ? 'md:col-span-2 md:mx-auto md:w-1/2 xl:col-span-1 xl:mx-0 xl:w-full' : ''
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 110 56"
                  fill="none"
                  className="pointer-events-none absolute bottom-0 right-0 h-12 w-24"
                >
                  <path
                    d="M 110 56 H 16 C 48 44, 78 24, 110 6 V 56 Z"
                    fill={isGreen ? '#1AB728' : '#0753F6'}
                    fillOpacity="0.1"
                  />
                  <path
                    d="M 110 56 H 54 C 76 46, 94 34, 110 22 V 56 Z"
                    fill={isGreen ? '#4ADE80' : '#02A8FA'}
                    fillOpacity="0.15"
                  />
                </svg>

                <span
                  className={`relative z-10 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    isGreen ? 'bg-[#1AB728]/12 text-[#1AB728]' : 'bg-[#0753F6]/10 text-[#0753F6]'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                </span>

                <div className="relative z-10 min-w-0 flex-1">
                  <h3 className="text-[17px] font-bold leading-snug text-[#1AB728]">
                    {point.title}
                  </h3>
                  {!isCompactPoint && (
                    <p className="mt-2 text-[14.5px] leading-[1.62] text-[#444444]">
                      {point.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
