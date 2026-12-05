/**
 * Homepage button treatment, copied exactly from the hero's "Explore Services Hub" button (KochiIntroSection):
 * the navy-to-blue gradient (#05044a → #0753f6), white text, the blue drop shadow, and the same hover (lift,
 * brightness-125, deeper shadow) over 300ms. Used by every homepage button so they all match; each button keeps
 * its own size, padding, radius, typography and border width. Homepage only: other pages keep their buttons.
 */
export const HOME_BUTTON_GRADIENT =
  'bg-gradient-to-r from-[#05044a] to-[#0753f6] text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)]';
