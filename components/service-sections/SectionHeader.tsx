import Image from 'next/image';

/** Brand gradient text (navy -> blue -> green), as on /products, About and the other updated pages. Section H2s use
 * LOGO_GRADIENT_TEXT instead; this one remains for non-heading accents (e.g. the Proof figure). */
export const BRAND_GRADIENT_TEXT = {
  backgroundImage: 'linear-gradient(90deg, #05044A 0%, #0753F6 50%, #1AB728 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

/**
 * The Grehasoft logo wordmark gradient, sampled from /images/logo.png: the "Grehasoft" lettering is solid brand blue
 * #0753F6 from the G to about 54% of its width (to the "a"), then blends linearly to sky blue #02A8FA at the final
 * "t" (mid-ramp samples #057CF8 / #0480F8). Use with `box-decoration-slice` on an inline element so the colour runs
 * once across all lines of a heading instead of restarting on each line.
 */
export const LOGO_GRADIENT_TEXT = {
  backgroundImage: 'linear-gradient(90deg, #0753F6 0%, #0753F6 54%, #02A8FA 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

/** The /services section-H2 typography: 28 / 36 / 40px, weight 900, line height 1.12, letter spacing -0.02em. */
export const SECTION_H2_CLASS = 'text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance';

/**
 * Section label (every flexible section's eyebrow): the Grehasoft G brand mark followed by the label in Grehasoft
 * green (#1AB728), 14px, weight 600 (the original eyebrow size), 10px after the mark. The mark is the site's
 * original standalone logo symbol (/images/icon.png, also the favicon), shown at 18 / 20px high with its own
 * proportions and no background box; it is decorative (empty alt). Icon and label never separate: the row does not
 * wrap and the mark does not shrink. `tone` is kept for API compatibility; the label is green on light and navy
 * backgrounds alike.
 */
export function Eyebrow({ children, className = '' }: { children?: string; tone?: 'light' | 'dark'; className?: string }) {
  if (!children) return null;
  return (
    <p className={`mb-3 flex flex-nowrap items-center gap-2.5 text-sm font-semibold text-[#1AB728] ${className}`}>
      <Image src="/images/icon.png" alt="" aria-hidden="true" width={22} height={20} className="h-[18px] w-auto shrink-0 md:h-5" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Section H2, the single source for every flexible-section heading: the logo wordmark gradient (LOGO_GRADIENT_TEXT),
 * run once across the whole heading (`box-decoration-slice`), on light and navy backgrounds alike. `tone` is kept
 * for API compatibility.
 */
export function SectionHeading({ id, children, className = '' }: { id?: string; children?: string; tone?: 'light' | 'dark'; className?: string }) {
  if (!children) return null;
  return (
    <h2 id={id} className={`${SECTION_H2_CLASS} ${className}`}>
      <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>{children}</span>
    </h2>
  );
}

/**
 * Wide header: eyebrow + H2 in the left half and the intro in the right half, baseline-aligned from 1024px
 * (stacked below that). Used where a section's content below is full width.
 */
export function SplitHeader({ id, eyebrow, heading, intro, tone = 'light', className = '' }: { id?: string; eyebrow?: string; heading?: string; intro?: string; tone?: 'light' | 'dark'; className?: string }) {
  return (
    <div className={`grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-10 ${className}`}>
      <div className="lg:col-span-6">
        <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
        <SectionHeading id={id} tone={tone}>{heading}</SectionHeading>
      </div>
      {intro && <p className={`text-base md:text-lg leading-relaxed lg:col-span-6 ${tone === 'dark' ? 'text-white/70' : 'text-text-gray'}`}>{intro}</p>}
    </div>
  );
}

/** Eyebrow, H2 and intro for a section. Left aligned by default; `align="center"` centres it (max 768px wide). */
export default function SectionHeader({
  id,
  eyebrow,
  heading,
  intro,
  tone = 'light',
  align = 'left',
  className = '',
}: {
  /** id for the H2 (referenced by the section's aria-labelledby). */
  id?: string;
  eyebrow?: string;
  heading?: string;
  intro?: string;
  tone?: 'light' | 'dark';
  align?: 'center' | 'left';
  className?: string;
}) {
  if (!eyebrow && !heading && !intro) return null;
  const dark = tone === 'dark';
  return (
    <div className={`${align === 'center' ? 'mx-auto max-w-3xl text-center [&>p:first-child]:justify-center' : 'max-w-2xl'} ${className}`}>
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <SectionHeading id={id} tone={tone}>{heading}</SectionHeading>
      {intro && <p className={`mt-4 text-base md:text-lg leading-relaxed ${dark ? 'text-white/70' : 'text-text-gray'}`}>{intro}</p>}
    </div>
  );
}
