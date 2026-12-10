import type { IntroSplitSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { RichTextBlock, Visual } from '../parts';
import { sectionEyebrow } from '../eyebrowFallbacks';
import { sectionBody } from '../introOverrides';

/**
 * Introduction.
 * - Without a visual: editorial spread (sticky heading in left 5 cols, lead + body copy in right 7 cols; zero empty image column).
 * - With a visual: Framed Editorial Image + Lead Paragraph Hierarchy (~60% content / ~40% framed visual card),
 *   supporting both `visual-right` (default) and `visual-left`.
 */
/** Intros whose image is shown without a card and fills the text column's height from xl (see `fillImage`). */
const FILL_IMAGE_IDS = new Set([
  'wordpress-expertise',
  'graphic-design-solutions',
  'logo-design-intro',
  'webapp-intro',
  'static-html-website-solutions',
  'hybrid-app-intro',
  'database-intro',
  'ui-ux-intro',
  'ios-app-intro',
  'youtube-marketing-services',
  'brochure-design-intro',
  'pwa-intro',
  'mobile-app-intro',
  'instagram-marketing-services',
  'android-app-intro',
  'seo-services-business-growth',
  'api-intro',
]);
/**
 * Intros whose artwork has content up to its side edges, so the xl cover crop would cut it: the image sits in a compact
 * card (very light background, 1px border, 20px corners, ~10px padding, no shadow). From lg the card spans the right
 * column at exactly the text column's height (top and bottom aligned, following the text) and the whole image is
 * centred in it with object-contain, capped at 100% of the card's width and height: never cropped, stretched or
 * enlarged. Below lg the card hugs the image at its natural size, stacked under the text.
 */
const CONTAIN_IMAGE_IDS = new Set(['pwa-intro', 'api-intro', 'youtube-marketing-services']);

export default function IntroSplit({ section, headingId }: { section: IntroSplitSection; headingId: string }) {
  const { settings, visual, variant } = section;
  // Section-specific paragraph omissions (presentation only; WordPress content unchanged). See introOverrides.ts.
  const body = sectionBody(settings, section.body);
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';

  if (!visual) {
    const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <Eyebrow tone={tone}>{sectionEyebrow(settings)}</Eyebrow>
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

  const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;
  const isImage = visual.kind === 'image';
  // Default raster image (every intro without its own branch below): from lg up the framed card still spans the full
  // height of the text column, so the text layout and the card's top/bottom alignment are unchanged. The image is no
  // longer forced to fill that text-dependent frame with object-cover (which cropped portrait artwork top/bottom or
  // left/right). Its wrapper fills the frame and centres it; the image keeps its own aspect ratio (width/height auto)
  // and is only scaled down to fit (max-width/max-height 100%). Its intrinsic size (520px, from `sizes`) is never
  // smaller than the column, so it is drawn at full column width when the frame is tall enough and zoomed out
  // proportionally when it is not; never enlarged, never cropped. Below lg nothing changes.
  // Twitter intro: its illustration is portrait (4:5). From lg up the default card fills the row and crops the image
  // with object-cover into a landscape frame once the text column gets short (1366px+). Here the image always keeps its
  // own aspect ratio, uncropped:
  // - 1024-1099px: a card capped at 380px, aligned to the outer edge, with the text vertically centred (equal columns
  //   would make the ratio-derived card slightly wider than its column there);
  // - 1100px+: equal columns; the card is positioned over its column's full height, so its top and bottom match the
  //   text column exactly, and its width follows from the image's 4:5 ratio (aligned to the outer edge). The
  //   min-[1100px] utilities that override an lg: one are marked important: Tailwind emits arbitrary min-[…] rules
  //   before the lg: ones, so without `!` the lg: value would win.
  // Below lg nothing changes.
  const portraitCard = isImage && settings.id === 'twitter-intro';
  // branding-intro: the artwork is landscape (4:3) and sits at its natural height in the right column, centred
  // vertically against the text column (default column split). The section's stats cards are not rendered
  // here (hideStats); the stats data and the shared stats row stay intact for other sections such as bp-intro.
  // The artwork is drawn at 115% of the card width inside a band 1.15x its natural height (aspect 519/447, from
  // the 519x389 source), shifted left 10.66% so the artwork stays centred. Measured on the image, the artwork
  // spans 9.6%-95.9% of its width; this crop shows 9.3%-96.2%, so only the blank side margins are trimmed and
  // nothing is cut top or bottom. 1.20x was tested and cuts the left icon tile.
  const landscapeCard = isImage && settings.id === 'branding-intro';
  // Cardless intros: no card around the image at any width (no border, background, padding, ring, shadow or glows);
  // the image keeps its own rounded corners. From xl the image box spans the right column's full width and the text
  // column's full height (top and bottom aligned, following the text if it changes) and the image covers it from the
  // centre: never stretched, at least ~74% of the 16:9 artwork's width shown (only its blank side margins go). At
  // 1024-1279px the narrower column would leave only ~45-60% of the width (cutting side labels), so there the image is
  // shown whole at the column width, centred against the text. Below lg it stacks under the text as before.
  const fillImage = isImage && FILL_IMAGE_IDS.has(settings.id ?? '');
  const containImage = fillImage && CONTAIN_IMAGE_IDS.has(settings.id ?? '');
  const hideStats = settings.id === 'branding-intro';
  const statsRow =
    (settings.id === 'branding-intro' || settings.id === 'bp-intro') && section.stats && section.stats.length > 0 && (
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {section.stats.map((stat) => (
          <li
            key={`${stat.value ?? ''}-${stat.label}`}
            className={`rounded-2xl border px-4 py-3.5 ${
              dark ? 'border-white/15 bg-white/[0.05]' : 'border-[#0753F6]/12 bg-[#F6FAFF]'
            }`}
          >
            {stat.value && (
              <p className={`text-lg font-bold leading-snug ${dark ? 'text-white' : 'text-[#0753F6]'}`}>{stat.value}</p>
            )}
            <p className={`${stat.value ? 'mt-0.5 text-sm' : 'text-lg font-bold'} leading-snug ${dark ? 'text-white/75' : stat.value ? 'text-[#444444]' : 'text-[#0753F6]'}`}>
              {stat.label}
            </p>
          </li>
        ))}
      </ul>
    );

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      className="relative overflow-hidden !py-10 md:!py-14"
    >
      {/* Level 1: Global full-width section header spanning across both columns */}
      <header className="mb-6 w-full max-w-none md:mb-8">
        <Eyebrow tone={tone}>{sectionEyebrow(settings)}</Eyebrow>
        {settings.heading && (
          <h2
            id={headingId}
            className={`${SECTION_H2_CLASS} w-full max-w-none !text-[1.625rem] !leading-[1.18] sm:!text-[1.9rem] md:!text-[2.125rem] lg:!text-[2.25rem] xl:!text-[2.45rem]`}
          >
            <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
              {settings.heading}
            </span>
          </h2>
        )}
      </header>

      {/* Level 2: Two-column content + dynamic-height visual row */}
      <div className={`grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:gap-12 ${portraitCard ? 'lg:items-center min-[1100px]:!grid-cols-2 min-[1100px]:!items-stretch' : landscapeCard ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] lg:items-center' : 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] lg:items-stretch'}`}>
        {/* Content Column (~58–60%): determines the desktop row height */}
        <div className={variant === 'visual-left' ? 'lg:order-2' : ''}>
          {settings.intro && (
            <p className={`mb-4 text-lg font-medium leading-[1.6] ${dark ? 'text-white/90' : 'text-[#05044A]'}`}>
              {settings.intro}
            </p>
          )}
          {paragraphs ? (
            <div>
              <p
                className={`text-[16.5px] font-medium leading-[1.62] tracking-[-0.01em] md:text-[18px] ${
                  dark ? 'text-white' : 'text-[#05044A]'
                }`}
              >
                {paragraphs[0]}
              </p>
              {paragraphs.length > 1 && (
                <div
                  className={`mt-3.5 space-y-3.5 text-[15px] leading-[1.7] md:text-base ${
                    dark ? 'text-white/75' : 'text-[#444444]'
                  }`}
                >
                  {paragraphs.slice(1).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <RichTextBlock
              text={body}
              tone={tone}
              className={`!space-y-3 !text-[15px] !leading-[1.65] md:!text-[15.5px] ${
                dark
                  ? '[&>p:first-of-type]:font-medium [&>p:first-of-type]:text-white'
                  : '[&>p:first-of-type]:font-medium [&>p:first-of-type]:text-[#05044A]'
              } [&_ul]:!mt-2.5 [&_ul]:grid [&_ul]:grid-cols-1 [&_ul]:gap-x-5 [&_ul]:gap-y-2.5 [&_ul]:rounded-2xl [&_ul]:border [&_ul]:border-[#0753F6]/10 [&_ul]:bg-[#F6FAFF]/80 [&_ul]:p-4 sm:[&_ul]:grid-cols-2 sm:[&_ul]:px-5 sm:[&_ul]:py-4 [&_li]:relative [&_li]:pl-4 [&_li]:text-[14px] [&_li]:font-medium [&_li]:leading-[1.42] [&_li]:text-[#05044A]/90 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.42rem] [&_li]:before:h-2 [&_li]:before:w-2 [&_li]:before:rounded-full [&_li]:before:bg-[#1AB728] [&_li]:before:content-['']`}
            />
          )}
          {!hideStats && statsRow}
          {(settings.cta || settings.ctaSecondary) && (
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <CtaLink link={settings.cta} variant="accent" tone={tone} />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
            </div>
          )}
        </div>

        {/* Framed Editorial Visual Card (~40–42%): stretches dynamically to match left content height on desktop */}
        <div
          className={`relative mx-auto w-full max-w-[560px] lg:max-w-none ${
            variant === 'visual-left' ? 'lg:order-1' : ''
          } ${portraitCard ? `lg:flex min-[1100px]:!block ${variant === 'visual-left' ? 'lg:justify-start' : 'lg:justify-end'}` : ''} ${containImage ? '' : fillImage ? 'lg:flex lg:items-center xl:block' : ''}`}
        >
          <div
            className={containImage ? `relative w-full rounded-[20px] border p-2 sm:p-2.5 lg:absolute lg:inset-0 ${dark ? 'border-white/15 bg-white/[0.04]' : 'border-[#0753F6]/10 bg-[#F7F9FD]'}` : fillImage ? 'relative w-full overflow-hidden rounded-[18px] xl:absolute xl:inset-0' : `overflow-hidden rounded-[24px] border p-3 shadow-[0_22px_50px_-26px_rgba(5,4,74,0.24)] sm:p-4 ${
              portraitCard
                ? `relative lg:w-full lg:max-w-[380px] min-[1100px]:absolute min-[1100px]:inset-y-0 min-[1100px]:!w-auto min-[1100px]:!max-w-none ${variant === 'visual-left' ? 'min-[1100px]:left-0' : 'min-[1100px]:right-0'}`
                : landscapeCard
                  ? 'relative'
                  : isImage
                  ? 'relative lg:absolute lg:inset-0'
                  : 'relative flex h-full items-center justify-center'
            } ${
              dark
                ? 'border-white/15 bg-white/[0.06] ring-1 ring-[#1AB728]/20'
                : 'border-[#0753F6]/12 bg-[linear-gradient(150deg,#F6FAFF_0%,#FFFFFF_55%,#F2FCF5_100%)] ring-1 ring-[#1AB728]/12'
            }`}
          >
            {/* Subtle restrained blue/green ambient glow */}
            {!fillImage && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.16)_0%,rgba(7,83,246,0.1)_55%,transparent_75%)] blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(7,83,246,0.14)_0%,transparent_72%)] blur-2xl"
                />
              </>
            )}
            <div className={`relative overflow-hidden rounded-[18px] ${containImage ? 'lg:flex lg:h-full lg:w-full lg:items-center lg:justify-center !rounded-[14px]' : fillImage ? 'xl:h-full' : portraitCard ? 'min-[1100px]:aspect-[4/5] min-[1100px]:h-full' : landscapeCard ? 'w-full lg:aspect-[519/447]' : isImage ? 'lg:flex lg:h-full lg:w-full lg:items-center lg:justify-center' : 'w-full'}`}>
              <Visual
                visual={visual}
                sizes="(max-width: 1023px) 92vw, 520px"
                className={
                  portraitCard
                    ? 'block h-auto w-full !rounded-[18px] min-[1100px]:!h-full min-[1100px]:!object-contain'
                    : containImage
                      ? 'block h-auto w-full !rounded-[14px] !object-contain lg:!h-auto lg:!w-auto lg:max-h-full lg:max-w-full'
                    : fillImage
                      ? 'block h-auto w-full !rounded-[18px] xl:!h-full xl:!object-cover xl:object-center'
                    : landscapeCard
                      ? 'block h-auto w-full !rounded-[18px] !object-contain lg:absolute lg:left-[-10.66%] lg:top-0 lg:!h-full lg:!w-[115%] lg:max-w-none'
                      : isImage
                      ? 'block h-auto w-full !rounded-[18px] lg:!h-auto lg:!w-auto lg:max-h-full lg:max-w-full lg:!object-contain'
                      : 'block h-auto w-full'
                }
              />
            </div>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}
