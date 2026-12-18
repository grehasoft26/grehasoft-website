import {
  Activity,
  BadgeCheck,
  Code2,
  DatabaseBackup,
  FileText,
  Handshake,
  Layers,
  Link2,
  Monitor,
  Palette,
  Rocket,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TextBandSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
import CtaLink from '../CtaLink';
import { getIcon, RichTextBlock, Visual } from '../parts';
import { sanitizeRichTextHtml } from '@/lib/service-sections/sanitize';

const CARD_LIST_IDS = new Set(['cloud-local-expertise', 'cloud-consulting', 'backend-integrations']);
/** Card lists drawn as white cards whose text alternates brand green and blue (no marker dot). */
const WHITE_CARD_LIST_IDS = new Set(['backend-integrations']);
const WHITE_CARD_TEXT = ['text-[#1AB728]', 'text-[#0753F6]'];

/**
 * Sections whose "<strong>Title:</strong> description" bullet list becomes feature cards: one outline icon per
 * point (in list order), the bold lead-in as the card title (trailing colon dropped) and the rest as the description.
 * Dark (`navy`) sections keep the `#0B0A5C` cards; light (`white` / `tint`) sections use compact white feature cards.
 */
const FEATURE_CARD_ICONS: Record<string, readonly (LucideIcon | string)[]> = {
  'cloud-business-value': [SlidersHorizontal, TrendingUp, Activity, ShieldCheck, DatabaseBackup, Wallet],
  'api-requirements': ['ClipboardList', 'Plug', 'ArrowRightLeft', 'ShieldCheck', 'RefreshCw', 'Wrench'],
  'frontend-strategy': ['Compass', 'LayoutGrid', 'Gauge', 'Accessibility', 'CheckCircle2'],
};
const FEATURE_CARD_SLOTS_5 = [
  'lg:col-span-2 lg:col-start-1',
  'lg:col-span-2 lg:col-start-3',
  'lg:col-span-2 lg:col-start-5',
  'lg:col-span-2 lg:col-start-2',
  'lg:col-span-2 lg:col-start-4',
] as const;
/** Blue and green accents in turn: card border and icon tile. */
const FEATURE_CARD_ACCENTS = [
  { border: 'border-[#0753F6]/30', tile: 'bg-[#0753F6]/15 text-[#5B9BFF]' },
  { border: 'border-[#1AB728]/30', tile: 'bg-[#1AB728]/15 text-[#1AB728]' },
];
/** Light blue, light green and off-white cards in turn, each with a matching subtle border and marker dot. */
const CARD_LIST_STYLES = [
  { card: 'border-[#0753F6]/[0.12] bg-[#EEF4FF]', dot: 'bg-[#0753F6]' },
  { card: 'border-[#1AB728]/20 bg-[#EEFAF1]', dot: 'bg-[#1AB728]' },
  { card: 'border-dark/[0.08] bg-[#FCFCFA]', dot: 'bg-[#05044A]/70' },
];

const DARK_HEADING_GRADIENT = {
  backgroundImage: 'linear-gradient(90deg, #1E7BFF 0%, #0753F6 32%, #02A8FA 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

const WORKFLOW_STEPS = [
  { label: 'UI/UX Design', Icon: Monitor },
  { label: 'Development', Icon: Code2 },
  { label: 'Integration', Icon: Layers },
  { label: 'Deployment', Icon: Rocket },
] as const;

/** Built-in visual for the `design-development` illustration key only. */
function DesignDevelopmentVisual({ label, compact = false }: { label?: string; compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? 'relative mx-auto w-full max-w-[360px] md:max-w-[420px] lg:max-w-[480px]'
          : 'relative mx-auto w-full max-w-[360px] md:max-w-[420px] lg:max-w-[520px]'
      }
    >
      <svg
        viewBox="0 0 540 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={label || 'Website design and web development working together'}
        className={
          compact
            ? 'mx-auto h-auto w-full max-w-[300px] select-none drop-shadow-[0_18px_40px_rgba(2,10,40,0.65)] md:max-w-[350px] lg:max-w-[400px]'
            : 'h-auto w-full select-none drop-shadow-[0_18px_40px_rgba(2,10,40,0.65)]'
        }
      >
        <defs>
          <radialGradient id="dd-ambient-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0753F6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0753F6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dd-ambient-green" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1AB728" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1AB728" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dd-orbit-back" x1="120" y1="60" x2="495" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1AB728" stopOpacity="0.1" />
            <stop offset="35%" stopColor="#1AB728" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#02A8FA" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0753F6" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="dd-orbit-front" x1="255" y1="295" x2="505" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1AB728" stopOpacity="0.1" />
            <stop offset="35%" stopColor="#1AB728" stopOpacity="1" />
            <stop offset="72%" stopColor="#02A8FA" stopOpacity="1" />
            <stop offset="100%" stopColor="#0753F6" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="dd-dev-bg" x1="225" y1="32" x2="485" y2="258" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B1B4A" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#040B29" stopOpacity="0.94" />
          </linearGradient>
          <linearGradient id="dd-dev-border" x1="225" y1="32" x2="490" y2="258" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#1D4ED8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#02A8FA" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id="dd-design-bg" x1="42" y1="86" x2="296" y2="306" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EBF2FF" />
          </linearGradient>
          <linearGradient id="dd-design-bar" x1="42" y1="86" x2="296" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>
          <linearGradient id="dd-img-bg" x1="62" y1="154" x2="178" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DBEAFE" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
          <linearGradient id="dd-sync-bg" x1="262" y1="170" x2="320" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1AB728" />
            <stop offset="58%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0753F6" />
          </linearGradient>
          <filter id="dd-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="dd-soft-shadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#020617" floodOpacity="0.55" />
          </filter>
        </defs>

        <ellipse cx="295" cy="175" rx="195" ry="125" fill="url(#dd-ambient-blue)" />
        <ellipse cx="365" cy="215" rx="135" ry="85" fill="url(#dd-ambient-green)" />

        <path
          d="M 118 118 C 165 44, 340 28, 468 96"
          stroke="url(#dd-orbit-back)"
          strokeWidth="4.5"
          strokeLinecap="round"
          filter="url(#dd-glow)"
        />
        <circle cx="212" cy="64" r="4" fill="#86EFAC" filter="url(#dd-glow)" />

        <g transform="rotate(3.5 358 148)" filter="url(#dd-soft-shadow)">
          <rect
            x="228"
            y="34"
            width="256"
            height="218"
            rx="16"
            fill="url(#dd-dev-bg)"
            stroke="url(#dd-dev-border)"
            strokeWidth="1.6"
          />
          <path
            d="M 229 50 C 229 41.7 235.7 35 244 35 H 468 C 476.3 35 483 41.7 483 50 V 62 H 229 V 50 Z"
            fill="#1D4ED8"
            fillOpacity="0.28"
          />
          <circle cx="246" cy="48.5" r="3" fill="#93C5FD" fillOpacity="0.8" />
          <circle cx="258" cy="48.5" r="3" fill="#93C5FD" fillOpacity="0.55" />
          <circle cx="270" cy="48.5" r="3" fill="#93C5FD" fillOpacity="0.35" />

          <text x="252" y="92" fill="#38BDF8" fontSize="15" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            &lt;/&gt;
          </text>
          <text x="290" y="92" fill="#FFFFFF" fontSize="15.5" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif">
            Development
          </text>

          <rect x="252" y="114" width="22" height="5.5" rx="2.75" fill="#3B82F6" fillOpacity="0.7" />
          <rect x="282" y="114" width="46" height="5.5" rx="2.75" fill="#38BDF8" />
          <rect x="336" y="114" width="62" height="5.5" rx="2.75" fill="#4ADE80" fillOpacity="0.9" />

          <rect x="268" y="130" width="18" height="5.5" rx="2.75" fill="#64748B" />
          <rect x="294" y="130" width="52" height="5.5" rx="2.75" fill="#60A5FA" />
          <rect x="354" y="130" width="84" height="5.5" rx="2.75" fill="#1AB728" />

          <rect x="282" y="146" width="38" height="5.5" rx="2.75" fill="#3B82F6" />
          <rect x="328" y="146" width="70" height="5.5" rx="2.75" fill="#93C5FD" fillOpacity="0.65" />

          <rect x="282" y="162" width="26" height="5.5" rx="2.75" fill="#60A5FA" />
          <rect x="316" y="162" width="58" height="5.5" rx="2.75" fill="#4ADE80" />
          <rect x="382" y="162" width="44" height="5.5" rx="2.75" fill="#38BDF8" fillOpacity="0.75" />

          <rect x="268" y="178" width="48" height="5.5" rx="2.75" fill="#3B82F6" fillOpacity="0.8" />
          <rect x="324" y="178" width="92" height="5.5" rx="2.75" fill="#1AB728" fillOpacity="0.85" />

          <rect x="268" y="194" width="34" height="5.5" rx="2.75" fill="#64748B" />
          <rect x="310" y="194" width="64" height="5.5" rx="2.75" fill="#60A5FA" fillOpacity="0.85" />
          <rect x="382" y="194" width="48" height="5.5" rx="2.75" fill="#4ADE80" fillOpacity="0.8" />

          <rect x="252" y="210" width="54" height="5.5" rx="2.75" fill="#38BDF8" fillOpacity="0.7" />
          <rect x="314" y="210" width="32" height="5.5" rx="2.75" fill="#64748B" />

          <rect x="252" y="226" width="38" height="5.5" rx="2.75" fill="#475569" />
          <rect x="298" y="226" width="46" height="5.5" rx="2.75" fill="#3B82F6" fillOpacity="0.6" />
        </g>

        <path
          d="M 476 112 C 522 162, 472 268, 250 288"
          stroke="url(#dd-orbit-front)"
          strokeWidth="5"
          strokeLinecap="round"
          filter="url(#dd-glow)"
        />
        <circle cx="484" cy="186" r="4.5" fill="#38BDF8" filter="url(#dd-glow)" />
        <circle cx="386" cy="264" r="4" fill="#4ADE80" filter="url(#dd-glow)" />

        <g transform="rotate(6.5 168 196)" filter="url(#dd-soft-shadow)">
          <rect
            x="44"
            y="84"
            width="244"
            height="220"
            rx="16"
            fill="url(#dd-design-bg)"
            stroke="#93C5FD"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <path
            d="M 44 100 C 44 91.2 51.2 84 60 84 H 272 C 280.8 84 288 91.2 288 100 V 112 H 44 V 100 Z"
            fill="url(#dd-design-bar)"
          />
          <circle cx="62" cy="98" r="3.2" fill="#FFFFFF" fillOpacity="0.92" />
          <circle cx="74" cy="98" r="3.2" fill="#FFFFFF" fillOpacity="0.68" />
          <circle cx="86" cy="98" r="3.2" fill="#FFFFFF" fillOpacity="0.45" />

          <g transform="translate(64 126)">
            <path
              d="M 10.5 1.5 L 15.5 6.5 L 7 15 L 1 16 L 2 10 L 10.5 1.5 Z"
              stroke="#0753F6"
              strokeWidth="1.8"
              strokeLinejoin="round"
              fill="#DBEAFE"
            />
            <circle cx="8.5" cy="8.5" r="1.2" fill="#0753F6" />
          </g>
          <text x="90" y="140" fill="#05044A" fontSize="16" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif">
            Design
          </text>

          <rect x="64" y="156" width="104" height="78" rx="10" fill="url(#dd-img-bg)" />
          <circle cx="144" cy="176" r="7.5" fill="#60A5FA" />
          <path d="M 70 226 L 102 192 L 128 216 L 146 198 L 164 226 Z" fill="#60A5FA" fillOpacity="0.72" />
          <path d="M 104 226 L 134 196 L 164 226 Z" fill="#3B82F6" fillOpacity="0.8" />

          <rect x="64" y="248" width="26" height="26" rx="6" fill="#0753F6" />
          <rect x="98" y="248" width="26" height="26" rx="6" fill="#1AB728" />
          <rect x="132" y="248" width="36" height="26" rx="6" fill="#CBD5E1" />

          <rect x="184" y="160" width="80" height="7" rx="3.5" fill="#CBD5E1" />
          <rect x="184" y="175" width="66" height="7" rx="3.5" fill="#CBD5E1" />
          <rect x="184" y="190" width="74" height="7" rx="3.5" fill="#CBD5E1" />

          <text x="184" y="242" fill="#1E3A8A" fontSize="34" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif">
            Aa
          </text>

          <rect x="184" y="256" width="76" height="6" rx="3" fill="#CBD5E1" />
          <rect x="184" y="269" width="54" height="6" rx="3" fill="#CBD5E1" />
        </g>

        <g filter="url(#dd-soft-shadow)">
          <circle cx="290" cy="200" r="32" fill="url(#dd-sync-bg)" stroke="#E0F2FE" strokeWidth="2.5" />
          <path
            d="M 277 197 A 13 13 0 0 1 299 191"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M 299 185 L 301.5 192.5 L 293.5 193" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path
            d="M 303 203 A 13 13 0 0 1 281 209"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M 281 215 L 278.5 207.5 L 286.5 207" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>

      <ol
        aria-label="Design to deployment workflow"
        className={
          compact
            ? 'mt-2 grid grid-cols-2 gap-x-4 gap-y-4 sm:mt-3 sm:grid-cols-4 sm:gap-2'
            : 'mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:mt-7 sm:grid-cols-4 sm:gap-2'
        }
      >
        {WORKFLOW_STEPS.map(({ label: stepLabel, Icon }, index) => (
          <li key={stepLabel} className="relative flex flex-col items-center text-center">
            {index < WORKFLOW_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none hidden sm:block sm:absolute sm:left-[calc(50%+28px)] sm:top-[22px] sm:w-[calc(100%-48px)] sm:h-px bg-gradient-to-r from-[#38BDF8]/55 via-[#0753F6]/50 to-[#38BDF8]/55"
              />
            )}
            <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-[#3B82F6]/40 bg-[#0A1845]/90 text-[#93C5FD] shadow-[0_0_18px_rgba(7,83,246,0.28)]">
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.85} />
            </span>
            <span className="mt-2.5 text-xs font-medium leading-snug text-white/90 md:text-[13px]">
              {stepLabel}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Google Business Profile intro: full-width heading, two paragraphs beside the image from 1280px, third below. */
const GBP_VISIBILITY_SECTION_ID = 'gbp-visibility';

const BRAND_IMPRESSION_ICONS: readonly LucideIcon[] = [
  Palette,
  SearchCheck,
  Handshake,
  BadgeCheck,
  Link2,
  Layers,
  FileText,
];

interface HorizontalIconListConfig {
  icons: readonly string[];
  gridClassName: string;
}

const HORIZONTAL_ICON_LIST_CONFIGS: Record<string, HorizontalIconListConfig> = {
  'sem-cost': {
    icons: [
      'BarChart3',
      'Search',
      'Users',
      'MapPin',
      'Package',
      'Layers',
      'Target',
      'Wallet',
      'LayoutTemplate',
      'LineChart',
    ],
    gridClassName: 'xl:grid-cols-5',
  },
  'crm-suitability': {
    icons: ['Workflow', 'Database', 'Plug', 'BarChart3', 'ShieldCheck', 'Layers'],
    gridClassName: 'lg:grid-cols-3',
  },
  'ios-business-value': {
    icons: ['Smartphone', 'Users', 'Workflow', 'Link2', 'Award', 'LineChart'],
    gridClassName: 'lg:grid-cols-3',
  },
  'api-efficiency': {
    icons: ['RefreshCw', 'CheckCircle2', 'Workflow', 'Database', 'Eye', 'Plug'],
    gridClassName: 'lg:grid-cols-3',
  },
};

function HorizontalIconListSection({
  section,
  headingId,
  config,
  leadHtml,
  conclusionHtml,
  cards,
}: {
  section: TextBandSection;
  headingId: string;
  config: HorizontalIconListConfig;
  leadHtml: string;
  conclusionHtml: string;
  cards: { Icon: LucideIcon; bulletHtml: string }[];
}) {
  const { settings } = section;
  const dark = settings.background === 'navy';
  const tone = dark ? 'dark' : 'light';

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      guides={false}
      className="!py-10 md:!py-14"
    >
      <header className="w-full max-w-none text-left">
        {settings.eyebrow && (
          <div className="mb-3 flex items-center gap-3">
            <Eyebrow tone={tone} className="!mb-0">
              {settings.eyebrow}
            </Eyebrow>
            <span
              aria-hidden="true"
              className="hidden h-px w-16 bg-gradient-to-r from-[#1AB728]/55 to-transparent sm:inline-block"
            />
          </div>
        )}
        <SectionHeading
          id={headingId}
          tone={tone}
          className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
        >
          {settings.heading}
        </SectionHeading>
        {settings.intro && (
          <p
            className={`mt-4 w-full max-w-none text-left text-base font-medium leading-relaxed md:text-lg ${
              dark ? 'text-white/90' : 'text-[#05044A]'
            }`}
          >
            {settings.intro}
          </p>
        )}
        {leadHtml && (
          <div
            className={`mt-4 w-full max-w-none space-y-2 text-left text-[15.5px] leading-[1.68] md:text-base ${
              dark
                ? 'text-white/80 [&_a]:font-semibold [&_a]:text-[#7DD3FC] [&_a]:underline [&_a]:decoration-[#7DD3FC]/50 [&_a]:underline-offset-4 [&_a:hover]:text-white [&_p:first-child]:font-medium [&_p:first-child]:text-white [&_p:last-child]:font-semibold [&_p:last-child]:text-white'
                : 'text-[#444444] [&_a]:font-semibold [&_a]:text-[#0753F6] [&_a]:underline [&_a]:decoration-[#0753F6]/40 [&_a]:underline-offset-4 [&_a:hover]:text-[#05044A] [&_p:first-child]:font-medium [&_p:first-child]:text-[#05044A] [&_p:last-child]:font-semibold [&_p:last-child]:text-[#05044A]'
            }`}
            dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(leadHtml) }}
          />
        )}
      </header>

      <ul className={`mt-5 grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 ${config.gridClassName}`}>
        {cards.map(({ Icon, bulletHtml }, i) => {
          const isGreen = i % 2 === 1;
          const tileClass = dark
            ? isGreen
              ? 'border-[#1AB728]/35 bg-[#1AB728]/18 text-[#1AB728]'
              : 'border-[#0753F6]/40 bg-[#0753F6]/20 text-[#5B9BFF]'
            : isGreen
              ? 'border-[#1AB728]/20 bg-[#1AB728]/[0.10] text-[#1AB728]'
              : 'border-[#0753F6]/15 bg-[#0753F6]/[0.08] text-[#0753F6]';
          return (
            <li
              key={i}
              className={`group flex h-full items-center gap-2.5 rounded-[14px] border px-3.5 py-3 transition-[border-color,box-shadow,transform,background-color] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-3 sm:px-4 sm:py-3.5 ${
                dark
                  ? 'border-white/12 bg-white/[0.06] shadow-[0_10px_24px_-18px_rgba(0,0,0,0.45)] hover:border-[#02A8FA]/45 hover:bg-white/[0.09]'
                  : 'border-[#05044A]/[0.09] bg-white shadow-[0_6px_18px_-14px_rgba(5,4,74,0.16)] hover:border-[#0753F6]/35 hover:shadow-[0_12px_24px_-16px_rgba(7,83,246,0.2)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${tileClass}`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.85} />
              </span>
              <p
                className={`min-w-0 flex-1 text-left text-[16px] font-semibold leading-[1.35] ${
                  dark ? 'text-white' : 'text-[#05044A]'
                }`}
                dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(bulletHtml) }}
              />
            </li>
          );
        })}
      </ul>

      {conclusionHtml && (
        <div
          className={`mt-6 rounded-[16px] border border-l-4 px-5 py-4 md:mt-7 md:px-6 md:py-5 ${
            dark
              ? 'border-white/12 border-l-[#1AB728] bg-white/[0.05]'
              : 'border-[#0753F6]/15 border-l-[#0753F6] bg-white shadow-[0_8px_24px_-20px_rgba(5,4,74,0.16)]'
          }`}
        >
          <div
            className={`space-y-2.5 text-left text-[15px] leading-[1.7] md:text-[15.5px] ${
              dark
                ? 'text-white/85 [&_a]:font-semibold [&_a]:text-[#7DD3FC] [&_a]:underline [&_a]:decoration-[#7DD3FC]/50 [&_a]:underline-offset-4 [&_a:hover]:text-white [&_p:first-child]:font-medium [&_p:first-child]:text-white'
                : 'text-[#444444] [&_a]:font-semibold [&_a]:text-[#0753F6] [&_a]:underline [&_a]:decoration-[#0753F6]/40 [&_a]:underline-offset-4 [&_a:hover]:text-[#05044A] [&_p:first-child]:font-semibold [&_p:first-child]:text-[#05044A] [&_p:last-child]:font-medium [&_p:last-child]:text-[#05044A]'
            }`}
            dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(conclusionHtml) }}
          />
        </div>
      )}

      {(settings.cta || settings.ctaSecondary) && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <CtaLink link={settings.cta} tone={tone} />
          <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
        </div>
      )}
    </SectionShell>
  );
}

