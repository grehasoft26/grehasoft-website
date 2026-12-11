import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { toInternalHref } from '@/lib/internal-href';
import type { CardGridSection, SectionLink, TitledItem } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading, SplitHeader } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon, ItemIcon, Visual } from '../parts';
import LayoutThumb from './LayoutThumb';
import ShowcaseCarousel from './ShowcaseCarousel';
import WebDesignSolutionsSlider from './WebDesignSolutionsSlider';
import AnimatedFeatureGrid from './AnimatedFeatureGrid';
import { sectionEyebrow } from '../eyebrowFallbacks';

/** Bento: the first two items are wide feature cards (from 1024px), the rest share the next row. */
function Bento({ items }: { items: TitledItem[] }) {
  const featured = items.length >= 5 ? 2 : 0;
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
      {items.map((item, i) => {
        const wide = i < featured;
        const lastOdd = i === items.length - 1 && (items.length - featured) % 2 === 1;
        return (
          <li
            key={item.title}
            className={`group flex rounded-[20px] border border-dark/[0.08] bg-white p-6 transition-colors hover:border-primary/30 md:p-7 ${wide ? 'flex-col gap-6 lg:col-span-3 lg:flex-row lg:items-center' : 'flex-col gap-5 lg:col-span-2'} ${lastOdd ? 'md:col-span-2 md:flex-row md:items-center md:gap-8 lg:col-span-2 lg:flex-col lg:items-stretch lg:gap-5' : ''}`}
          >
            <div className={`min-w-0 ${wide ? 'lg:flex-1' : ''} ${wide ? 'order-2 lg:order-1' : 'order-2'}`}>
              <div className="flex items-center gap-3">
                <ItemIcon name={item.icon} size="sm" />
                <h3 className="text-lg font-bold leading-snug tracking-[-0.01em] text-dark">{item.title}</h3>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-text-gray">{item.text}</p>
            </div>
            <LayoutThumb index={i} className={`order-1 h-auto shrink-0 ${wide ? 'w-full max-w-[220px] lg:order-2 lg:w-[38%] lg:max-w-none' : 'w-full max-w-[190px]'} ${lastOdd ? 'md:w-[190px] lg:w-full' : ''}`} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Compact check cards in a grid: 3 columns from 1280px, 2 from 768px, 1 below. Each card: blue outlined check (28px)
 * beside the green title (17 / 18px, line height 1.3), description about 6px below (15px, line height 1.55, #444444).
 * White card, light border, 16px radius, 16 / 18 / 20px padding; rows share a height; hover tints the border.
 */
function Checklist({ items }: { items: TitledItem[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3">
      {items.map((item) => (
        <li
          key={item.title}
          className="rounded-[16px] border border-dark/[0.09] bg-white p-4 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_14px_30px_-22px_rgba(5,4,74,0.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-[18px] lg:p-5"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 aria-hidden="true" strokeWidth={1.75} className="h-7 w-7 shrink-0 text-primary" />
            <h3 className="pt-[3px] text-[17px] font-bold leading-[1.3] text-accent md:text-lg">{item.title}</h3>
          </div>
          {item.text && <p className="mt-1 text-[15px] font-normal leading-[1.55] text-[#444444]">{item.text}</p>}
        </li>
      ))}
    </ul>
  );
}

const DARK_HEADING_GRADIENT = {
  backgroundImage: 'linear-gradient(90deg, #1E7BFF 0%, #02A8FA 58%, #22D3EE 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

/** 6-column desktop slots for a balanced 3 + 2 centered dark-card layout when descriptions are dense. */
const DARK_DENSE_SLOTS_5 = [
  'lg:col-span-2 lg:col-start-1',
  'lg:col-span-2 lg:col-start-3',
  'lg:col-span-2 lg:col-start-5',
  'lg:col-span-2 lg:col-start-2',
  'lg:col-span-2 lg:col-start-4',
];

/** 8-column desktop slots for a balanced 4 + 3 centered dark-card layout when 7 items are present. */
const DARK_SLOTS_7 = [
  'lg:col-span-2 lg:col-start-1',
  'lg:col-span-2 lg:col-start-3',
  'lg:col-span-2 lg:col-start-5',
  'lg:col-span-2 lg:col-start-7',
  'lg:col-span-2 lg:col-start-2',
  'lg:col-span-2 lg:col-start-4',
  'lg:col-span-2 lg:col-start-6',
];

const DARK_DENSE_CHAR_THRESHOLD = 180;

/** Dark glassmorphism cards driven by ACF `items` (5 in one row on xl for concise copy, 3+2 centered for dense 5, or 4+3 centered for 7). */
function DarkGlassCards({
  items,
  compact = false,
  inlineHeader = false,
  compactInlineIcon = false,
}: {
  items: TitledItem[];
  compact?: boolean;
  inlineHeader?: boolean;
  compactInlineIcon?: boolean;
}) {
  const odd = items.length % 2 === 1;
  const hasDenseCopy = items.some((item) => item.text.length > DARK_DENSE_CHAR_THRESHOLD);
  const useBalanced3Plus2 = items.length === 5 && (hasDenseCopy || compact);
  const useBalanced4Plus3 = items.length === 7;
  const xlCols = useBalanced4Plus3
    ? 'lg:grid-cols-8 lg:gap-4'
    : useBalanced3Plus2
      ? 'lg:grid-cols-6 lg:gap-4'
      : items.length >= 5
        ? 'xl:grid-cols-5 xl:gap-4'
        : items.length === 4
          ? 'xl:grid-cols-4 xl:gap-4'
          : 'xl:grid-cols-3 xl:gap-4';
  return (
    <ul className={`grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-4 ${xlCols}`}>
      {items.map((item, i) => {
        const isGreen = i % 2 === 1;
        const Icon = getIcon(item.icon, Sparkles);
        const isCenteredLastTablet = odd && i === items.length - 1;
        const denseSlot = useBalanced4Plus3 ? DARK_SLOTS_7[i] : useBalanced3Plus2 ? DARK_DENSE_SLOTS_5[i] : '';
        return (
          <li
            key={item.title}
            className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border ${compact ? 'p-4 md:p-5' : 'p-5'
              } backdrop-blur-md transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${isGreen
                ? 'border-[#1AB728]/40 bg-[linear-gradient(160deg,rgba(26,183,40,0.14)_0%,rgba(8,21,62,0.78)_42%,rgba(4,12,42,0.88)_100%)] shadow-[0_0_24px_-10px_rgba(26,183,40,0.45),inset_0_1px_0_rgba(134,239,172,0.22)] hover:border-[#1AB728]/70'
                : 'border-[#2563EB]/45 bg-[linear-gradient(160deg,rgba(7,83,246,0.18)_0%,rgba(8,21,62,0.78)_42%,rgba(4,12,42,0.88)_100%)] shadow-[0_0_24px_-10px_rgba(7,83,246,0.5),inset_0_1px_0_rgba(147,197,253,0.22)] hover:border-[#38BDF8]/70'
              } ${useBalanced3Plus2 || useBalanced4Plus3
                ? `${isCenteredLastTablet ? 'md:col-span-2 md:mx-auto md:w-1/2 lg:mx-0 lg:w-full' : ''} ${denseSlot}`
                : isCenteredLastTablet
                  ? 'md:col-span-2 md:mx-auto md:w-1/2 xl:col-span-1 xl:mx-0 xl:w-full'
                  : ''
              }`}
          >
            {/* Subtle bottom edge glow line */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-5 bottom-0 h-[2px] rounded-full opacity-75 ${isGreen
                ? 'bg-gradient-to-r from-transparent via-[#1AB728] to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#02A8FA] to-transparent'
                }`}
            />

            {compact ? (
              <>
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-white ${isGreen
                      ? 'border-[#4ADE80]/60 bg-gradient-to-br from-[#1AB728] to-[#0E7A20] shadow-[0_0_14px_rgba(26,183,40,0.42)]'
                      : 'border-[#60A5FA]/60 bg-gradient-to-br from-[#0753F6] to-[#0336A8] shadow-[0_0_14px_rgba(7,83,246,0.42)]'
                      }`}
                  >
                    <Icon aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  <h3 className="text-[15.5px] font-bold leading-snug text-[#1AB728] xl:text-[16.5px]">
                    {item.title}
                  </h3>
                </div>
                {item.text && (
                  <p className="mt-2.5 text-[13.5px] leading-[1.6] text-white/80 xl:text-[14px]">
                    {item.text}
                  </p>
                )}
              </>
            ) : inlineHeader ? (
              <>
                <div className={`flex items-center ${compactInlineIcon ? 'gap-2.5' : 'gap-3'}`}>
                  <span
                    className={`inline-flex ${compactInlineIcon ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'} shrink-0 items-center justify-center border text-white ${isGreen
                      ? 'border-[#4ADE80]/60 bg-gradient-to-br from-[#1AB728] to-[#0E7A20] shadow-[0_0_16px_rgba(26,183,40,0.45)]'
                      : 'border-[#60A5FA]/60 bg-gradient-to-br from-[#0753F6] to-[#0336A8] shadow-[0_0_16px_rgba(7,83,246,0.45)]'
                      }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={compactInlineIcon ? 'h-4 w-4' : 'h-[18px] w-[18px]'}
                      strokeWidth={2}
                    />
                  </span>
                  <h3
                    className={`min-w-0 flex-1 font-bold leading-snug text-white ${
                      compactInlineIcon
                        ? 'text-[15px] [text-wrap:balance] xl:text-[15.5px]'
                        : 'text-[16px] xl:text-[17px]'
                    }`}
                  >
                    {item.title}
                  </h3>
                </div>
                <p className="mt-3 w-full text-[13.5px] leading-[1.6] text-white/75 xl:text-[14px]">
                  {item.text}
                </p>
              </>
            ) : (
              <>
                {/* Prominent glowing icon badge resolved from item.icon */}
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border text-white ${isGreen
                    ? 'border-[#4ADE80]/60 bg-gradient-to-br from-[#1AB728] to-[#0E7A20] shadow-[0_0_18px_rgba(26,183,40,0.45)]'
                    : 'border-[#60A5FA]/60 bg-gradient-to-br from-[#0753F6] to-[#0336A8] shadow-[0_0_18px_rgba(7,83,246,0.45)]'
                    }`}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                </span>

                <h3 className="mt-4 text-[16px] font-bold leading-snug text-white xl:text-[17px]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-white/75 xl:text-[14px]">
                  {item.text}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Generic cards (variants icon / numbered / list); dense 8+ icon service grids use compact inline-icon animated cards. */
function Cards({
  items,
  variant,
  tone,
  inlineGreenHeading = false,
}: {
  items: TitledItem[];
  variant: 'icon' | 'numbered' | 'list';
  tone: 'light' | 'dark';
  inlineGreenHeading?: boolean;
}) {
  const hasDenseCopy = items.some((item) => item.text.length > DARK_DENSE_CHAR_THRESHOLD);
  if (variant === 'icon' && items.length >= 8 && hasDenseCopy && !inlineGreenHeading) {
    return <AnimatedFeatureGrid items={items} tone={tone} columns={2} className="mt-0" />;
  }
  const useTwoCol = items.length === 4 || (items.length >= 8 && hasDenseCopy);
  return (
    <ul className={useTwoCol ? 'grid gap-4 md:grid-cols-2 lg:gap-5' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'}>
      {items.map((item, i) => (
        <li key={item.title} className={`rounded-[18px] p-6 ${tone === 'dark' ? 'bg-white/[0.05] ring-1 ring-white/10' : 'border border-dark/[0.08] bg-white'}`}>
          {inlineGreenHeading && variant === 'icon' ? (
            <>
              <div className="flex items-center gap-3">
                <ItemIcon name={item.icon} tone={tone} size="sm" />
                <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug text-[#1AB728]">{item.title}</h3>
              </div>
              <p className={`mt-3 text-[15px] leading-relaxed ${tone === 'dark' ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
            </>
          ) : (
            <>
              {variant === 'numbered' ? (
                <span aria-hidden="true" className="text-sm font-bold text-primary">{String(i + 1).padStart(2, '0')}</span>
              ) : variant === 'icon' ? (
                <ItemIcon name={item.icon} tone={tone} size="sm" />
              ) : null}
              <h3 className={`mt-4 text-lg font-bold leading-snug ${tone === 'dark' ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
              <p className={`mt-2 text-[15px] leading-relaxed ${tone === 'dark' ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Card-style item collections. Each variant is its own composition so neighbouring sections never repeat:
 * `showcase` (intro + visual above an infinite carousel of illustrated cards), `bento` (feature cards with layout thumbnails),
 * `checklist` (centred heading above a grid of check cards), `dark` (navy brand columns), plus
 * generic `icon` / `numbered` / `list` cards.
 */
export default function CardGrid({ section, headingId }: { section: CardGridSection; headingId: string }) {
  const { settings, items, variant = 'icon' } = section;
  const tone = settings.background === 'navy' || variant === 'dark' ? 'dark' : 'light';
  const ctas = (settings.cta || settings.ctaSecondary) && (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <CtaLink link={settings.cta} tone={tone} />
      <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
    </div>
  );

  // Software Development "Why Custom Software": stacked left-aligned header (full-width intro), then the cards as a
  // centred grid (3 + 2 on desktop, 2 columns with a centred last card on tablet, 1 column on mobile). Every card uses
  // the same navy-dominant gradient (#05044A, with a subtle #1AB728 accent in the far corner).
  if (settings.id === 'swdev-why-custom') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <header className="mb-8 text-left md:mb-10">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mt-4 w-full max-w-none text-base leading-relaxed md:text-lg ${tone === 'dark' ? 'text-white/70' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-6 lg:gap-5">
          {items.map((item, i) => (
            <li
              key={item.title}
              className={`flex flex-col rounded-[18px] border border-white/10 bg-[linear-gradient(150deg,#05044A_0%,#05044A_72%,#08115A_88%,#0F4A4A_96%,#1AB728_118%)] p-6 shadow-[0_16px_34px_-22px_rgba(5,4,74,0.55)] md:col-span-2 ${
                // Centre incomplete rows: the odd last card on tablet; the 4th card opens the 2-card desktop row.
                items.length % 2 === 1 && i === items.length - 1 ? 'md:col-start-2 lg:col-start-auto' : ''
              } ${items.length === 5 && i === 3 ? 'lg:col-start-2' : ''}`}
            >
              <div className="flex items-center gap-3">
                <ItemIcon name={item.icon} tone="dark" size="sm" />
                <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug text-white">{item.title}</h3>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-white/80">{item.text}</p>
            </li>
          ))}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // Branding and Graphic Design: advantage cards keep their subtitle, description and tagline (the tagline is the
  // item text's second paragraph), followed by the section's closing quote (`note`).
  if (settings.id === 'branding-advantages') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        {/* Stacked, left-aligned header: label, heading, then the description at full section width. */}
        <header className="mb-8 text-left md:mb-10">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mt-4 w-full max-w-none text-base leading-relaxed md:text-lg ${tone === 'dark' ? 'text-white/70' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid gap-4 md:grid-cols-3 lg:gap-5">
          {items.map((item) => {
            const [description = '', ...rest] = item.text.split(/\n\s*\n/);
            const tagline = rest.join(' ').trim();
            return (
              <li
                key={item.title}
                className="flex h-full flex-col rounded-[18px] border border-dark/[0.08] bg-white p-6 shadow-[0_12px_28px_-22px_rgba(5,4,74,0.2)]"
              >
                <ItemIcon name={item.icon} tone={tone} size="sm" />
                {item.subtitle && (
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#1AB728]">{item.subtitle}</p>
                )}
                <h3 className={`${item.subtitle ? 'mt-1.5' : 'mt-4'} text-lg font-bold leading-snug text-dark`}>{item.title}</h3>
                <p className="mt-2 mb-4 text-[15px] leading-relaxed text-text-gray">{description.trim()}</p>
                {tagline && (
                  <p className="mt-auto border-t border-dark/[0.08] pt-4 text-sm font-medium italic leading-relaxed text-[#05044A]">
                    {tagline}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {section.note && (
          <blockquote className="mx-auto mt-8 max-w-3xl text-center text-base font-medium italic leading-relaxed text-[#05044A] md:mt-10 md:text-lg">
            {section.note}
          </blockquote>
        )}
        {ctas}
      </SectionShell>
    );
  }

  // Branding Packages: "What Makes Our Branding Process Different" — 2 intro paragraphs + 4 feature tag cards (no invented descriptions).
  if (settings.id === 'bp-process-difference') {
    const introParagraphs = (settings.intro ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} className="!py-10 md:!py-14">
        <header className="mb-6 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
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
          {introParagraphs.length > 0 && (
            <div className="mt-4 w-full max-w-none space-y-3 text-[15px] leading-[1.7] text-text-gray md:text-base">
              {introParagraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'font-medium text-[#05044A]' : undefined}>
                  {p}
                </p>
              ))}
            </div>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {items.map((item, i) => {
            const isEven = i % 2 === 1;
            return (
              <li
                key={item.title}
                className={`flex items-center gap-3.5 rounded-[18px] p-5 shadow-[0_8px_22px_-16px_rgba(5,4,74,0.16)] ${
                  isEven
                    ? 'border border-[#C9E8D1] bg-[#EAF8EE]'
                    : 'border border-[#C9DCFF] bg-[#EAF2FF]'
                }`}
              >
                <ItemIcon name={item.icon} tone="light" size="sm" />
                <h3 className="min-w-0 flex-1 text-[15.5px] font-bold leading-snug text-[#05044A]">{item.title}</h3>
              </li>
            );
          })}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // Branding Packages: "Why Your Business Needs Professional Branding Packages" — 3 paragraphs, pull quote, and 6 full-sentence benefit cards.
  if (settings.id === 'bp-why-branding') {
    const introParagraphs = (settings.intro ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} className="!py-10 md:!py-14">
        <header className="mb-7 w-full max-w-none text-left md:mb-9">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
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
          {introParagraphs.length > 0 && (
            <div className="mt-4 w-full max-w-none space-y-3.5 text-[15px] leading-[1.7] text-text-gray md:text-base">
              {introParagraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'font-medium text-[#05044A]' : undefined}>
                  {p}
                </p>
              ))}
            </div>
          )}
          {section.note && (
            <blockquote className="mt-6 rounded-2xl border-l-4 border-[#1AB728] bg-[#F5F9FF] px-5 py-4 text-[15.5px] font-medium italic leading-relaxed text-[#05044A] md:px-6 md:text-base">
              {section.note}
            </blockquote>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {items.map((item) => (
            <li
              key={item.title}
              className="flex h-full flex-col gap-3.5 rounded-[20px] border border-dark/[0.08] bg-white p-5 shadow-[0_12px_28px_-22px_rgba(5,4,74,0.2)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-6"
            >
              <ItemIcon name={item.icon} tone="light" size="sm" />
              <p className="text-[15px] font-medium leading-[1.65] text-[#05044A]">{item.title}</p>
            </li>
          ))}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // Branding and Graphic Design: the intro keeps its paragraph break (one paragraph per line of `intro`).
  if (settings.id === 'branding-why-grehasoft') {
    const introParagraphs = (settings.intro ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
    return (
      <SectionShell id={settings.id} background={tone === 'dark' ? 'navy' : settings.background} labelledBy={headingId}>
        {/* Stacked, left-aligned header: label, heading (one line on desktop when it fits), then the intro paragraphs
            at full section width. */}
        <header className="mb-8 text-left md:mb-10">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {introParagraphs.length > 0 && (
            <div className={`mt-4 w-full max-w-none space-y-3 text-base leading-relaxed md:text-lg ${tone === 'dark' ? 'text-white/70' : 'text-text-gray'}`}>
              {introParagraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </header>
        <Cards items={items} variant="icon" tone={tone} />
        {ctas}
      </SectionShell>
    );
  }

  if (variant === 'showcase' && settings.id === 'custom-website-design') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <div className="w-full text-center">
          <Eyebrow tone={tone} className="justify-center">
            {settings.eyebrow}
          </Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className="mx-auto w-full max-w-none text-center lg:whitespace-nowrap lg:!text-[2rem] xl:!text-[2.35rem]"
          >
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p
              className={`mx-auto mt-4 w-full max-w-[1120px] text-center text-base leading-[1.7] md:text-[17px] lg:text-[17.5px] ${
                tone === 'dark' ? 'text-white/75' : 'text-[#444444]'
              }`}
            >
              {settings.intro}
            </p>
          )}
          {ctas && <div className="flex justify-center [&>div]:justify-center">{ctas}</div>}
        </div>
        <div className="mt-8 md:mt-10">
          <WebDesignSolutionsSlider items={items} label={settings.heading} />
        </div>
      </SectionShell>
    );
  }

  if (variant === 'showcase') {
    return (
      // overflow-x-clip: the carousel runs edge to edge of the viewport; clip (not hidden) adds no scroll container.
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} className="overflow-x-clip">
        <div className={`grid items-center gap-10 ${section.visual ? 'lg:grid-cols-2 lg:gap-12' : ''}`}>
          <div>
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            <SectionHeading id={headingId} tone={tone}>{settings.heading}</SectionHeading>
            {settings.intro && (
              <p className={`mt-4 w-full max-w-none text-base md:text-[17px] lg:text-lg leading-[1.7] ${tone === 'dark' ? 'text-white/75' : 'text-[#444444]'}`}>{settings.intro}</p>
            )}
            {(settings.id === 'why-choose-grehasoft-seo' ||
              settings.id === 'sem-measurement' ||
              settings.id === 'smm-strategy' ||
              settings.id === 'dm-results-timelines' ||
              settings.id === 'landing-conversion-ux' ||
              settings.id === 'landing-strategy') &&
              section.note && (
                <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
                  {section.note}
                </p>
              )}
            {ctas}
          </div>
          {section.visual && (
            <div className="mx-auto w-full max-w-[600px] lg:max-w-none">
              <Visual visual={section.visual} sizes="(max-width: 1023px) 92vw, 600px" />
            </div>
          )}
        </div>
        <div className="mt-8 md:mt-10"><ShowcaseCarousel items={items} label={settings.heading} /></div>
      </SectionShell>
    );
  }

  if (variant === 'checklist') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        {/* Centred heading and intro, then the check cards; normal document flow. The H2 is capped at 40rem so it
            sets in two balanced lines on desktop; the intro is capped at 1060px so it fits two lines there. */}
        <div className="mx-auto max-w-[1060px] text-center">
          <Eyebrow tone={tone} className="justify-center">{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="mx-auto max-w-[40rem]">{settings.heading}</SectionHeading>
          {settings.intro && (
            <p className={`mx-auto mt-4 max-w-[1060px] text-base leading-[1.6] ${tone === 'dark' ? 'text-white/75' : 'text-[#444444]'}`}>{settings.intro}</p>
          )}
          {ctas && <div className="flex justify-center [&>div]:justify-center">{ctas}</div>}
        </div>
        <div className="mt-8 md:mt-10"><Checklist items={items} /></div>
        {settings.id === 'bp-conversion-strategy' && section.note && (
          <p className="mx-auto mt-7 max-w-3xl text-center text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
            {section.note}
          </p>
        )}
      </SectionShell>
    );
  }

  if (settings.id === 'smm-case-studies') {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="mb-6 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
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
          {settings.intro && (
            <p className="mt-3 w-full max-w-none text-[15px] leading-[1.68] text-text-gray md:text-base">
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
          {items.map((item) => (
            <li
              key={item.title}
              className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-dark/[0.08] bg-white shadow-[0_14px_34px_-24px_rgba(5,4,74,0.22)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_20px_40px_-24px_rgba(7,83,246,0.28)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {item.image && (
                <div className="flex h-28 w-full items-center justify-center border-b border-dark/[0.06] bg-white px-6 py-4 sm:h-32 md:h-36">
                  {/* Positioned logo box (full height, 200/220px max width): next/image fills it with object-contain,
                      so each logo keeps its proportions and is served resized instead of the full-size original. */}
                  <span className="relative block h-full w-full max-w-[200px] sm:max-w-[220px]">
                    <Image
                      src={item.image.url}
                      alt={item.image.alt}
                      fill
                      sizes="(max-width: 767px) 96px, 132px"
                      loading="lazy"
                      className="object-contain transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                  </span>
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-bold leading-snug text-[#1AB728] md:text-[19px]">
                  {item.title}
                </h3>
                {item.text && (
                  <p className="mt-2 text-[15px] leading-[1.65] text-text-gray">
                    {item.text}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  if (
    settings.id === 'dm-services' ||
    settings.id === 'branding-services' ||
    settings.id === 'swdev-services' ||
    settings.id === 'bp-brand-ecosystems' ||
    settings.id === 'bp-packages'
  ) {
    const titleLinks = settings.id === 'swdev-services';
    // branding-services: the card buttons read "Explore Services" (WordPress still stores "Explore Tech"; presentation
    // override only, links unchanged) and use the navy-to-blue brand gradient (#05044A -> #0753F6, left to right) with
    // white text, keeping the outlined button's pill shape, 48px height, padding and focus outline. Hover brightens
    // the gradient and lifts the button 2px (no lift under reduced motion).
    const gradientCardCta = settings.id === 'branding-services';
    const cardCta = (cta: SectionLink) =>
      gradientCardCta && cta.label.trim() === 'Explore Tech' ? { ...cta, label: 'Explore Services' } : cta;
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="mb-6 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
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
          {settings.intro && (
            <p className="mt-3 w-full max-w-none text-[15px] leading-[1.68] text-text-gray md:text-base">
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
          {items.map((item, i) => {
            const isOddLast = items.length % 2 === 1 && i === items.length - 1;
            return (
              <li
                key={item.title}
                className={`flex h-full flex-col justify-between rounded-[20px] border border-dark/[0.08] bg-white p-5 shadow-[0_12px_30px_-22px_rgba(5,4,74,0.2)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_18px_36px_-22px_rgba(7,83,246,0.24)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-6 ${isOddLast ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.75rem)]' : ''}`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    <ItemIcon name={item.icon} tone="light" size="sm" />
                    <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug text-[#1AB728]">
                      {titleLinks && item.cta ? (
                        <Link
                          href={toInternalHref(item.cta.href)}
                          className="rounded-sm underline decoration-[#1AB728]/30 underline-offset-4 transition-colors hover:text-[#0753F6] hover:decoration-[#0753F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        item.title
                      )}
                    </h3>
                  </div>
                  {item.text && (
                    <p className="mt-3 text-[15px] leading-[1.68] text-text-gray">
                      {item.text}
                    </p>
                  )}
                </div>
                {item.cta && !titleLinks && (
                  <div className="mt-5">
                    {settings.id === 'dm-services' ? (
                      <CtaLink
                        link={item.cta}
                        variant="primary"
                        tone={i % 2 === 0 ? 'light' : 'dark'}
                        className={i % 2 === 1 ? 'focus-visible:outline-primary' : undefined}
                      />
                    ) : (
                      <CtaLink
                        link={cardCta(item.cta)}
                        variant="secondary"
                        tone="light"
                        className={
                          gradientCardCta
                            ? '!border-white/15 bg-gradient-to-r from-[#05044a] to-[#0753f6] !text-white shadow-[0_10px_24px_-12px_rgb(7_83_246/0.6)] !transition-[filter,transform,box-shadow] !duration-300 hover:!border-white/15 hover:-translate-y-0.5 hover:!text-white hover:brightness-110 hover:shadow-[0_14px_28px_-12px_rgb(7_83_246/0.75)] motion-reduce:hover:translate-y-0'
                            : undefined
                        }
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  if (variant === 'dark') {
    const isStaticHtmlSeo =
      settings.id === 'static-html-seo-foundations' ||
      settings.id === 'seo-strategy' ||
      settings.id === 'facebook-ads-strategy' ||
      settings.id === 'instagram-strategy-first' ||
      settings.id === 'youtube-video-growth' ||
      settings.id === 'graphic-design-business-impact' ||
      settings.id === 'logo-design-why-custom' ||
      settings.id === 'logo-design-file-formats' ||
      settings.id === 'business-stationery-services' ||
      settings.id === 'brochure-industries' ||
      settings.id === 'ui-ux-approach' ||
      settings.id === 'ui-ux-strategy' ||
      settings.id === 'mobile-app-services' ||
      settings.id === 'android-app-industries' ||
      settings.id === 'hybrid-geographic-coverage' ||
      settings.id === 'hybrid-engineering-strategy' ||
      settings.id === 'ios-project-strategy' ||
      settings.id === 'business-app-benefits' ||
      settings.id === 'business-app-predev' ||
      settings.id === 'technology-capabilities' ||
      settings.id === 'backend-business-value' ||
      settings.id === 'backend-strategy' ||
      settings.id === 'frontend-business-value' ||
      settings.id === 'database-business-solutions' ||
      settings.id === 'database-benefits' ||
      settings.id === 'erp-local-global' ||
      settings.id === 'smm-why-matters' ||
      settings.id === 'dm-local-seo' ||
      settings.id === 'redesign-improvements' ||
      settings.id === 'landing-why-grehasoft' ||
      settings.id === 'landing-business-achievements' ||
      settings.id === 'shopify-why-grehasoft' ||
      settings.id === 'woocommerce-engineering' ||
      settings.id === 'linkedin-why-b2b' ||
      settings.id === 'pinterest-why-grehasoft' ||
      settings.id === 'pinterest-business-value' ||
      settings.id === 'twitter-strategy';
    const isWhyGrehasoftWebsiteDesign =
      settings.id === 'why-grehasoft-website-design' ||
      settings.id === 'why-grehasoft-website-development' ||
      settings.id === 'ecommerce-performance-scale';
    // LMS "Learning Across Different Environments", Booking System "Business Value" and Custom Business Software
    // "Kochi-Based Development": the same full-width, left-aligned header (heading row, intro directly below at full
    // width) instead of the heading/intro split; their cards are unchanged.
    const isFullWidthDarkHeader =
      isWhyGrehasoftWebsiteDesign ||
      settings.id === 'lms-learning-models' ||
      settings.id === 'booking-business-value' ||
      settings.id === 'cbs-market-reach';
    const hasVisual = Boolean(section.visual);
    return (
      <SectionShell
        id={settings.id}
        background="navy"
        labelledBy={headingId}
        guides={false}
        className={`!bg-[#040B29] bg-[radial-gradient(ellipse_at_75%_26%,#0D2468_0%,#050C35_50%,#030620_100%)] ${isStaticHtmlSeo ? '!py-10 md:!py-14' : 'py-14 md:py-20'
          }`}
      >
        {/* Scoped ambient glowing corner accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.45)_0%,rgba(7,83,246,0.22)_50%,transparent_75%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.32)_0%,rgba(7,83,246,0.2)_55%,transparent_75%)] blur-2xl"
        />

        {isFullWidthDarkHeader ? (
          <header className="w-full max-w-none text-left">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="dark" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-px w-20 bg-gradient-to-r from-[#02A8FA]/65 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem] xl:text-[2.5rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={DARK_HEADING_GRADIENT}>
                  {settings.id === 'ecommerce-performance-scale'
                    ? settings.heading.replace(/\s+([^\s]+)\s+([^\s]+)$/, ' $1\u00A0$2')
                    : settings.heading}
                </span>
              </h2>
            )}

            {settings.intro && (
              <p
                className={`mt-5 w-full max-w-none text-[15px] leading-[1.7] text-white/80 md:text-base${
                  settings.id === 'ecommerce-performance-scale' ? ' [text-wrap:pretty]' : ''
                }`}
              >
                {settings.intro}
              </p>
            )}
          </header>
        ) : isStaticHtmlSeo ? (
          <header className="w-full max-w-none text-left">
            {settings.eyebrow && (
              <div className="mb-2.5 flex items-center gap-3">
                <Eyebrow tone="dark" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-px w-20 bg-gradient-to-r from-[#02A8FA]/65 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none text-[1.7rem] sm:text-[2rem] md:text-[2.15rem] lg:text-[2.25rem] xl:text-[2.4rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={DARK_HEADING_GRADIENT}>
                  {settings.heading}
                </span>
              </h2>
            )}

            {settings.intro && (
              <p className="mt-3.5 w-full max-w-none text-[15px] leading-[1.68] text-white/80 md:text-base">
                {settings.intro}
              </p>
            )}
          </header>
        ) : (
          /* Top Area: Heading + Intro (or Heading/Intro + optional ACF visual) */
          <div className={`grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10 ${hasVisual ? 'items-center' : 'lg:items-end'}`}>
            <div className={hasVisual ? 'lg:col-span-6' : 'lg:col-span-6'}>
              {settings.eyebrow && (
                <div className="mb-3 flex items-center gap-3">
                  <Eyebrow tone="dark" className="!mb-0">
                    {settings.eyebrow}
                  </Eyebrow>
                  <span
                    aria-hidden="true"
                    className="hidden h-px w-20 bg-gradient-to-r from-[#02A8FA]/65 to-transparent sm:inline-block"
                  />
                </div>
              )}

              {settings.heading && (
                <h2
                  id={headingId}
                  className={`${SECTION_H2_CLASS} text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem] xl:text-[2.5rem]`}
                >
                  <span className="box-decoration-slice bg-clip-text text-transparent" style={DARK_HEADING_GRADIENT}>
                    {settings.heading}
                  </span>
                </h2>
              )}

              {hasVisual && settings.intro && (
                <p className="mt-5 text-[15px] leading-[1.7] text-white/80 md:text-base">
                  {settings.intro}
                </p>
              )}
            </div>

            {hasVisual ? (
              <div className="lg:col-span-6">
                <Visual visual={section.visual} sizes="(max-width: 1023px) 92vw, 520px" />
              </div>
            ) : (
              settings.intro && (
                <p className="text-[15px] leading-[1.7] text-white/80 md:text-base lg:col-span-6 lg:border-l lg:border-white/15 lg:pl-8">
                  {settings.intro}
                </p>
              )
            )}
          </div>
        )}

        {/* Glassmorphism Feature Cards */}
        <div className={isStaticHtmlSeo ? 'mt-6 md:mt-8' : 'mt-10 md:mt-12'}>
          <DarkGlassCards
            items={items}
            compact={isStaticHtmlSeo}
            inlineHeader={
              settings.id === 'why-grehasoft-website-development' ||
              settings.id === 'ecommerce-performance-scale'
            }
            compactInlineIcon={settings.id === 'ecommerce-performance-scale'}
          />
        </div>
        {(settings.id === 'dm-local-seo' ||
          settings.id === 'landing-business-achievements' ||
          settings.id === 'linkedin-why-b2b') && section.note && (
          <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-white/85 md:text-base">
            {section.note}
          </p>
        )}

        {(settings.id === 'business-app-benefits' ||
          settings.id === 'backend-business-value' ||
          settings.id === 'backend-strategy') &&
          section.note && (
            <p className="mt-6 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3.5 text-sm leading-relaxed text-white/80">
              {section.note}
            </p>
          )}

        {(settings.id === 'why-choose-grehasoft-seo' ||
          settings.id === 'sem-measurement' ||
          settings.id === 'smm-strategy' ||
          settings.id === 'dm-results-timelines' ||
          settings.id === 'landing-conversion-ux' ||
          settings.id === 'landing-strategy' ||
          settings.id === 'linkedin-campaign-types') &&
          section.note && (
            <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
              {section.note}
            </p>
          )}
        {ctas}
      </SectionShell>
    );
  }

  if (variant === 'icon' && items.length === 4 && settings.id !== 'landing-conversion-ux' && settings.id !== 'shopify-technologies' && settings.id !== 'linkedin-markets' && settings.id !== 'leadgen-why-grehasoft') {
    return (
      <SectionShell id={settings.id} background={tone === 'dark' ? 'navy' : settings.id === 'search-visibility' ? 'tint' : 'white'} labelledBy={headingId} className="!py-10 md:!py-14">
        <header className="mb-6 text-left md:mb-7">
          <Eyebrow tone={tone}>
            {settings.eyebrow}
          </Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className={
              // These headings are too long for one line at xl (the UI/UX one is ~1450px, Backend Engineering ~1500px, against a 1216px content
              // width), so nowrap would push them past the container; they wrap naturally (text-balance) instead.
              settings.id === 'search-visibility' ||
              settings.id === 'ai-why-grehasoft' ||
              settings.id === 'ui-ux-design-experience' ||
              settings.id === 'backend-focus' ||
              settings.id === 'android-app-experience' ||
              settings.id === 'utility-app-local-global' ||
              settings.id === 'api-environments' ||
              settings.id === 'technology-business-engineering'
                ? undefined
                : 'xl:whitespace-nowrap'
            }
          >
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p
              className={`mt-3 text-[15px] leading-relaxed md:text-base ${tone === 'dark' ? 'text-white/75' : 'text-[#444444]'
                }`}
            >
              {settings.intro}
            </p>
          )}
        </header>
        <AnimatedFeatureGrid items={items} tone={tone} columns={2} className="mt-0" />
        {(settings.cta || settings.ctaSecondary) && (
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <CtaLink link={settings.cta} tone={tone} />
            <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
          </div>
        )}
      </SectionShell>
    );
  }

  if (
    settings.id === 'wordpress-project-experience' ||
    settings.id === 'static-html-technologies' ||
    settings.id === 'why-choose-grehasoft-seo' ||
    settings.id === 'seo-core-services' ||
    settings.id === 'facebook-ads-core-services' ||
    settings.id === 'facebook-ads-goals' ||
    settings.id === 'instagram-solutions' ||
    settings.id === 'instagram-markets' ||
    settings.id === 'youtube-audience-strategy' ||
    settings.id === 'youtube-local-markets' ||
    settings.id === 'youtube-seo-vs-ads' ||
    settings.id === 'youtube-who-we-help' ||
    settings.id === 'youtube-why-growth' ||
    settings.id === 'logo-design-principles' ||
    settings.id === 'logo-design-services' ||
    settings.id === 'logo-design-pricing' ||
    settings.id === 'logo-design-locations' ||
    settings.id === 'design-principles' ||
    settings.id === 'service-deliverables' ||
    settings.id === 'brochure-types' ||
    settings.id === 'ui-ux-local-global' ||
    settings.id === 'ui-ux-solutions' ||
    settings.id === 'ui-ux-why-ux-matters' ||
    settings.id === 'ui-ux-kochi-expertise' ||
    settings.id === 'mobile-app-strategic-value' ||
    settings.id === 'mobile-app-why-grehasoft' ||
    settings.id === 'mobile-app-planning' ||
    settings.id === 'mobile-app-industries' ||
    settings.id === 'android-app-services' ||
    settings.id === 'android-app-capabilities' ||
    settings.id === 'android-app-business-value' ||
    settings.id === 'hybrid-cross-platform-approach' ||
    settings.id === 'hybrid-app-services' ||
    settings.id === 'hybrid-choosing-approach' ||
    settings.id === 'hybrid-app-industries' ||
    settings.id === 'ios-app-highlights' ||
    settings.id === 'ios-app-expertise' ||
    settings.id === 'ios-app-services' ||
    settings.id === 'ios-app-industries' ||
    settings.id === 'pwa-approach' ||
    settings.id === 'pwa-services' ||
    settings.id === 'pwa-business-advantage' ||
    settings.id === 'pwa-project-fit' ||
    settings.id === 'pwa-industries' ||
    settings.id === 'utility-app-approach' ||
    settings.id === 'utility-app-services' ||
    settings.id === 'utility-app-benefits' ||
    settings.id === 'utility-app-local-solutions' ||
    settings.id === 'utility-app-planning' ||
    settings.id === 'business-app-highlights' ||
    settings.id === 'business-app-planning-ops' ||
    settings.id === 'business-app-services' ||
    settings.id === 'business-app-local' ||
    settings.id === 'backend-expertise' ||
    settings.id === 'frontend-engineering' ||
    settings.id === 'frontend-capabilities' ||
    settings.id === 'database-engineering' ||
    settings.id === 'database-services' ||
    settings.id === 'cloud-engineering' ||
    settings.id === 'cloud-planning' ||
    settings.id === 'cloud-services' ||
    settings.id === 'workflow-approach' ||
    settings.id === 'workflow-services' ||
    settings.id === 'workflow-efficiency' ||
    settings.id === 'webapp-approach' ||
    settings.id === 'webapp-expertise' ||
    settings.id === 'webapp-business-impact' ||
    settings.id === 'webapp-use-cases' ||
    settings.id === 'webapp-planning' ||
    settings.id === 'erp-approach' ||
    settings.id === 'erp-services' ||
    settings.id === 'erp-when-to-consider' ||
    settings.id === 'erp-modules' ||
    settings.id === 'erp-scope-strategy' ||
    settings.id === 'crm-capabilities' ||
    settings.id === 'crm-services' ||
    settings.id === 'crm-planning' ||
    settings.id === 'lms-approach' ||
    settings.id === 'lms-services' ||
    settings.id === 'lms-benefits' ||
    settings.id === 'lms-planning' ||
    settings.id === 'booking-features' ||
    settings.id === 'booking-experience' ||
    settings.id === 'booking-services' ||
    settings.id === 'booking-architecture' ||
    settings.id === 'inventory-challenges' ||
    settings.id === 'inventory-features' ||
    settings.id === 'inventory-why-grehasoft' ||
    settings.id === 'api-capabilities' ||
    settings.id === 'api-environments' ||
    settings.id === 'api-services' ||
    settings.id === 'api-service-coverage' ||
    settings.id === 'cbs-approach' ||
    settings.id === 'cbs-services' ||
    settings.id === 'cbs-when-to-choose' ||
    settings.id === 'cbs-use-cases' ||
    settings.id === 'cbs-planning' ||
    settings.id === 'sem-why-grehasoft' ||
    settings.id === 'sem-services' ||
    settings.id === 'sem-ppc-performance' ||
    settings.id === 'sem-google-ads-strategy' ||
    settings.id === 'sem-experience-proof' ||
    settings.id === 'sem-measurement' ||
    settings.id === 'smm-approach' ||
    settings.id === 'smm-services' ||
    settings.id === 'smm-local-reach' ||
    settings.id === 'smm-strategy' ||
    settings.id === 'dm-why-grehasoft' ||
    settings.id === 'leadgen-why-grehasoft' ||
    settings.id === 'dm-results-timelines' ||
    settings.id === 'redesign-why-grehasoft' ||
    settings.id === 'redesign-services' ||
    settings.id === 'redesign-signs' ||
    settings.id === 'redesign-seo-protection' ||
    settings.id === 'redesign-platforms' ||
    settings.id === 'landing-conversion-ux' ||
    settings.id === 'landing-services' ||
    settings.id === 'landing-strategy' ||
    settings.id === 'landing-technical' ||
    settings.id === 'shopify-services' ||
    settings.id === 'shopify-technologies' ||
    settings.id === 'woocommerce-custom-store' ||
    settings.id === 'woocommerce-projects' ||
    settings.id === 'woocommerce-services' ||
    settings.id === 'linkedin-why-grehasoft' ||
    settings.id === 'linkedin-campaign-strategy' ||
    settings.id === 'linkedin-services' ||
    settings.id === 'linkedin-campaign-types' ||
    settings.id === 'linkedin-markets' ||
    settings.id === 'pinterest-services' ||
    settings.id === 'pinterest-strategy' ||
    settings.id === 'twitter-audience-strategy' ||
    settings.id === 'twitter-services' ||
    settings.id === 'twitter-business-value'
  ) {
    const isStaticHtmlTech =
      settings.id === 'static-html-technologies' ||
      settings.id === 'why-choose-grehasoft-seo' ||
      settings.id === 'seo-core-services' ||
      settings.id === 'facebook-ads-core-services' ||
      settings.id === 'facebook-ads-goals' ||
      settings.id === 'instagram-solutions' ||
      settings.id === 'instagram-markets' ||
      settings.id === 'youtube-audience-strategy' ||
      settings.id === 'youtube-local-markets' ||
      settings.id === 'youtube-seo-vs-ads' ||
      settings.id === 'youtube-who-we-help' ||
      settings.id === 'youtube-why-growth' ||
      settings.id === 'logo-design-principles' ||
      settings.id === 'logo-design-services' ||
      settings.id === 'logo-design-pricing' ||
      settings.id === 'logo-design-locations' ||
      settings.id === 'design-principles' ||
      settings.id === 'service-deliverables' ||
      settings.id === 'brochure-types' ||
      settings.id === 'ui-ux-local-global' ||
      settings.id === 'ui-ux-solutions' ||
      settings.id === 'ui-ux-why-ux-matters' ||
      settings.id === 'ui-ux-kochi-expertise' ||
      settings.id === 'mobile-app-strategic-value' ||
      settings.id === 'mobile-app-why-grehasoft' ||
      settings.id === 'mobile-app-planning' ||
      settings.id === 'mobile-app-industries' ||
      settings.id === 'android-app-services' ||
      settings.id === 'android-app-capabilities' ||
      settings.id === 'android-app-business-value' ||
      settings.id === 'hybrid-cross-platform-approach' ||
      settings.id === 'hybrid-app-services' ||
      settings.id === 'hybrid-choosing-approach' ||
      settings.id === 'hybrid-app-industries' ||
      settings.id === 'ios-app-highlights' ||
      settings.id === 'ios-app-expertise' ||
      settings.id === 'ios-app-services' ||
      settings.id === 'ios-app-industries' ||
      settings.id === 'pwa-approach' ||
      settings.id === 'pwa-services' ||
      settings.id === 'pwa-business-advantage' ||
      settings.id === 'pwa-project-fit' ||
      settings.id === 'pwa-industries' ||
      settings.id === 'utility-app-approach' ||
      settings.id === 'utility-app-services' ||
      settings.id === 'utility-app-benefits' ||
      settings.id === 'utility-app-local-solutions' ||
      settings.id === 'utility-app-planning' ||
      settings.id === 'business-app-highlights' ||
      settings.id === 'business-app-planning-ops' ||
      settings.id === 'business-app-services' ||
      settings.id === 'business-app-local' ||
      settings.id === 'backend-expertise' ||
      settings.id === 'frontend-engineering' ||
      settings.id === 'frontend-capabilities' ||
      settings.id === 'database-engineering' ||
      settings.id === 'database-services' ||
      settings.id === 'cloud-engineering' ||
      settings.id === 'cloud-planning' ||
      settings.id === 'cloud-services' ||
      settings.id === 'workflow-approach' ||
      settings.id === 'workflow-services' ||
      settings.id === 'workflow-efficiency' ||
      settings.id === 'webapp-approach' ||
      settings.id === 'webapp-expertise' ||
      settings.id === 'webapp-business-impact' ||
      settings.id === 'webapp-use-cases' ||
      settings.id === 'webapp-planning' ||
      settings.id === 'erp-approach' ||
      settings.id === 'erp-services' ||
      settings.id === 'erp-when-to-consider' ||
      settings.id === 'erp-modules' ||
      settings.id === 'erp-scope-strategy' ||
      settings.id === 'crm-capabilities' ||
      settings.id === 'crm-services' ||
      settings.id === 'crm-planning' ||
      settings.id === 'lms-approach' ||
      settings.id === 'lms-services' ||
      settings.id === 'lms-benefits' ||
      settings.id === 'lms-planning' ||
      settings.id === 'booking-features' ||
      settings.id === 'booking-experience' ||
      settings.id === 'booking-services' ||
      settings.id === 'booking-architecture' ||
      settings.id === 'inventory-challenges' ||
      settings.id === 'inventory-features' ||
      settings.id === 'inventory-why-grehasoft' ||
      settings.id === 'api-capabilities' ||
      settings.id === 'api-environments' ||
      settings.id === 'api-services' ||
      settings.id === 'api-service-coverage' ||
      settings.id === 'cbs-approach' ||
      settings.id === 'cbs-services' ||
      settings.id === 'cbs-when-to-choose' ||
      settings.id === 'cbs-use-cases' ||
      settings.id === 'cbs-planning' ||
      settings.id === 'sem-why-grehasoft' ||
      settings.id === 'sem-services' ||
      settings.id === 'sem-ppc-performance' ||
      settings.id === 'sem-google-ads-strategy' ||
      settings.id === 'sem-experience-proof' ||
      settings.id === 'sem-measurement' ||
      settings.id === 'smm-approach' ||
      settings.id === 'smm-services' ||
      settings.id === 'smm-local-reach' ||
      settings.id === 'smm-strategy' ||
      settings.id === 'dm-why-grehasoft' ||
      settings.id === 'leadgen-why-grehasoft' ||
      settings.id === 'dm-results-timelines' ||
      settings.id === 'redesign-why-grehasoft' ||
      settings.id === 'redesign-services' ||
      settings.id === 'redesign-signs' ||
      settings.id === 'redesign-seo-protection' ||
      settings.id === 'redesign-platforms' ||
      settings.id === 'landing-conversion-ux' ||
      settings.id === 'landing-services' ||
      settings.id === 'landing-strategy' ||
      settings.id === 'landing-technical' ||
      settings.id === 'shopify-services' ||
      settings.id === 'shopify-technologies' ||
      settings.id === 'woocommerce-custom-store' ||
      settings.id === 'woocommerce-projects' ||
      settings.id === 'woocommerce-services' ||
      settings.id === 'linkedin-why-grehasoft' ||
      settings.id === 'linkedin-campaign-strategy' ||
      settings.id === 'linkedin-services' ||
      settings.id === 'linkedin-campaign-types' ||
      settings.id === 'linkedin-markets' ||
      settings.id === 'pinterest-services' ||
      settings.id === 'pinterest-strategy' ||
      settings.id === 'twitter-audience-strategy' ||
      settings.id === 'twitter-services' ||
      settings.id === 'twitter-business-value';
    return (
      <SectionShell
        id={settings.id}
        background={tone === 'dark' ? 'navy' : 'white'}
        labelledBy={headingId}
        className={isStaticHtmlTech ? '!py-10 md:!py-14' : undefined}
      >
        <header className={`${isStaticHtmlTech ? 'mb-6 md:mb-7' : 'mb-7 md:mb-8'} w-full max-w-none text-left`}>
          <Eyebrow tone={tone}>{sectionEyebrow(settings)}</Eyebrow>
          {settings.id === 'dm-why-grehasoft' && (settings.cta || settings.ctaSecondary) ? (
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
              {settings.heading && (
                <h2
                  id={headingId}
                  className={`${SECTION_H2_CLASS} min-w-0 flex-1 !text-[1.55rem] !leading-[1.18] sm:!text-[1.8rem] md:!text-[1.95rem] lg:!text-[1.95rem] xl:!text-[2.1rem]`}
                >
                  <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                    {settings.heading}
                  </span>
                </h2>
              )}
              <div className="flex shrink-0 flex-wrap gap-3">
                <CtaLink link={settings.cta} tone={tone} />
                <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
              </div>
            </div>
          ) : (
            settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none ${isStaticHtmlTech
                  ? '!text-[1.6rem] !leading-[1.16] sm:!text-[1.9rem] md:!text-[2.05rem] lg:!text-[2.15rem] xl:!text-[2.35rem]'
                  : '!text-[1.55rem] !leading-[1.18] sm:!text-[1.8rem] md:!text-[1.95rem] lg:!text-[1.95rem] xl:!text-[2.1rem]'
                  }`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )
          )}
          {settings.intro &&
            (settings.id === 'why-choose-grehasoft-seo' && settings.intro.includes('\n• ') ? (() => {
              const lines = settings.intro.split('\n').map((l) => l.trim()).filter(Boolean);
              const introParas = lines.filter((l) => !l.startsWith('• '));
              const bullets = lines.filter((l) => l.startsWith('• ')).map((l) => l.slice(2).trim());
              return (
                <div className={`mt-3 w-full max-w-none space-y-2.5 text-[15px] leading-[1.68] md:text-base ${tone === 'dark' ? 'text-white/75' : 'text-text-gray'}`}>
                  {introParas.map((p, idx) => (
                    <p key={idx} className={idx > 0 ? 'font-semibold text-[#05044A]' : undefined}>
                      {p}
                    </p>
                  ))}
                  {bullets.length > 0 && (
                    <ul className="list-disc space-y-1.5 pl-5">
                      {bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })() : (
              <p className={`mt-3 w-full max-w-none text-[15px] leading-[1.68] md:text-base ${tone === 'dark' ? 'text-white/75' : 'text-text-gray'}`}>
                {settings.intro}
              </p>
            ))}
        </header>
        <AnimatedFeatureGrid
          items={items}
          tone={tone}
          columns={
            settings.id === 'brochure-types' ||
              settings.id === 'ui-ux-solutions' ||
              settings.id === 'mobile-app-industries' ||
              settings.id === 'android-app-services' ||
              settings.id === 'android-app-capabilities' ||
              settings.id === 'hybrid-cross-platform-approach' ||
              settings.id === 'hybrid-app-services' ||
              settings.id === 'ios-app-expertise' ||
              settings.id === 'ios-app-industries' ||
              settings.id === 'pwa-approach' ||
              settings.id === 'pwa-services' ||
              settings.id === 'pwa-industries' ||
              settings.id === 'utility-app-approach' ||
              settings.id === 'utility-app-services' ||
              settings.id === 'backend-expertise' ||
              settings.id === 'database-services' ||
              settings.id === 'cloud-services' ||
              settings.id === 'workflow-services' ||
              settings.id === 'webapp-approach' ||
              settings.id === 'webapp-expertise' ||
              settings.id === 'erp-services' ||
              settings.id === 'erp-modules' ||
              settings.id === 'crm-capabilities' ||
              settings.id === 'crm-services' ||
              settings.id === 'lms-approach' ||
              settings.id === 'lms-services' ||
              settings.id === 'booking-features' ||
              settings.id === 'booking-experience' ||
              settings.id === 'booking-services' ||
              settings.id === 'booking-architecture' ||
              settings.id === 'inventory-challenges' ||
              settings.id === 'inventory-features' ||
              settings.id === 'inventory-why-grehasoft' ||
              settings.id === 'api-capabilities' ||
              settings.id === 'api-environments' ||
              settings.id === 'cbs-approach' ||
              settings.id === 'cbs-services' ||
              settings.id === 'sem-services' ||
              settings.id === 'sem-google-ads-strategy' ||
              settings.id === 'sem-measurement' ||
              settings.id === 'smm-approach' ||
              settings.id === 'smm-services' ||
              settings.id === 'smm-strategy' ||
              settings.id === 'dm-why-grehasoft' ||
              settings.id === 'leadgen-why-grehasoft' ||
              settings.id === 'redesign-services' ||
              settings.id === 'redesign-signs' ||
              settings.id === 'landing-conversion-ux' ||
              settings.id === 'landing-services' ||
              settings.id === 'landing-technical' ||
              settings.id === 'shopify-services' ||
              settings.id === 'shopify-technologies' ||
              settings.id === 'linkedin-markets' ||
              settings.id === 'pinterest-services' ||
              settings.id === 'pinterest-strategy' ||
              settings.id === 'twitter-services'
              ? 2
              : 'auto'
          }
          centerOddLast={
            settings.id === 'facebook-ads-core-services' ||
            settings.id === 'booking-architecture' ||
            settings.id === 'dm-why-grehasoft' ||
            settings.id === 'landing-technical'
          }
          className="mt-0"
        />
        {settings.id === 'cloud-engineering' && section.note && (() => {
          const [noteTitle, ...rest] = section.note.split('\n');
          const noteBody = rest.join(' ').trim();
          return (
            <div className="mt-6 rounded-2xl border border-dark/[0.08] bg-white px-5 py-4 shadow-[0_6px_22px_-16px_rgba(5,4,74,0.16)]">
              {noteBody ? (
                <>
                  <h3 className="text-base font-bold leading-snug text-[#1AB728]">{noteTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-gray">{noteBody}</p>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-text-gray">{section.note}</p>
              )}
            </div>
          );
        })()}
        {(settings.id === 'why-choose-grehasoft-seo' ||
          settings.id === 'sem-measurement' ||
          settings.id === 'smm-strategy' ||
          settings.id === 'dm-results-timelines' ||
          settings.id === 'landing-conversion-ux' ||
          settings.id === 'landing-strategy' ||
          settings.id === 'linkedin-campaign-types') &&
          section.note && (
            <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
              {section.note}
            </p>
          )}
        {settings.id !== 'dm-why-grehasoft' && ctas}
      </SectionShell>
    );
  }

  // Google Business Profile: "Support for Eligible Local Businesses" — full-width stacked header + paragraph
  // above a 3-col desktop / 2-col tablet / 1-col mobile grid with horizontal icon + #1AB728 headings.
  if (settings.id === 'gbp-eligible') {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="mb-7 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className="mt-3.5 w-full max-w-none text-left text-[15.5px] leading-[1.7] text-text-gray md:text-base">
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {items.map((item) => (
            <li
              key={item.title}
              className="flex h-full flex-col rounded-[18px] border border-dark/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(5,4,74,0.2)] transition-colors hover:border-primary/25"
            >
              <div className="flex items-center gap-3">
                <ItemIcon name={item.icon} tone={tone} size="sm" />
                <h3 className="min-w-0 flex-1 text-[16.5px] font-bold leading-snug text-[#1AB728] lg:text-[17px]">
                  {item.title}
                </h3>
              </div>
              {item.text && (
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-text-gray md:text-[15px]">
                  {item.text}
                </p>
              )}
            </li>
          ))}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // Google Business Profile: "Why Choose Grehasoft" — full-width stacked header + paragraph above
  // 5 alternating light-green (#EAF8EE) / light-blue (#EAF2FF) cards with horizontal icon + heading rows.
  if (settings.id === 'gbp-why-grehasoft') {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="mb-7 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className="mt-3.5 w-full max-w-none text-left text-[15.5px] leading-[1.7] text-text-gray md:text-base">
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {items.map((item, idx) => {
            const isGreen = idx % 2 === 0;
            return (
              <li
                key={item.title}
                className={`flex h-full flex-col rounded-[18px] border p-5 transition-colors ${
                  isGreen
                    ? 'border-[#C9E8D1]/70 bg-[#EAF8EE]'
                    : 'border-[#C9DCFF]/70 bg-[#EAF2FF]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ItemIcon name={item.icon} tone={tone} size="sm" />
                  <h3 className="min-w-0 flex-1 text-[16.5px] font-bold leading-snug text-dark lg:text-[17px]">
                    {item.title}
                  </h3>
                </div>
                {item.text && (
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-text-gray md:text-[15px]">
                    {item.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // AI Marketing: "Smarter Digital Discovery" — full-width stacked header + paragraphs above a compact
  // 2-column card grid where each card pairs its icon and brand-green heading horizontally.
  if (settings.id === 'ai-discovery') {
    const introParts = (settings.intro ?? '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const hasCoverLabel =
      introParts.length > 1 && /:\s*$/.test(introParts[introParts.length - 1]);
    const coverLabel = hasCoverLabel ? introParts[introParts.length - 1] : null;
    const mergedIntro = (hasCoverLabel ? introParts.slice(0, -1) : introParts).join(' ');

    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {mergedIntro && (
            <p className="mt-3.5 w-full max-w-none text-left text-[15.5px] leading-[1.7] text-text-gray md:text-base">
              {mergedIntro}
            </p>
          )}
          {coverLabel && (
            <p className="mt-5 w-full max-w-none text-left text-[15.5px] font-semibold text-dark md:text-base">
              {coverLabel}
            </p>
          )}
        </header>
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
          {items.map((item, idx) => {
            const isCenteredLastOdd = items.length % 2 === 1 && idx === items.length - 1;
            return (
              <li
                key={item.title}
                className={`flex h-full flex-col rounded-[18px] border border-dark/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(5,4,74,0.22)] transition-colors hover:border-primary/25 ${
                  isCenteredLastOdd
                    ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.5rem)] lg:max-w-[calc(50%-0.625rem)]'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <ItemIcon name={item.icon} tone={tone} size="sm" />
                  <h3 className="min-w-0 text-[16px] font-bold leading-snug text-[#1AB728] lg:text-[17px]">
                    {item.title}
                  </h3>
                </div>
                {item.text && (
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-text-gray md:text-[15px]">
                    {item.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {ctas}
      </SectionShell>
    );
  }

  // AI Marketing: "Content with Purpose" — full-width stacked header + paragraph above alternating
  // light-blue (#EAF2FF) and light-green (#EAF8EE) cards via the shared AnimatedFeatureGrid.
  if (settings.id === 'ai-content-creation') {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        className="!py-10 md:!py-14"
      >
        <header className="mb-7 w-full max-w-none text-left md:mb-8">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className="mt-3.5 w-full max-w-none text-left text-[15.5px] leading-[1.7] text-text-gray md:text-base">
              {settings.intro}
            </p>
          )}
        </header>
        <AnimatedFeatureGrid items={items} tone={tone} columns="auto" className="mt-0" />
        {section.note && (
          <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
            {section.note}
          </p>
        )}
        {ctas}
      </SectionShell>
    );
  }

  // AI Marketing: Connected Marketing cards render inline internal <a href="..."> links as clickable Next.js Links
  // and preserve the closing note callout without affecting other CardGrid sections.
  if (settings.id === 'ai-connected') {
    const renderInlineLinks = (paragraph: string) => {
      const parts: Array<string | { href: string; label: string }> = [];
      const linkRegex = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      let lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = linkRegex.exec(paragraph)) !== null) {
        if (match.index > lastIndex) parts.push(paragraph.slice(lastIndex, match.index));
        parts.push({ href: match[1], label: match[2] });
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < paragraph.length) parts.push(paragraph.slice(lastIndex));
      return parts.map((part, idx) =>
        typeof part === 'string' ? (
          <span key={idx}>{part}</span>
        ) : (
          <Link
            key={idx}
            href={toInternalHref(part.href)}
            className="font-semibold text-[#4ADE80] underline decoration-[#4ADE80]/50 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            {part.label}
          </Link>
        ),
      );
    };

    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <header className="mb-8 w-full max-w-none text-left md:mb-10">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className="mt-4 w-full max-w-none text-base leading-relaxed text-text-gray md:text-lg">
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const paragraphs = item.text
              .split(/\n\s*\n/)
              .map((p) => p.trim())
              .filter(Boolean);
            return (
              <li
                key={item.title}
                className="flex h-full flex-col rounded-[18px] border border-white/10 bg-[linear-gradient(150deg,#05044A_0%,#05044A_72%,#08115A_88%,#0F4A4A_96%,#1AB728_118%)] p-6 shadow-[0_16px_34px_-22px_rgba(5,4,74,0.55)]"
              >
                <div className="flex items-center gap-3">
                  <ItemIcon name={item.icon} tone="dark" size="sm" />
                  <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug text-white">{item.title}</h3>
                </div>
                <div className="mt-3 flex flex-1 flex-col gap-3 text-[15px] leading-relaxed text-white/80">
                  {paragraphs.map((p, idx) => (
                    <p key={idx} className={idx === paragraphs.length - 1 && paragraphs.length > 1 ? 'mt-auto pt-2 text-white/90' : ''}>
                      {renderInlineLinks(p)}
                    </p>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        {section.note && (
          <p className="mt-8 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
            {section.note}
          </p>
        )}
        {ctas}
      </SectionShell>
    );
  }

  const isEcommerceSolutions = settings.id === 'ecommerce-solutions';
  const isFullWidthHeader =
    settings.id === 'wordpress-development-services' ||
    isEcommerceSolutions ||
    settings.id === 'gbp-services';

  return (
    <SectionShell
      id={settings.id}
      background={tone === 'dark' ? 'navy' : settings.id === 'gbp-services' ? settings.background : 'white'}
      labelledBy={headingId}
    >
      {isFullWidthHeader ? (
        <header className="mb-8 w-full max-w-none text-left md:mb-10">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none text-left`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
          {settings.intro && (
            <p className={`mt-3 w-full max-w-none text-left text-base leading-relaxed md:text-lg ${tone === 'dark' ? 'text-white/70' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
      ) : (
        <SplitHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} className="mb-8 md:mb-10" />
      )}
      {variant === 'bento' ? (
        <Bento items={items} />
      ) : (
        <Cards items={items} variant={variant} tone={tone} inlineGreenHeading={isEcommerceSolutions} />
      )}
      {ctas}
    </SectionShell>
  );
}
