import { MapPin, Target, Users } from 'lucide-react';
import type { LocationBandSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { RichTextBlock } from '../parts';

const PARAGRAPH_ICONS = [MapPin, Users, Target] as const;

/** Fixed radial anchor slots around the Kerala map silhouette for up to 5 surrounding ACF `areas`. */
const KERALA_LABEL_SLOTS = [
  { dotX: 274, dotY: 74, lineEndX: 298, pillX: 298, pillY: 54, side: 'right' as const },
  { dotX: 364, dotY: 158, lineEndX: 386, pillX: 386, pillY: 139, side: 'right' as const },
  { dotX: 372, dotY: 252, lineEndX: 394, pillX: 394, pillY: 233, side: 'right' as const },
  { dotX: 192, dotY: 262, lineEndX: 168, pillX: 30, pillY: 243, side: 'left' as const },
  { dotX: 194, dotY: 344, lineEndX: 168, pillX: 64, pillY: 325, side: 'left' as const },
] as const;

/**
 * Kerala-specific map infographic used ONLY when the ACF `areas` data explicitly includes both Kochi and Kerala.
 * All pill labels are driven directly from the supplied `areas` array (never hardcoded).
 */
function KeralaReachMap({
  areas,
  compact = false,
  fitLabels = false,
  fillHeight = false,
}: {
  areas: string[];
  compact?: boolean;
  fitLabels?: boolean;
  /** From lg: fill the parent's full height (parent must be positioned), width from the drawing's own aspect ratio. */
  fillHeight?: boolean;
}) {
  const centre = areas.find((a) => a.toLowerCase() === 'kochi') ?? areas[0];
  const surrounding = areas.filter((a) => a !== centre);
  const renderedSlots = surrounding.slice(0, KERALA_LABEL_SLOTS.length).map((areaLabel, idx) => {
    const slot = KERALA_LABEL_SLOTS[idx];
    const pillW = fitLabels
      ? Math.min(230, Math.max(104, Math.ceil(areaLabel.length * 8 + 52)))
      : Math.min(200, Math.max(104, areaLabel.length * 7.6 + 44));
    const pillX = slot.side === 'right' ? slot.lineEndX : Math.max(8, slot.lineEndX - pillW);
    return { areaLabel, slot, pillW, pillX };
  });
  const viewBoxRight = fitLabels
    ? Math.max(540, ...renderedSlots.map((item) => item.pillX + item.pillW + 18))
    : 540;

  return (
    <div
      className={
        fillHeight
          ? 'relative mx-auto w-full max-w-[440px] lg:absolute lg:inset-0 lg:flex lg:max-w-none lg:justify-center'
          : compact
          ? 'relative mx-auto w-full max-w-[320px] sm:max-w-[360px] lg:max-w-[350px]'
          : fitLabels
            ? 'relative mx-auto w-full max-w-[460px] lg:max-w-full'
            : 'relative mx-auto w-full max-w-[440px] lg:max-w-[520px]'
      }
    >
      <svg
        viewBox={`0 42 ${viewBoxRight} 412`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Service reach map centred on ${centre}, covering ${areas.join(', ')}`}
        className={`block h-auto w-full select-none ${fillHeight ? 'lg:h-full lg:w-auto lg:max-w-full' : ''}`}
        style={fillHeight ? { aspectRatio: `${viewBoxRight} / 412` } : undefined}
      >
        <defs>
          <linearGradient id="kl-map-fill" x1="205" y1="68" x2="345" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#35C73A" />
            <stop offset="48%" stopColor="#1AB728" />
            <stop offset="76%" stopColor="#08A6B8" />
            <stop offset="100%" stopColor="#0753F6" />
          </linearGradient>
          <radialGradient id="kl-pin-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1AB728" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1AB728" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="kl-kochi-pill" x1="244" y1="276" x2="332" y2="306" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0753F6" />
            <stop offset="100%" stopColor="#0284FA" />
          </linearGradient>
          <filter id="kl-map-shadow" x="-15%" y="-10%" width="135%" height="125%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#05044A" floodOpacity="0.14" />
          </filter>
          <filter id="kl-pill-shadow" x="-20%" y="-25%" width="140%" height="165%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#05044A" floodOpacity="0.1" />
          </filter>
        </defs>

        {/* Concentric reach rings */}
        <circle cx="288" cy="252" r="56" stroke="#0753F6" strokeOpacity="0.16" strokeWidth="1.2" />
        <circle cx="288" cy="252" r="102" stroke="#0753F6" strokeOpacity="0.2" strokeWidth="1.2" />
        <circle cx="288" cy="252" r="148" stroke="#0753F6" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="4 5" />
        <circle cx="288" cy="252" r="196" stroke="#0753F6" strokeOpacity="0.2" strokeWidth="1.2" strokeDasharray="4 6" />

        {/* Geographical silhouette of Kerala (only rendered for Kerala-area services) */}
        <g filter="url(#kl-map-shadow)">
          <path
            d="M 192 66
               C 198 69, 206 72, 212 79
               C 218 86, 224 96, 232 104
               C 240 112, 246 122, 256 126
               C 265 130, 276 130, 281 138
               C 286 146, 285 157, 294 164
               C 302 170, 312 174, 310 183
               C 308 190, 317 198, 318 208
               C 319 218, 326 226, 330 236
               C 334 246, 344 252, 346 263
               C 348 274, 342 284, 343 296
               C 344 307, 353 317, 350 329
               C 347 340, 339 348, 340 359
               C 341 370, 344 382, 339 393
               C 335 402, 328 411, 321 410
               C 314 409, 309 398, 304 388
               C 298 377, 293 364, 287 352
               C 281 340, 275 326, 272 312
               C 268 296, 265 280, 260 264
               C 254 247, 248 231, 243 214
               C 238 197, 234 180, 226 164
               C 218 148, 210 132, 204 116
               C 198 100, 195 85, 190 72
               C 188 67, 190 65, 192 66 Z"
            fill="url(#kl-map-fill)"
          />
        </g>

        {/* Centre Pin */}
        <circle cx="288" cy="242" r="34" fill="url(#kl-pin-glow)" />
        <g filter="url(#kl-pill-shadow)">
          <path
            d="M 288 269 C 288 269, 268 249, 268 234 A 20 20 0 1 1 308 234 C 308 249, 288 269, 288 269 Z"
            fill="#1AB728"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle cx="288" cy="234" r="7.5" fill="#FFFFFF" />
        </g>

        {/* Centre Pill Label */}
        {centre && (
          <g filter="url(#kl-pill-shadow)">
            <rect
              x={288 - Math.max(84, centre.length * 8.5 + 36) / 2}
              y="274"
              width={Math.max(84, centre.length * 8.5 + 36)}
              height="30"
              rx="15"
              fill="url(#kl-kochi-pill)"
            />
            <text
              x="288"
              y="294"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="14.5"
              fontWeight="700"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {centre}
            </text>
          </g>
        )}

        {/* Dynamic ACF surrounding area pills */}
        {renderedSlots.map(({ areaLabel, slot, pillW, pillX }) => {
          return (
            <g key={areaLabel}>
              <line
                x1={slot.dotX}
                y1={slot.dotY}
                x2={slot.lineEndX}
                y2={slot.dotY}
                stroke="#0753F6"
                strokeOpacity="0.38"
                strokeWidth="1.2"
              />
              <circle cx={slot.dotX} cy={slot.dotY} r="4.5" fill="#FFFFFF" stroke="#0753F6" strokeWidth="2" />
              <g filter="url(#kl-pill-shadow)">
                <rect x={pillX} y={slot.pillY} width={pillW} height="38" rx="19" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
                <circle cx={pillX + 20} cy={slot.pillY + 19} r="5" fill="#1AB728" fillOpacity="0.2" />
                <circle cx={pillX + 20} cy={slot.pillY + 19} r="2.5" fill="#1AB728" />
                <text
                  x={pillX + 34}
                  y={slot.pillY + 23.5}
                  fill="#05044A"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {areaLabel}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Generic concentric service-reach infographic for any non-Kerala ACF `areas` list.
 * The first area is pinned at the centre; each subsequent area sits on an expanding ring.
 */
function GenericReachRings({ areas }: { areas: string[] }) {
  const [centre, ...rings] = areas;
  const C = 250;
  const step = rings.length ? Math.min(36, 140 / rings.length) : 36;
  return (
    <div className="relative mx-auto w-full max-w-[440px] lg:max-w-[500px]">
      <svg
        viewBox="0 0 500 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Service reach from ${areas.join(' to ')}`}
        className="mx-auto block h-auto w-full select-none"
      >
        {rings.map((area, i) => {
          const r = 56 + (i + 1) * step;
          const angle = (i % 2 === 0 ? -38 : 142) * (Math.PI / 180);
          const x = C + r * Math.cos(angle);
          const y = 220 + r * Math.sin(angle);
          const w = Math.min(200, Math.max(96, area.length * 7.8 + 34));
          const outer = i >= rings.length - 2;
          let lx = i % 2 === 0 ? x + 10 : x - w - 10;
          if (lx + w > 492) lx = x - w - 10;
          if (lx < 8) lx = x + 10;
          return (
            <g key={area}>
              <circle
                cx={C}
                cy={220}
                r={r}
                stroke="#0753F6"
                strokeOpacity={Math.max(0.16, 0.42 - i * 0.06)}
                strokeWidth="1.2"
                strokeDasharray={outer ? '4 5' : undefined}
              />
              <circle cx={x} cy={y} r="4.5" fill="#FFFFFF" stroke="#0753F6" strokeWidth="2" />
              <rect x={lx} y={y - 16} width={w} height="32" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
              <text x={lx + w / 2} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#05044A">
                {area}
              </text>
            </g>
          );
        })}
        <circle cx={C} cy={220} r="46" fill="#0753F6" fillOpacity="0.08" />
        <circle cx={C} cy={220} r="24" fill="#05044A" />
        <path d={`M${C} ${220 + 10}c-5-6-8.5-10-8.5-14.5a8.5 8.5 0 1 1 17 0c0 4.5-3.5 8.5-8.5 14.5z`} fill="#1AB728" />
        <circle cx={C} cy={215.5} r="3" fill="#05044A" />
        {centre && (
          <g>
            <rect x={C - Math.max(80, centre.length * 8 + 28) / 2} y={254} width={Math.max(80, centre.length * 8 + 28)} height="28" rx="14" fill="#0753F6" />
            <text x={C} y={272.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              {centre}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Location band: copy on the left, dynamic service-reach visual + centered address card on the right.
 * Uses the Kerala map silhouette when ACF `areas` represents Kochi/Kerala, and automatically falls back to
 * `GenericReachRings` for any other service geography.
 */
export default function LocationBand({ section, headingId }: { section: LocationBandSection; headingId: string }) {
  const { settings, body, address, areas } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const paragraphs = body.kind === 'paragraphs' ? body.paragraphs : null;
  const lowerAreas = areas.map((a) => a.toLowerCase());
  const isKeralaAreas = lowerAreas.includes('kochi') && lowerAreas.includes('kerala');
  const isWordPressLocation = settings.id === 'wordpress-developers-kochi-kerala';

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      className="relative overflow-hidden !bg-[#F5F8FF] py-10 md:py-14"
    >
      {/* Subtle decorative blue/green corner washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.16)_0%,rgba(7,83,246,0.08)_55%,transparent_75%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.14)_0%,rgba(7,83,246,0.1)_55%,transparent_75%)] blur-2xl"
      />

      {settings.id === 'local-to-global' ? (
        // Brochure & Flyer Design: full-width heading row (one or two lines), then copy (left) and the reach map (right).
        // From lg both columns stretch to the same height; the map is drawn at the copy's full height with its width
        // from the drawing's aspect ratio (never cropped or distorted), so the map's top and bottom match the copy's.
        <>
          <header className="w-full max-w-none text-left">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-[1.5px] w-16 bg-gradient-to-r from-[#1AB728]/70 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
          </header>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:mt-7 lg:grid-cols-12 lg:items-stretch lg:gap-10">
            <div className="lg:col-span-6 xl:col-span-5">
              {paragraphs ? (
                <div className="space-y-4">
                  {paragraphs.map((paragraph, i) => {
                    const Icon = PARAGRAPH_ICONS[i % PARAGRAPH_ICONS.length];
                    return (
                      <div key={i} className="flex items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0753F6]/[0.08] text-[#0753F6]"
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                        <p className="text-[15px] leading-[1.68] text-[#444444]">
                          {paragraph}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <RichTextBlock text={body} tone={tone} />
              )}

              {settings.cta && (
                <div className="mt-6">
                  <CtaLink link={settings.cta} tone={tone} />
                </div>
              )}
            </div>

            {areas.length > 0 && (
              <div className="relative flex flex-col items-center lg:col-span-6 xl:col-span-7">
                {isKeralaAreas ? <KeralaReachMap areas={areas} fillHeight={!address} /> : <GenericReachRings areas={areas} />}
                {address && (
                  <address className="mt-3 inline-flex max-w-full items-center gap-3.5 rounded-2xl border border-[#1AB728]/20 bg-[linear-gradient(90deg,#FFFFFF_0%,#F1FBF3_100%)] px-4 py-2.5 not-italic shadow-[0_10px_28px_-18px_rgba(5,4,74,0.22)] sm:rounded-full sm:pr-6">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#05044A] text-[#1AB728]"
                    >
                      <MapPin className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span className="text-[14.5px] font-bold leading-snug text-[#05044A] sm:text-[15px]">
                      {address}
                    </span>
                  </address>
                )}
              </div>
            )}
          </div>
        </>
      ) : settings.id === 'website-design-kochi-kerala' ? (
        <>
          <header className="w-full max-w-none text-left">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-[1.5px] w-16 bg-gradient-to-r from-[#1AB728]/70 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading.replace(/\s+([^\s]+)\s+([^\s]+)$/, ' $1\u00A0$2')}
                </span>
              </h2>
            )}
          </header>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:mt-7 lg:grid-cols-12 lg:items-stretch lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6">
              {paragraphs ? (
                <div className="space-y-4">
                  {paragraphs.map((paragraph, i) => {
                    const Icon = PARAGRAPH_ICONS[i % PARAGRAPH_ICONS.length];
                    return (
                      <div key={i} className="flex items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0753F6]/[0.08] text-[#0753F6]"
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                        <p className="text-[15px] leading-[1.68] text-[#444444]">
                          {paragraph}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <RichTextBlock text={body} tone={tone} />
              )}

              {settings.cta && (
                <div className="mt-6">
                  <CtaLink link={settings.cta} tone={tone} />
                </div>
              )}
            </div>

            {(areas.length > 0 || address) && (
              <div className="flex flex-col items-center justify-between lg:col-span-6">
                {areas.length > 0 && (
                  isKeralaAreas ? <KeralaReachMap areas={areas} compact /> : <GenericReachRings areas={areas} />
                )}
                {address && (
                  <address className="mt-2 inline-flex max-w-full items-center gap-3.5 rounded-2xl border border-[#1AB728]/20 bg-[linear-gradient(90deg,#FFFFFF_0%,#F1FBF3_100%)] px-4 py-2.5 not-italic shadow-[0_10px_28px_-18px_rgba(5,4,74,0.22)] sm:rounded-full sm:pr-6">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#05044A] text-[#1AB728]"
                    >
                      <MapPin className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span className="text-[14.5px] font-bold leading-snug text-[#05044A] sm:text-[15px]">
                      {address}
                    </span>
                  </address>
                )}
              </div>
            )}
          </div>
        </>
      ) : settings.id === 'website-development-kochi-kerala' || settings.id === 'shopify-location' ? (
        <>
          <header className="w-full max-w-none text-left">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-[1.5px] w-16 bg-gradient-to-r from-[#1AB728]/70 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
          </header>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:mt-7 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="lg:col-span-6">
              {paragraphs ? (
                <div className="space-y-4">
                  {paragraphs.map((paragraph, i) => {
                    const Icon = PARAGRAPH_ICONS[i % PARAGRAPH_ICONS.length];
                    return (
                      <div key={i} className="flex items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0753F6]/[0.08] text-[#0753F6]"
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                        <p className="text-[15px] leading-[1.68] text-[#444444]">
                          {paragraph}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <RichTextBlock text={body} tone={tone} />
              )}

              {settings.cta && (
                <div className="mt-6">
                  <CtaLink link={settings.cta} tone={tone} />
                </div>
              )}
            </div>

            {(areas.length > 0 || address) && (
              <div className="flex flex-col items-center lg:col-span-6">
                {areas.length > 0 && (
                  isKeralaAreas ? <KeralaReachMap areas={areas} fitLabels /> : <GenericReachRings areas={areas} />
                )}
                {address && (
                  <address className="mt-3 inline-flex max-w-full items-center gap-3.5 rounded-2xl border border-[#1AB728]/20 bg-[linear-gradient(90deg,#FFFFFF_0%,#F1FBF3_100%)] px-4 py-2.5 not-italic shadow-[0_10px_28px_-18px_rgba(5,4,74,0.22)] sm:rounded-full sm:pr-6">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#05044A] text-[#1AB728]"
                    >
                      <MapPin className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span className="text-[14.5px] font-bold leading-snug text-[#05044A] sm:text-[15px]">
                      {address}
                    </span>
                  </address>
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        <div
          className={
            isWordPressLocation
              ? 'grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10'
              : 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10'
          }
        >
          {/* Left Column: Eyebrow, Heading, Paragraphs with Icons */}
          <div className="lg:col-span-6">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone="light" className="!mb-0">
                  {settings.eyebrow}
                </Eyebrow>
                <span
                  aria-hidden="true"
                  className="hidden h-[1.5px] w-16 bg-gradient-to-r from-[#1AB728]/70 to-transparent sm:inline-block"
                />
              </div>
            )}

            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}

            {paragraphs ? (
              <div className="mt-5 space-y-4">
                {paragraphs.map((paragraph, i) => {
                  const Icon = PARAGRAPH_ICONS[i % PARAGRAPH_ICONS.length];
                  return (
                    <div key={i} className="flex items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0753F6]/[0.08] text-[#0753F6]"
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                      </span>
                      <p className="text-[15px] leading-[1.68] text-[#444444]">
                        {paragraph}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <RichTextBlock text={body} tone={tone} className="mt-5" />
            )}

            {settings.cta && (
              <div className="mt-6">
                <CtaLink link={settings.cta} tone={tone} />
              </div>
            )}
          </div>

          {/* Right Column: Dynamic Service Reach Visual + Centered Office Address Card */}
          {(areas.length > 0 || address) && (
            <div
              className={
                isWordPressLocation
                  ? 'flex flex-col items-center justify-between lg:col-span-6'
                  : 'flex flex-col items-center lg:col-span-6'
              }
            >
              {areas.length > 0 && (
                isKeralaAreas ? (
                  <KeralaReachMap areas={areas} fitLabels={isWordPressLocation} />
                ) : (
                  <GenericReachRings areas={areas} />
                )
              )}
              {address && (
                <address className="mt-3 inline-flex max-w-full items-center gap-3.5 rounded-2xl border border-[#1AB728]/20 bg-[linear-gradient(90deg,#FFFFFF_0%,#F1FBF3_100%)] px-4 py-2.5 not-italic shadow-[0_10px_28px_-18px_rgba(5,4,74,0.22)] sm:rounded-full sm:pr-6">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#05044A] text-[#1AB728]"
                  >
                    <MapPin className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="text-[14.5px] font-bold leading-snug text-[#05044A] sm:text-[15px]">
                    {address}
                  </span>
                </address>
              )}
            </div>
          )}
        </div>
      )}
    </SectionShell>
  );
}
