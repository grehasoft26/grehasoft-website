import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { toInternalHref } from '@/lib/internal-href';
import type { SectionLink } from '@/lib/service-sections/types';

type Variant = 'primary' | 'accent' | 'secondary' | 'text';

/**
 * The primary-button treatment of the homepage "Explore Services Hub" button (components/KochiIntroSection.tsx):
 * 15% white hairline border, pill shape, 52px tall, 28px side padding, 14px semibold white text, blue glow shadow; on
 * hover it lifts 2px, brightens (125%) and the glow deepens, over 300ms. Under reduced motion the lift and transition
 * are removed. Colour comes from one of the two fills below. Defined once here; every primary call to action in the
 * flexible sections uses it.
 */
export const GRADIENT_BUTTON =
  'inline-flex min-h-13 items-center justify-center gap-2 rounded-full border border-white/15 px-7 text-sm font-semibold whitespace-nowrap text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0';

/** Light backgrounds: the homepage gradient, navy to blue, left to right (#05044A -> #0753F6). */
const FILL_ON_LIGHT = 'bg-gradient-to-r from-[#05044a] to-[#0753f6]';
/**
 * Dark (navy) backgrounds: blue to green, left to right, no navy. Blue holds to 52%, blends to green by 88% and stays
 * solid green to the end: the blend's midpoint sits at 70%, so it reads about 70% blue, 30% green.
 */
export const FILL_ON_DARK = 'bg-[linear-gradient(90deg,#0753f6_0%,#0753f6_52%,#1ab728_88%,#1ab728_100%)]';

const STYLES: Record<Variant, { light: string; dark: string }> = {
  // `primary` and `accent` are both primary calls to action.
  primary: { light: `${GRADIENT_BUTTON} ${FILL_ON_LIGHT} focus-visible:outline-primary`, dark: `${GRADIENT_BUTTON} ${FILL_ON_DARK} focus-visible:outline-white` },
  accent: { light: `${GRADIENT_BUTTON} ${FILL_ON_LIGHT} focus-visible:outline-primary`, dark: `${GRADIENT_BUTTON} ${FILL_ON_DARK} focus-visible:outline-white` },
  secondary: {
    light:
      'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-dark/15 bg-white px-7 py-3 text-[15px] font-semibold text-dark transition-[background-color,border-color,color,transform] duration-200 hover:border-primary hover:text-primary active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none',
    dark: 'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-7 py-3 text-[15px] font-semibold text-white transition-[background-color,border-color,color,transform] duration-200 hover:border-white/60 hover:bg-white/5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none',
  },
  text: {
    light: 'inline-flex items-center gap-2 rounded-sm text-[15px] font-semibold text-primary decoration-primary/30 underline-offset-[6px] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary',
    dark: 'inline-flex items-center gap-2 rounded-sm text-[15px] font-semibold text-white decoration-white/40 underline-offset-[6px] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
  },
};

/**
 * A section call to action. Primary (and accent) buttons use the homepage gradient button and keep their arrow;
 * secondary is the outlined pill; text is an underlined link. Internal links go through `toInternalHref` (CMS /
 * production hosts become relative paths, trailing slashes and legacy paths are normalised).
 */
export default function CtaLink({ link, variant = 'primary', tone = 'light', className = '' }: { link?: SectionLink; variant?: Variant; tone?: 'light' | 'dark'; className?: string }) {
  if (!link) return null;
  const href = toInternalHref(link.href);
  const primary = variant === 'primary' || variant === 'accent';
  const classes = `${STYLES[variant][tone === 'dark' ? 'dark' : 'light']} ${className}`;
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {link.label}
        {primary && <ArrowRight aria-hidden="true" className="h-4 w-4" />}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {link.label}
      {primary && <ArrowRight aria-hidden="true" className="h-4 w-4" />}
    </Link>
  );
}
