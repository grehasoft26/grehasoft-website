import type { FaqSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS } from '../SectionHeader';
import CtaLink from '../CtaLink';
import FaqAccordion from './FaqAccordion';

function FaqIllustration() {
  return (
    <div className="relative mx-auto mt-7 w-full max-w-[260px] lg:mx-0 lg:mt-8 lg:max-w-[290px]">
      <svg
        viewBox="0 0 300 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="FAQ question mark and chat bubble illustration"
        className="h-auto w-full select-none"
      >
        <defs>
          <radialGradient id="faq-orb-green" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#DCFCE7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="faq-orb-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="faq-bubble-blue" x1="42" y1="42" x2="196" y2="188" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="42%" stopColor="#0753F6" />
            <stop offset="100%" stopColor="#0437B8" />
          </linearGradient>
          <linearGradient id="faq-bubble-white" x1="138" y1="112" x2="256" y2="206" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EBF3FF" />
          </linearGradient>
          <linearGradient id="faq-ray-green" x1="205" y1="46" x2="256" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#1AB728" />
          </linearGradient>
          <filter id="faq-shadow-blue" x="-18%" y="-15%" width="140%" height="145%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#0753F6" floodOpacity="0.26" />
          </filter>
          <filter id="faq-shadow-white" x="-20%" y="-20%" width="145%" height="155%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#05044A" floodOpacity="0.14" />
          </filter>
        </defs>

        {/* Soft ambient pastel blobs */}
        <circle cx="110" cy="118" r="88" fill="url(#faq-orb-green)" />
        <circle cx="186" cy="148" r="76" fill="url(#faq-orb-blue)" />

        {/* Subtle circular halo */}
        <circle cx="144" cy="134" r="82" stroke="#1AB728" strokeOpacity="0.16" strokeWidth="1.5" />

        {/* Green accent burst rays (top-right of blue bubble) */}
        <rect x="210" y="34" width="9" height="32" rx="4.5" fill="url(#faq-ray-green)" transform="rotate(24 214 50)" />
        <rect x="230" y="54" width="9" height="30" rx="4.5" fill="url(#faq-ray-green)" transform="rotate(52 234 69)" />
        <rect x="235" y="80" width="8.5" height="24" rx="4.25" fill="url(#faq-ray-green)" transform="rotate(82 239 92)" />

        {/* Primary Blue Question-Mark Speech Bubble */}
        <g filter="url(#faq-shadow-blue)">
          <path
            d="M 122 42
               C 74 42, 38 74, 38 114
               C 38 135, 48 153, 64 166
               L 50 198
               C 48.5 201.5, 52 204.5, 55.5 203
               L 92 184
               C 101.5 186.5, 111.5 188, 122 188
               C 170 188, 206 156, 206 114
               C 206 74, 170 42, 122 42 Z"
            fill="url(#faq-bubble-blue)"
          />
          {/* Subtle inner top sheen */}
          <path
            d="M 76 62 C 92 52, 116 49, 144 53"
            stroke="#FFFFFF"
            strokeOpacity="0.35"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Bold White Question Mark */}
          <path
            d="M 101 94 C 101 81, 111 73, 124 73 C 137 73, 146 80.5, 146 92 C 146 101.5, 139 107, 131 111.5 C 125.5 114.6, 123 118, 123 125"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="123" cy="147" r="7.5" fill="#FFFFFF" />
        </g>

        {/* Overlapping White Chat Bubble with Three Blue Dots */}
        <g filter="url(#faq-shadow-white)">
          <path
            d="M 186 116
               H 214
               C 238 116, 256 132, 256 155
               C 256 171, 246 184, 232 190
               L 241 210
               C 242 212.5, 239.5 214.8, 237 213.6
               L 214 202
               H 186
               C 162 202, 144 185, 144 159
               C 144 133, 162 116, 186 116 Z"
            fill="url(#faq-bubble-white)"
            stroke="#DBEAFE"
            strokeWidth="1.5"
          />
          <circle cx="176" cy="160" r="6.5" fill="#0753F6" />
          <circle cx="200" cy="160" r="6.5" fill="#0753F6" />
          <circle cx="224" cy="160" r="6.5" fill="#0753F6" />
        </g>
      </svg>
    </div>
  );
}

/**
 * FAQs. `split`: two-column layout on soft light-blue surface (left: eyebrow, navy + blue-gradient heading, and
 * overlapping bubble FAQ illustration; right: rounded white accordion cards with alternating blue/green icons).
 * `stacked`: centred heading above the accordion.
 */
export default function Faq({ section, headingId }: { section: FaqSection; headingId: string }) {
  const { settings, items, variant = 'split' } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const surface = settings.background === 'tint' ? 'tint' : 'white';

  if (variant === 'stacked') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={settings.heading ? headingId : undefined}>
        <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} align="center" className="mb-8 md:mb-10" />
        <div className="mx-auto max-w-3xl"><FaqAccordion items={items} tone={tone} surface={surface} /></div>
      </SectionShell>
    );
  }

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={settings.heading ? headingId : undefined}
      className="relative overflow-x-clip !bg-[#F4F8FF] bg-[linear-gradient(180deg,#F6FAFF_0%,#EEF4FF_100%)] py-14 md:py-20"
    >
      {/* Subtle decorative blue and green corner gradient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.18)_0%,rgba(7,83,246,0.1)_55%,transparent_75%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-72 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.16)_0%,rgba(7,83,246,0.1)_55%,transparent_75%)] blur-2xl"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
        {/* Left Column: Eyebrow, Heading, FAQ Illustration */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
          {(() => {
            const eyebrow =
              settings.eyebrow ||
              (settings.id === 'wordpress-development-faq' ? 'COMMON QUESTIONS' : undefined);
            return (
              eyebrow && (
                <div className="mb-3 flex items-center gap-3">
                  <Eyebrow tone="light" className="!mb-0">
                    {eyebrow}
                  </Eyebrow>
                  <span
                    aria-hidden="true"
                    className="hidden h-[1.5px] w-16 bg-gradient-to-r from-[#0753F6]/50 via-[#1AB728]/50 to-transparent sm:inline-block"
                  />
                </div>
              )
            );
          })()}

          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} text-[1.85rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}

          {settings.intro && (
            <p className="mt-4 text-[15px] leading-[1.68] text-[#444444]">
              {settings.intro}
            </p>
          )}

          {settings.id === 'bp-faq' && section.note && (() => {
            const [tipLabel = '', ...tipLines] = section.note.split('\n');
            const tipText = tipLines.join(' ').trim();
            return (
              <div className="mt-5 rounded-2xl border border-[#0753F6]/12 bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1AB728]">{tipLabel.trim()}</p>
                {tipText && <p className="mt-1.5 text-[15px] font-medium italic leading-relaxed text-[#05044A]">{tipText}</p>}
              </div>
            );
          })()}

          <FaqIllustration />

          {settings.cta && (
            <div className="mt-6">
              <CtaLink link={settings.cta} tone={tone} />
            </div>
          )}
        </div>

        {/* Right Column: Rounded White FAQ Accordion Cards */}
        <div className="lg:col-span-8">
          <FaqAccordion items={items} tone={tone} surface={surface} />
        </div>
      </div>
    </SectionShell>
  );
}
