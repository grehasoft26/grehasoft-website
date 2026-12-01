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
 * Custom 3D-style website interface illustration on a floating illuminated platform
 * with orbiting glass capability tiles (strategy, eCommerce, analytics, development).
 */
function FinalCtaVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[360px] md:max-w-[430px] lg:max-w-[500px]">
      <svg
        viewBox="0 0 500 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Tilted modern website interface on an illuminated platform surrounded by strategy, eCommerce, analytics and development icons"
        className="h-auto w-full select-none"
      >
        <defs>
          <radialGradient id="fc-glow-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0753F6" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#0753F6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fc-glow-cyan" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#02A8FA" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#02A8FA" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fc-glow-green" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1AB728" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#1AB728" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fc-stage-top" x1="88" y1="316" x2="394" y2="316" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0C1F5A" />
            <stop offset="45%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#081642" />
          </linearGradient>
          <linearGradient id="fc-stage-side" x1="88" y1="330" x2="394" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0753F6" stopOpacity="0.7" />
            <stop offset="32%" stopColor="#E0F2FE" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#02A8FA" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#05044A" />
          </linearGradient>
          <linearGradient id="fc-browser-bg" x1="108" y1="78" x2="368" y2="306" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E2464" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#071543" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#040B29" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="fc-browser-stroke" x1="106" y1="76" x2="372" y2="308" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0753F6" />
          </linearGradient>
          <linearGradient id="fc-hero-panel" x1="234" y1="138" x2="342" y2="216" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="fc-glass-tile" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#061238" stopOpacity="0.88" />
          </linearGradient>
          <filter id="fc-neon" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="fc-shadow" x="-18%" y="-18%" width="140%" height="145%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#020518" floodOpacity="0.7" />
          </filter>
        </defs>

        {/* Ambient lighting pools */}
        <ellipse cx="242" cy="195" rx="185" ry="135" fill="url(#fc-glow-blue)" />
        <ellipse cx="330" cy="135" rx="105" ry="80" fill="url(#fc-glow-green)" />
        <ellipse cx="240" cy="346" rx="175" ry="34" fill="url(#fc-glow-cyan)" />

        {/* Floating Illuminated Circular Platform */}
        <g>
          {/* Subtle floor reflection */}
          <ellipse cx="242" cy="356" rx="156" ry="22" fill="#0753F6" fillOpacity="0.22" />
          {/* Platform cylinder side */}
          <path
            d="M 88 318 V 336 C 88 351, 157 363, 242 363 C 327 363, 396 351, 396 336 V 318 Z"
            fill="url(#fc-stage-side)"
          />
          {/* Platform top surface */}
          <ellipse cx="242" cy="318" rx="154" ry="25" fill="url(#fc-stage-top)" stroke="#60A5FA" strokeWidth="1.6" />
          <ellipse cx="242" cy="318" rx="126" ry="17" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1" />
        </g>

        {/* Tilted 3D Website Browser Panel */}
        <g filter="url(#fc-shadow)">
          {/* Outer neon frame */}
          <path
            d="M 118 82 L 348 110 C 357 111.2 363 118.6 364 127.6 L 378 286 C 378.8 295 372 302.5 363 303 L 154 316 C 144.8 316.5 137 309.5 135.8 300.4 L 108 98 C 106.8 89 110 81 118 82 Z"
            fill="url(#fc-browser-bg)"
            stroke="url(#fc-browser-stroke)"
            strokeWidth="2.4"
          />

          {/* Top browser chrome bar */}
          <path
            d="M 114 106 L 364 134"
            stroke="#60A5FA"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx="128" cy="96" r="3.4" fill="#93C5FD" />
          <circle cx="141" cy="97.5" r="3.4" fill="#93C5FD" fillOpacity="0.7" />
          <circle cx="154" cy="99" r="3.4" fill="#93C5FD" fillOpacity="0.45" />
          <rect x="304" y="114" width="38" height="5" rx="2.5" fill="#38BDF8" fillOpacity="0.7" transform="rotate(6.5 304 114)" />

          {/* Perspective UI content inside browser */}
          <g transform="matrix(0.99, 0.11, 0.12, 0.99, -12, -8)">
            {/* Left hero copy */}
            <text x="136" y="156" fill="#FFFFFF" fontSize="13.5" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif">
              Your Business
            </text>
            <text x="136" y="174" fill="#93C5FD" fontSize="13.5" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif">
              Online
            </text>
            <rect x="140" y="191" width="76" height="5" rx="2.5" fill="#93C5FD" fillOpacity="0.55" />
            <rect x="140" y="201" width="60" height="5" rx="2.5" fill="#93C5FD" fillOpacity="0.35" />
            <rect x="140" y="214" width="44" height="12" rx="6" fill="#0753F6" />

            {/* Right hero image card */}
            <rect x="234" y="138" width="108" height="72" rx="8" fill="url(#fc-hero-panel)" />
            <circle cx="312" cy="158" r="6.5" fill="#E0F2FE" />
            <path d="M 240 204 L 270 170 L 296 194 L 314 176 L 338 204 Z" fill="#06164A" fillOpacity="0.65" />
            <path d="M 272 204 L 304 172 L 338 204 Z" fill="#05044A" fillOpacity="0.82" />

            {/* Lower left image block */}
            <rect x="140" y="238" width="78" height="54" rx="7" fill="#DBEAFE" fillOpacity="0.92" />
            <circle cx="196" cy="252" r="4.5" fill="#60A5FA" />
            <path d="M 146 286 L 168 262 L 186 278 L 200 266 L 214 286 Z" fill="#3B82F6" fillOpacity="0.72" />

            {/* Lower right content skeleton */}
            <rect x="234" y="242" width="88" height="7" rx="3.5" fill="#38BDF8" fillOpacity="0.75" />
            <rect x="234" y="256" width="102" height="5.5" rx="2.75" fill="#93C5FD" fillOpacity="0.45" />
            <rect x="234" y="268" width="86" height="5.5" rx="2.75" fill="#93C5FD" fillOpacity="0.38" />
            <rect x="234" y="280" width="64" height="5.5" rx="2.75" fill="#1AB728" fillOpacity="0.7" />
          </g>
        </g>

        {/* Floating Glass Tile 1: Target / Business Strategy (Left-Mid) */}
        <g transform="translate(36 168)" filter="url(#fc-shadow)">
          <rect width="66" height="66" rx="16" fill="url(#fc-glass-tile)" stroke="#60A5FA" strokeWidth="1.6" />
          <circle cx="33" cy="33" r="15" stroke="#E0F2FE" strokeWidth="2.2" fill="none" />
          <circle cx="33" cy="33" r="9" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
          <circle cx="33" cy="33" r="3" fill="#FFFFFF" />
          <path d="M 35 31 L 47 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Floating Glass Tile 2: eCommerce (Lower-Left) */}
        <g transform="translate(82 248)" filter="url(#fc-shadow)">
          <rect width="62" height="58" rx="15" fill="url(#fc-glass-tile)" stroke="#60A5FA" strokeWidth="1.6" />
          <path d="M 16 20 H 22 L 26 36 H 42 L 46 24 H 24" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="28" cy="42" r="2.5" fill="#38BDF8" />
          <circle cx="40" cy="42" r="2.5" fill="#38BDF8" />
        </g>

        {/* Floating Glass Tile 3: Analytics / Growth (Upper-Right, Green Accent) */}
        <g transform="translate(318 66)" filter="url(#fc-shadow)">
          <rect width="74" height="58" rx="15" fill="url(#fc-glass-tile)" stroke="#60A5FA" strokeWidth="1.6" />
          <rect x="18" y="34" width="7" height="12" rx="2" fill="#4ADE80" />
          <rect x="30" y="28" width="7" height="18" rx="2" fill="#1AB728" />
          <rect x="42" y="22" width="7" height="24" rx="2" fill="#4ADE80" />
          <path d="M 18 28 L 32 20 L 49 14" stroke="#86EFAC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 44 13 L 50 14 L 48 20" stroke="#86EFAC" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>

        {/* Floating Glass Tile 4: Web Development </> (Mid-Right) */}
        <g transform="translate(342 206)" filter="url(#fc-shadow)">
          <rect width="70" height="58" rx="15" fill="url(#fc-glass-tile)" stroke="#60A5FA" strokeWidth="1.6" />
          <text
            x="35"
            y="36"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="21"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            &lt;/&gt;
          </text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Closing call to action. On navy it renders a cinematic two-column conversion block (3D website interface visual on
 * the left; white + blue-to-green gradient heading, full supporting copy, primary & secondary CTAs, and 3 value
 * indicators on the right) transitioning cleanly into the navy site footer.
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

  return (
    <section
      id={settings.id}
      aria-labelledby={headingId}
      className="relative overflow-hidden scroll-mt-24 bg-[#F5F7FC] py-16 md:py-24"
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
        {/* Standalone Floating Deep-Navy CTA Card */}
        <div className="relative overflow-hidden rounded-[28px] bg-[#05044A] bg-[radial-gradient(ellipse_at_24%_52%,#0D276E_0%,#050938_52%,#030521_100%)] px-6 py-10 shadow-[0_28px_60px_-20px_rgba(5,4,74,0.45),0_12px_28px_-14px_rgba(7,83,246,0.3)] sm:px-10 sm:py-12 md:rounded-[40px] lg:px-12 lg:py-14 xl:px-14 xl:py-16">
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

          <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10 xl:gap-12">
            {/* Left Column – 3D Website Interface Visual */}
            <div className="lg:col-span-5">
              <FinalCtaVisual />
            </div>

            {/* Right Column – Introductory Badge, Heading, Copy & CTAs */}
            <div className="text-left lg:col-span-7">
              <p className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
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
                  className={`${SECTION_H2_CLASS.replace(' text-balance', '')} text-[1.85rem] sm:text-[2.15rem] md:text-[2.4rem] lg:text-[2.5rem] xl:text-[2.75rem]`}
                >
                  {headingMatch ? (
                    <>
                      <span className="block text-white">{headingMatch[1]}</span>
                      <span
                        className="inline-block bg-clip-text text-transparent"
                        style={CTA_HIGHLIGHT_GRADIENT}
                      >
                        {headingMatch[2]}
                      </span>
                    </>
                  ) : (
                    <span className="text-white">{settings.heading}</span>
                  )}
                </h2>
              )}

              {/* Subtle curved green accent line below heading */}
              <svg aria-hidden="true" viewBox="0 0 180 12" fill="none" className="mt-3 h-3 w-40">
                <path
                  d="M 3 9 Q 85 1 177 6"
                  stroke="#1AB728"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>

              {settings.intro && (
                <p className="mt-5 max-w-2xl text-[16.5px] font-semibold leading-[1.6] text-white md:text-[18px]">
                  {settings.intro}
                </p>
              )}

              {body && (
                <p className="mt-3.5 max-w-2xl text-[14.5px] leading-[1.7] text-white/75 md:text-[15.5px]">
                  {body}
                </p>
              )}

              {(settings.cta || settings.ctaSecondary) && (
                <div className="mt-8 flex flex-col items-stretch gap-3.5 sm:flex-row sm:items-center">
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
      </div>
    </section>
  );
}