/**
 * Long-form prose with a CTA. `split` with a visual renders a balanced two-column layout respecting
 * `settings.background` (`navy`, `tint`, or `white`), rendering `<Visual visual={visual} />` for uploaded ACF images
 * and illustrations, or `DesignDevelopmentVisual` when the `design-development` illustration is explicitly requested.
 * `centred`: one readable column.
 */
export default function TextBand({ section, headingId }: { section: TextBandSection; headingId: string }) {
  const { settings, body, visual, variant = 'split' } = section;
  const dark = settings.background === 'navy';
  const tone = dark ? 'dark' : 'light';
  const ctas = (settings.cta || settings.ctaSecondary) && (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
      <CtaLink link={settings.cta} tone={tone} />
      <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
    </div>
  );

  // `cta-card` (opt-in): image-free CTA card. White rounded card with soft, oversized blue/green corner washes, the
  // eyebrow, a blue gradient headline (one line on desktop when it fits; longer headings wrap evenly), the body
  // paragraphs and the section's CTA buttons. All content and links come from the section's own data.
  if (variant === 'cta-card') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} guides={false} className="!py-10 md:!py-14">
        <div className="relative isolate overflow-hidden rounded-[28px] border border-[#0753F6]/10 bg-white px-6 py-10 shadow-[0_24px_60px_-34px_rgba(5,4,74,0.28)] sm:px-10 md:px-10 md:py-14 lg:px-14 xl:px-16">
          {/* Subtle oversized gradient washes (decorative) */}
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-[28rem] rounded-full bg-[radial-gradient(closest-side,rgba(7,83,246,0.22),rgba(234,243,255,0.6)_55%,transparent)] blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-16 -z-10 h-80 w-[26rem] rounded-full bg-[radial-gradient(closest-side,rgba(26,183,40,0.2),rgba(234,248,238,0.7)_55%,transparent)] blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 -z-10 h-64 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(7,83,246,0.14),rgba(234,243,255,0.6)_60%,transparent)] blur-2xl" />

          <Eyebrow tone="light">{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS.replace(' text-balance', '')} w-full max-w-none [text-wrap:balance] md:!text-[1.8rem] lg:!text-[2.2rem] xl:!text-[2.5rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
          {settings.intro && <p className="mt-4 max-w-4xl text-base leading-relaxed text-[#444444] md:text-lg">{settings.intro}</p>}
          <RichTextBlock text={body} tone="light" className="mt-5 max-w-4xl !text-base !leading-relaxed !text-[#444444] md:!text-lg" />
          {(settings.cta || settings.ctaSecondary) && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CtaLink link={settings.cta} tone="light" />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone="light" />
            </div>
          )}
        </div>
      </SectionShell>
    );
  }

  if (variant === 'centred') {
    if (
      (settings.id === 'why-businesses-use-wordpress' || settings.id === 'seo-approach-different') &&
      body.kind === 'paragraphs' &&
      body.paragraphs.length === 2
    ) {
      return (
        <SectionShell
          id={settings.id}
          background={settings.background}
          labelledBy={headingId}
          guides={false}
          className="!py-10 md:!py-14"
        >
          <header className="mb-6 w-full max-w-none md:mb-7">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
          </header>
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 md:gap-8 lg:gap-12">
            {body.paragraphs.map((paragraph, i) => (
              <p
                key={i}
                className={`text-[15.5px] leading-[1.72] md:text-base ${
                  dark ? 'text-white/75' : 'text-text-gray'
                }`}
              >
                {paragraph}
              </p>
            ))}
          </div>
          {ctas}
        </SectionShell>
      );
    }

    // Brochure & Flyer Design "Design Strategy": full content width and left-aligned (no centred 3xl column or 2xl
    // heading cap; heading on one or two lines). Its paragraphs are shown in consecutive pairs (1+2, 3+4), each pair
    // joined with a space; wording unchanged. Same eyebrow, heading, body text styles and CTA as the default band.
    if (settings.id === 'design-strategy' && body.kind === 'paragraphs') {
      const pairs: string[] = [];
      for (let i = 0; i < body.paragraphs.length; i += 2) {
        pairs.push(body.paragraphs.slice(i, i + 2).map((p) => p.trim()).filter(Boolean).join(' '));
      }
      return (
        <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} guides={false}>
          <div className="w-full text-left">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
              {settings.heading}
            </SectionHeading>
            {settings.intro && (
              <p className={`mt-4 text-base leading-relaxed md:text-lg ${dark ? 'text-white/70' : 'text-text-gray'}`}>{settings.intro}</p>
            )}
            <RichTextBlock text={{ kind: 'paragraphs', paragraphs: pairs }} tone={tone} className="mt-6 w-full max-w-none" />
            {ctas}
          </div>
        </SectionShell>
      );
    }

    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} guides={false}>
        <div className="mx-auto max-w-3xl">
          <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} />
          <RichTextBlock text={body} tone={tone} className="mt-6" />
          {ctas}
        </div>
      </SectionShell>
    );
  }

  if (visual) {
    const isDesignDevIllustration =
      visual.kind === 'illustration' && visual.name === 'design-development';

    const combinedParagraphs =
      body.kind === 'paragraphs'
        ? (() => {
            const all = [settings.intro, ...body.paragraphs].filter((p): p is string => Boolean(p));
            if (isDesignDevIllustration && all.length === 4) {
              return [`${all[0]} ${all[1]}`, `${all[2]} ${all[3]}`];
            }
            return all;
          })()
        : null;

    // Google Business Profile intro (`gbp-visibility`): eyebrow and heading across the full width; from 1280px the first
    // two paragraphs sit left of the WordPress visual (both vertically centred, the 16:9 image filling its column) with
    // the third paragraph full width below the row. Below 1280px everything stacks: heading, all paragraphs, then the
    // full-width image. DOM order (lead, rest, visual) gives the stacked order; grid areas place them from xl.
    if (settings.id === GBP_VISIBILITY_SECTION_ID && combinedParagraphs && combinedParagraphs.length >= 3) {
      const paragraphClass = `space-y-4 text-[15px] leading-[1.7] md:text-base ${dark ? 'text-white/80' : 'text-text-gray'}`;
      return (
        <SectionShell
          id={settings.id}
          background={settings.background}
          labelledBy={headingId}
          guides={false}
          // Desktop (1280px+) top padding matches the 56px of the other service-page intro sections; below that unchanged.
          className={dark ? '!bg-[#040B29] py-14 md:py-20 xl:pt-14' : 'py-14 md:py-20 xl:pt-14'}
        >
          <header className="w-full text-left">
            {settings.eyebrow && (
              <div className="mb-3 flex items-center gap-3">
                <Eyebrow tone={tone} className="!mb-0">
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
                className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.875rem] sm:text-[2.125rem] md:text-[2rem] lg:text-[2.375rem] xl:text-[2.5rem]`}
              >
                <span
                  className="box-decoration-slice bg-clip-text text-transparent"
                  style={dark ? DARK_HEADING_GRADIENT : LOGO_GRADIENT_TEXT}
                >
                  {settings.heading}
                </span>
              </h2>
            )}
          </header>

          <div className="mt-5 grid grid-cols-1 gap-y-4 md:mt-6 xl:grid-cols-2 xl:gap-x-12 xl:gap-y-6 xl:[grid-template-areas:'lead_visual'_'rest_rest']">
            <div className={`${paragraphClass} xl:self-center xl:[grid-area:lead]`}>
              {combinedParagraphs.slice(0, 2).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <div className={`${paragraphClass} xl:[grid-area:rest]`}>
              {combinedParagraphs.slice(2).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              {(settings.cta || settings.ctaSecondary) && (
                <div className="!mt-7 flex flex-col items-start gap-3 sm:flex-row">
                  <CtaLink link={settings.cta} tone={tone} />
                  <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
                </div>
              )}
            </div>
            <div className="mt-4 w-full xl:mt-0 xl:self-center xl:[grid-area:visual]">
              <Visual visual={visual} sizes="(max-width: 1279px) 92vw, 584px" />
            </div>
          </div>
        </SectionShell>
      );
    }

    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className={
          dark
            ? '!bg-[#040B29] bg-[radial-gradient(ellipse_at_72%_44%,#0C205E_0%,#050C34_50%,#030721_100%)] py-14 md:py-20'
            : 'py-14 md:py-20'
        }
      >
        {dark && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.28)_0%,rgba(7,83,246,0.16)_52%,transparent_75%)] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-80 rounded-full bg-[radial-gradient(circle,rgba(26,183,40,0.42)_0%,rgba(7,83,246,0.22)_55%,transparent_75%)] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-72 rounded-full bg-[radial-gradient(circle,rgba(7,83,246,0.24)_0%,transparent_70%)] blur-2xl"
            />
          </>
        )}

        {settings.id === 'website-design-and-development' ? (
          <>
            {/* Full-width top header: Eyebrow + Single-line desktop Heading above the two-column row */}
            <header className="w-full text-left">
              {settings.eyebrow && (
                <div className="mb-3 flex items-center gap-3">
                  <Eyebrow tone={tone} className="!mb-0">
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
                  className={`${SECTION_H2_CLASS} w-full max-w-none text-left text-[1.875rem] sm:text-[2.125rem] md:text-[2rem] lg:text-[2.375rem] xl:text-[2.5rem]`}
                >
                  <span
                    className="box-decoration-slice bg-clip-text text-transparent"
                    style={dark ? DARK_HEADING_GRADIENT : LOGO_GRADIENT_TEXT}
                  >
                    {settings.heading}
                  </span>
                </h2>
              )}
            </header>

            {/* Two-column content row: balanced text on the left, compact illustration + raised timeline on the right */}
            <div className="mt-5 grid grid-cols-1 items-center gap-8 md:mt-6 md:grid-cols-12 md:gap-8 lg:gap-12">
              <div className="text-left md:col-span-6 lg:col-span-6">
                {combinedParagraphs ? (
                  <div
                    className={`space-y-4 text-[15px] leading-[1.72] md:text-base ${
                      dark ? 'text-white/80' : 'text-text-gray'
                    }`}
                  >
                    {combinedParagraphs.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                ) : (
                  <>
                    {settings.intro && (
                      <p
                        className={`text-lg font-medium leading-relaxed lg:text-[19px] ${
                          dark ? 'text-white' : 'text-dark'
                        }`}
                      >
                        {settings.intro}
                      </p>
                    )}
                    <RichTextBlock text={body} tone={tone} className={settings.intro ? 'mt-4' : ''} />
                  </>
                )}

                {(settings.cta || settings.ctaSecondary) && (
                  <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row">
                    <CtaLink link={settings.cta} tone={tone} />
                    <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
                  </div>
                )}
              </div>

              <div className="md:col-span-6 lg:col-span-6">
                {isDesignDevIllustration ? (
                  <DesignDevelopmentVisual label={visual.label} compact />
                ) : (
                  <div className="relative mx-auto w-full max-w-[520px]">
                    <Visual visual={visual} sizes="(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 520px" />
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
            {/* Left Column: Eyebrow, Heading, Copy, CTA */}
            <div className="text-left md:col-span-6 lg:col-span-6">
              {settings.eyebrow && (
                <div className="mb-3 flex items-center gap-3">
                  <Eyebrow tone={tone} className="!mb-0">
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
                  className={`${SECTION_H2_CLASS} text-[1.875rem] sm:text-[2.125rem] md:text-[2rem] lg:text-[2.375rem] xl:text-[2.5rem]`}
                >
                  <span
                    className="box-decoration-slice bg-clip-text text-transparent"
                    style={dark ? DARK_HEADING_GRADIENT : LOGO_GRADIENT_TEXT}
                  >
                    {settings.heading}
                  </span>
                </h2>
              )}

              {combinedParagraphs ? (
                <div
                  className={`mt-5 space-y-4 text-[15px] leading-[1.7] md:text-base ${
                    dark ? 'text-white/80' : 'text-text-gray'
                  }`}
                >
                  {combinedParagraphs.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              ) : (
                <>
                  {settings.intro && (
                    <p
                      className={`mt-5 text-lg font-medium leading-relaxed lg:text-[19px] ${
                        dark ? 'text-white' : 'text-dark'
                      }`}
                    >
                      {settings.intro}
                    </p>
                  )}
                  <RichTextBlock text={body} tone={tone} className={settings.intro ? 'mt-4' : 'mt-5'} />
                </>
              )}

              {(settings.cta || settings.ctaSecondary) && (
                <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row">
                  <CtaLink link={settings.cta} tone={tone} />
                  <CtaLink link={settings.ctaSecondary} variant="secondary" tone={tone} />
                </div>
              )}
            </div>

            {/* Right Column: Explicit `design-development` visual or generic shared Visual (ACF image / illustration) */}
            <div className="md:col-span-6 lg:col-span-6">
              {isDesignDevIllustration ? (
                <DesignDevelopmentVisual label={visual.label} />
              ) : (
                <div className="relative mx-auto w-full max-w-[520px]">
                  <Visual visual={visual} sizes="(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 520px" />
                </div>
              )}
            </div>
          </div>
        )}
      </SectionShell>
    );
  }

  if (
    settings.id === 'wordpress-business-value' &&
    body.kind === 'paragraphs' &&
    body.paragraphs.length === 2
  ) {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-10 md:!py-14"
      >
        <header className="mb-6 w-full max-w-none text-left md:mb-7">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none !text-[1.6rem] !leading-[1.16] sm:!text-[1.85rem] md:!text-[2rem] lg:!text-[2.1rem] xl:!text-[2.25rem]`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
        </header>
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 md:gap-8 lg:gap-12">
          {body.paragraphs.map((paragraph, i) => (
            <p
              key={i}
              className={`text-left text-[15.5px] leading-[1.72] md:text-base ${
                dark ? 'text-white/75' : 'text-text-gray'
              }`}
            >
              {paragraph}
            </p>
          ))}
        </div>
        {ctas}
      </SectionShell>
    );
  }

  if (settings.id === 'redesign-performance') {
    // Website Redesign "Performance Optimisation": all body paragraphs shown as one continuous paragraph (joined with a
    // space, wording unchanged), so there is no paragraph spacing; same text styles as before.
    const singleParagraph = (() => {
      if (body?.kind === 'paragraphs') {
        const joined = body.paragraphs.map((p) => p.trim()).filter(Boolean).join(' ');
        return joined ? { kind: 'paragraphs' as const, paragraphs: [joined] } : body;
      }
      if (body?.kind === 'html') {
        const blocks = [...body.html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m[1].trim()).filter(Boolean);
        const rest = body.html.replace(/<p[^>]*>[\s\S]*?<\/p>/gi, '').trim();
        return blocks.length > 1 && !rest ? { kind: 'html' as const, html: `<p>${blocks.join(' ')}</p>` } : body;
      }
      return body;
    })();
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId} guides={false}>
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mt-4 w-full max-w-none text-left text-lg md:text-xl font-medium leading-relaxed ${dark ? 'text-white' : 'text-dark'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <div className="mt-5 w-full max-w-none text-left">
          <RichTextBlock text={singleParagraph} tone={tone} className="w-full max-w-none" />
        </div>
        {ctas}
      </SectionShell>
    );
  }

  if (settings.id === 'gbp-visibility') {
    const rawParagraphs = body?.kind === 'paragraphs' ? body.paragraphs : [];
    const mergedParagraphs =
      rawParagraphs.length > 2
        ? [rawParagraphs[0], rawParagraphs.slice(1).join(' ')]
        : rawParagraphs;

    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-10 md:!py-14"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
          >
            {settings.heading}
          </SectionHeading>
        </header>
        {mergedParagraphs.length > 0 ? (
          <div className="mt-4 w-full max-w-none space-y-4 text-left text-[15.5px] leading-[1.72] text-text-gray md:text-base">
            {mergedParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        ) : (
          <RichTextBlock text={body} tone={tone} className="mt-4 w-full max-w-none text-left" />
        )}
        {ctas}
      </SectionShell>
    );
  }

  if (settings.id === 'gbp-seo-strategy') {
    const mergedBody =
      body?.kind === 'html'
        ? {
            kind: 'html' as const,
            html: `<p>${body.html
              .replace(/<\/p>\s*<p[^>]*>/gi, ' ')
              .replace(/^\s*<p[^>]*>|<\/p>\s*$/gi, '')
              .trim()}</p>`,
          }
        : body?.kind === 'paragraphs'
          ? { kind: 'paragraphs' as const, paragraphs: [body.paragraphs.join(' ')] }
          : body;

    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-10 md:!py-14"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
          >
            {settings.heading}
          </SectionHeading>
        </header>
        <RichTextBlock
          text={mergedBody}
          tone={tone}
          className="mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/40 [&_a]:underline-offset-4 [&_a:hover]:text-dark [&_a:hover]:decoration-dark"
        />
        {ctas}
      </SectionShell>
    );
  }

  if (settings.id === 'why-seo-matters-kochi') {
    const mergedBody = (() => {
      if (body?.kind === 'paragraphs') {
        const paragraphs =
          body.paragraphs.length > 2
            ? [body.paragraphs[0], body.paragraphs.slice(1).join(' ')]
            : body.paragraphs;
        return { kind: 'paragraphs' as const, paragraphs };
      }
      if (body?.kind === 'html') {
        const blocks = [...body.html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
          .map((m) => m[1].trim())
          .filter(Boolean);
        if (blocks.length > 2) {
          return {
            kind: 'html' as const,
            html: `<p>${blocks[0]}</p><p>${blocks.slice(1).join(' ')}</p>`,
          };
        }
      }
      return body;
    })();

    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-10 md:!py-14"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
          >
            {settings.heading}
          </SectionHeading>
        </header>
        <RichTextBlock
          text={mergedBody}
          tone={tone}
          className="mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/40 [&_a]:underline-offset-4 [&_a:hover]:text-dark [&_a:hover]:decoration-dark"
        />
        {ctas}
      </SectionShell>
    );
  }

  if (settings.id === 'leadgen-overseas') {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-10 md:!py-14"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="w-full max-w-none text-left">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base ${dark ? 'text-white/80' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <div
          className={`mt-6 w-full rounded-[20px] px-6 py-5 shadow-[0_10px_28px_-22px_rgba(5,4,74,0.18)] md:px-7 md:py-6 ${
            dark ? 'bg-white/[0.05] ring-1 ring-white/10' : 'border border-dark/[0.08] bg-white'
          }`}
        >
          <RichTextBlock
            text={body}
            tone={tone}
            className="w-full max-w-none [&_h3]:mb-4 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-dark md:[&_h3]:text-lg [&_ul]:grid [&_ul]:grid-cols-1 [&_ul]:gap-3 sm:[&_ul]:grid-cols-2 lg:[&_ul]:grid-cols-4 [&_ul]:list-none [&_ul]:pl-0 [&_li]:relative [&_li]:flex [&_li]:items-center [&_li]:gap-2.5 [&_li]:rounded-xl [&_li]:border [&_li]:border-dark/[0.06] [&_li]:bg-[#F6F8FD] [&_li]:px-4 [&_li]:py-3 [&_li]:text-[15px] [&_li]:font-medium [&_li]:text-dark [&_li]:before:h-2.5 [&_li]:before:w-2.5 [&_li]:before:shrink-0 [&_li]:before:rounded-full [&_li]:before:bg-[#1AB728] [&_li]:before:content-['']"
          />
        </div>
        {ctas}
      </SectionShell>
    );
  }

  const resolvedBody = (() => {
    if (body?.kind === 'paragraphs') {
      const merged = body.paragraphs.map((p) => p.trim()).filter(Boolean).join(' ');
      return merged ? { kind: 'paragraphs' as const, paragraphs: [merged] } : body;
    }
    if (body?.kind === 'html') {
      const mergedHtml = body.html.replace(
        /(?:<p[^>]*>[\s\S]*?<\/p>\s*){2,}/gi,
        (run) => {
          const blocks = [...run.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
            .map((m) => m[1].trim())
            .filter(Boolean);
          return blocks.length > 0 ? `<p>${blocks.join(' ')}</p>` : run;
        },
      );
      return { kind: 'html' as const, html: mergedHtml };
    }
    return body;
  })();

  // Server & Cloud "Working with Businesses Across Kerala…" and "What We Assess…", Backend "Backend Integrations…": the
  // body's bullet list becomes a grid of compact cards (one per point, wording untouched) in place of the list, with the
  // body copy before and after it unchanged.
  // Server & Cloud "What Well-Planned Cloud Infrastructure…": the six "Title: description" points as feature cards.
  const featureCards = (() => {
    const icons = FEATURE_CARD_ICONS[settings.id ?? ''];
    const source = dark ? resolvedBody : body;
    if (!icons || source?.kind !== 'html') return null;
    const lists = source.html.match(/<ul[^>]*>[\s\S]*?<\/ul>/gi);
    if (!lists || lists.length !== 1) return null;
    const items = [...lists[0].matchAll(/<li[^>]*>\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/li>/gi)].map((m) => ({
      title: m[1].trim().replace(/:\s*$/, ''),
      text: m[2].trim(),
    }));
    if (items.length !== (lists[0].match(/<li/gi) ?? []).length || items.length > icons.length) return null;
    const [before, ...rest] = source.html.split(lists[0]);
    const after = rest.join('').trim();
    return {
      intro: { kind: 'html' as const, html: before.trim() },
      outro: after ? { kind: 'html' as const, html: after } : null,
      items: items.map((item, i) => {
        const iconEntry = icons[i];
        return {
          ...item,
          Icon: typeof iconEntry === 'string' ? getIcon(iconEntry) : iconEntry,
        };
      }),
    };
  })();

  const cardList = (() => {
    if (!CARD_LIST_IDS.has(settings.id ?? '') || dark || resolvedBody?.kind !== 'html') return null;
    const lists = resolvedBody.html.match(/<ul[^>]*>[\s\S]*?<\/ul>/gi);
    if (!lists || lists.length !== 1) return null;
    const items = [...lists[0].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1].trim()).filter(Boolean);
    if (!items.length) return null;
    const [before, ...rest] = resolvedBody.html.split(lists[0]);
    const after = rest.join('').trim();
    return {
      intro: { kind: 'html' as const, html: before },
      outro: after ? { kind: 'html' as const, html: after } : null,
      items,
      white: WHITE_CARD_LIST_IDS.has(settings.id ?? ''),
    };
  })();

  const brandImpression = (() => {
    if (settings.id !== 'brand-impression' || resolvedBody?.kind !== 'html') return null;
    const lists = resolvedBody.html.match(/<ul[^>]*>[\s\S]*?<\/ul>/gi);
    if (!lists || lists.length !== 1) return null;
    const bullets = [...lists[0].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1].trim()).filter(Boolean);
    if (bullets.length !== BRAND_IMPRESSION_ICONS.length) return null;
    const [before, ...rest] = resolvedBody.html.split(lists[0]);
    const leadHtml = before.trim();
    const conclusionHtml = rest.join('').trim();
    return {
      leadHtml,
      conclusionHtml,
      cards: bullets.map((bulletHtml, i) => ({
        Icon: BRAND_IMPRESSION_ICONS[i],
        bulletHtml,
      })),
    };
  })();

  if (brandImpression) {
    return (
      <SectionShell
        id={settings.id}
        background={settings.background}
        labelledBy={headingId}
        guides={false}
        className="!py-12 md:!py-16"
      >
        <header className="w-full max-w-none text-left">
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          <SectionHeading
            id={headingId}
            tone={tone}
            className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
          >
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className="mt-3.5 w-full max-w-none text-left text-[15.5px] leading-[1.7] text-[#444444] md:text-base">
              {settings.intro}
            </p>
          )}
          {brandImpression.leadHtml && (
            <div
              className="mt-4 w-full max-w-none text-left text-[15px] font-semibold leading-snug text-[#05044A] md:text-[15.5px] [&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(brandImpression.leadHtml) }}
            />
          )}
        </header>

        <ul className="mt-5 grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {brandImpression.cards.map(({ Icon, bulletHtml }, i) => {
            const isSeventhCard = i === brandImpression.cards.length - 1 && brandImpression.cards.length === 7;
            return (
              <li
                key={i}
                className={`group flex h-full items-center gap-3.5 rounded-[14px] border border-[#05044A]/[0.09] bg-white p-5 shadow-[0_6px_20px_-16px_rgba(5,4,74,0.16)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#0753F6]/35 hover:shadow-[0_14px_28px_-18px_rgba(7,83,246,0.22)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-6 ${
                  isSeventhCard
                    ? 'md:col-span-2 md:mx-auto md:w-[calc(50%-0.625rem)] lg:col-span-1 lg:col-start-2 lg:mx-0 lg:w-full'
                    : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#0753F6]/15 bg-[#0753F6]/10 text-[#1AB728]"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <p
                  className="min-w-0 flex-1 text-[15px] font-medium leading-[1.55] text-[#05044A] md:text-[15.5px]"
                  dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(bulletHtml) }}
                />
              </li>
            );
          })}
        </ul>

        {brandImpression.conclusionHtml && (
          <div className="mt-6 rounded-[14px] border border-[#0753F6]/20 border-l-4 border-l-[#0753F6] bg-white px-5 py-4 shadow-[0_8px_24px_-20px_rgba(5,4,74,0.18)] md:mt-7 md:px-6 md:py-5">
            <div
              className="text-left text-[15px] font-medium leading-[1.7] text-[#05044A] md:text-[15.5px] [&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(brandImpression.conclusionHtml) }}
            />
          </div>
        )}

        {ctas}
      </SectionShell>
    );
  }

  const horizontalIconList = (() => {
    const config = HORIZONTAL_ICON_LIST_CONFIGS[settings.id ?? ''];
    if (!config || body?.kind !== 'html') return null;
    const lists = body.html.match(/<ul[^>]*>[\s\S]*?<\/ul>/gi);
    if (!lists || lists.length !== 1) return null;
    const bullets = [...lists[0].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1].trim()).filter(Boolean);
    if (bullets.length !== config.icons.length) return null;
    const [before, ...rest] = body.html.split(lists[0]);
    const leadHtml = before.trim();
    const conclusionHtml = rest.join('').trim();
    return {
      config,
      leadHtml,
      conclusionHtml,
      cards: bullets.map((bulletHtml, i) => ({
        Icon: getIcon(config.icons[i]),
        bulletHtml,
      })),
    };
  })();

  if (horizontalIconList) {
    return (
      <HorizontalIconListSection
        section={section}
        headingId={headingId}
        config={horizontalIconList.config}
        leadHtml={horizontalIconList.leadHtml}
        conclusionHtml={horizontalIconList.conclusionHtml}
        cards={horizontalIconList.cards}
      />
    );
  }

  return (
    <SectionShell
      id={settings.id}
      background={settings.background}
      labelledBy={headingId}
      guides={false}
      className="!py-10 md:!py-14"
    >
      <header className="w-full max-w-none text-left">
        <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
        <SectionHeading
          id={headingId}
          tone={tone}
          className="w-full max-w-none text-left !text-[1.75rem] sm:!text-[2rem] md:!text-[2.125rem] lg:!text-[2.25rem]"
        >
          {settings.heading}
        </SectionHeading>
        {settings.intro && (
          <p
            className={`mt-4 w-full max-w-none text-left text-lg font-medium leading-relaxed md:text-xl ${
              dark ? 'text-white' : 'text-dark'
            }`}
          >
            {settings.intro}
          </p>
        )}
      </header>
      {featureCards ? (
        dark ? (
          <>
            <RichTextBlock
              text={featureCards.intro}
              tone={tone}
              className="mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base"
            />
            <ul className="mt-6 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {featureCards.items.map(({ title, text, Icon }, i) => {
                const accent = FEATURE_CARD_ACCENTS[i % FEATURE_CARD_ACCENTS.length];
                return (
                  <li key={title} className={`flex h-full flex-col rounded-2xl border bg-[#0B0A5C] p-5 md:p-6 ${accent.border}`}>
                    <div className="flex items-center gap-3">
                      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accent.tile}`}>
                        <Icon aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.75} />
                      </span>
                      <h3 className="text-[17px] font-bold leading-snug text-[#1AB728]" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(title) }} />
                    </div>
                    <p
                      className="mt-3 text-[15px] leading-[1.65] text-white/75"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(text) }}
                    />
                  </li>
                );
              })}
            </ul>
            {featureCards.outro && (
              <RichTextBlock text={featureCards.outro} tone={tone} className="mt-6 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base" />
            )}
          </>
        ) : (
          <>
            <RichTextBlock
              text={featureCards.intro}
              tone={tone}
              className="mt-4 w-full max-w-none !space-y-2 text-left text-[15.5px] leading-[1.68] md:text-base [&_p:first-child]:font-medium [&_p:first-child]:text-[#05044A] [&_p:not(:first-child)]:font-semibold [&_p:not(:first-child)]:text-[#05044A]"
            />
            <ul
              className={`mt-5 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5 ${
                featureCards.items.length === 5 ? 'lg:grid-cols-6' : 'lg:grid-cols-3'
              }`}
            >
              {featureCards.items.map(({ title, text, Icon }, i) => {
                const isGreen = i % 2 === 1;
                const fiveCardLayout = featureCards.items.length === 5;
                const tabletOddLast =
                  fiveCardLayout && i === 4 ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.5rem)] lg:mx-0 lg:w-full' : '';
                const desktopSlot = fiveCardLayout ? FEATURE_CARD_SLOTS_5[i] : '';
                return (
                  <li
                    key={title}
                    className={`flex h-full flex-col rounded-[16px] border border-[#05044A]/[0.09] bg-white p-5 shadow-[0_8px_22px_-16px_rgba(5,4,74,0.16)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#0753F6]/35 hover:shadow-[0_14px_28px_-18px_rgba(7,83,246,0.2)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${tabletOddLast} ${desktopSlot}`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${
                          isGreen
                            ? 'border-[#1AB728]/20 bg-[#1AB728]/[0.10] text-[#1AB728]'
                            : 'border-[#0753F6]/15 bg-[#0753F6]/[0.08] text-[#0753F6]'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                      </span>
                      <h3
                        className="min-w-0 flex-1 text-[16.5px] font-bold leading-snug text-[#05044A]"
                        dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(title) }}
                      />
                    </div>
                    <p
                      className="mt-2.5 text-[14.5px] leading-[1.62] text-[#444444]"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(text) }}
                    />
                  </li>
                );
              })}
            </ul>
            {featureCards.outro && (
              <div className="mt-6 rounded-[16px] border border-[#0753F6]/15 border-l-4 border-l-[#0753F6] bg-white px-5 py-4 shadow-[0_8px_24px_-20px_rgba(5,4,74,0.16)] md:px-6">
                <RichTextBlock
                  text={featureCards.outro}
                  tone={tone}
                  className="w-full max-w-none !space-y-2 text-left text-[15px] font-medium leading-[1.68] !text-[#05044A] md:text-[15.5px]"
                />
              </div>
            )}
          </>
        )
      ) : cardList ? (
        <>
          <RichTextBlock
            text={cardList.intro}
            tone={tone}
            className="mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base"
          />
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {cardList.items.map((item, i) => {
              const html = { __html: sanitizeRichTextHtml(item) };
              if (cardList.white) {
                return (
                  <li
                    key={i}
                    className="flex items-center rounded-2xl border border-dark/[0.08] bg-white px-4 py-3.5 shadow-[0_10px_26px_-20px_rgba(5,4,74,0.22)] md:px-5 md:py-4"
                  >
                    <span
                      className={`text-[15px] font-semibold leading-snug md:text-base ${WHITE_CARD_TEXT[i % WHITE_CARD_TEXT.length]}`}
                      dangerouslySetInnerHTML={html}
                    />
                  </li>
                );
              }
              const style = CARD_LIST_STYLES[i % CARD_LIST_STYLES.length];
              return (
                <li key={i} className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 md:px-5 md:py-4 ${style.card}`}>
                  <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
                  <span className="text-[15px] font-medium leading-snug text-dark md:text-base" dangerouslySetInnerHTML={html} />
                </li>
              );
            })}
          </ul>
          {cardList.outro && (
            <RichTextBlock
              text={cardList.outro}
              tone={tone}
              className="mt-6 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base"
            />
          )}
        </>
      ) : (
      <RichTextBlock
        text={resolvedBody}
        tone={tone}
        className={`mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] md:text-base [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 ${
          dark
            ? '[&_ul]:marker:text-white/60 [&_ol]:marker:text-white/60 [&_a]:font-semibold [&_a]:text-[#7DD3FC] [&_a]:underline [&_a]:decoration-[#7DD3FC]/50 [&_a]:underline-offset-4 [&_a:hover]:text-white [&_a:hover]:decoration-white'
            : '[&_ul]:marker:text-primary/70 [&_ol]:marker:text-primary/70 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/40 [&_a]:underline-offset-4 [&_a:hover]:text-dark [&_a:hover]:decoration-dark'
        }`}
      />
      )}
      {ctas}
    </SectionShell>
  );
}
