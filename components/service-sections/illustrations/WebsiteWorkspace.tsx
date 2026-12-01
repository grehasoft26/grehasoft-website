/**
 * Website workspace illustration (Web Design Strategy section): a laptop showing a business website, a phone with
 * the responsive version, a plant and a mouse on a soft blue/green backdrop, with five floating service cards.
 *
 * The scene is one SVG (scales as a unit). The cards are HTML so their text stays crisp and readable: from 640px
 * they float over the scene at fixed positions and size themselves to the illustration's width (container query
 * units); below 640px they drop into a two-column list under the scene so nothing gets too small or overflows.
 * The whole figure is one role="img" with the section's label; its parts are presentational.
 */
import { ClipboardList, Code2, MonitorSmartphone, PenTool, SearchCheck, type LucideIcon } from 'lucide-react';

const NAVY = '#05044A';
const BLUE = '#0753F6';
const GREEN = '#1AB728';
const LINE = '#E3E8F4';
const MUTED = '#C3CBDD';

type Card = { label: string; Icon: LucideIcon; tint: 'blue' | 'green'; pos: string };

/** Card positions are percentages of the 640 x 560 scene: two above the devices, three along the bottom edge. */
const CARDS: Card[] = [
  { label: 'Strategy & Planning', Icon: ClipboardList, tint: 'blue', pos: 'sm:left-0 sm:top-[5.4%]' },
  { label: 'UI/UX Design', Icon: PenTool, tint: 'green', pos: 'sm:right-0 sm:top-[10.7%]' },
  { label: 'Development', Icon: Code2, tint: 'blue', pos: 'sm:left-0 sm:top-[84%]' },
  { label: 'SEO Optimisation', Icon: SearchCheck, tint: 'green', pos: 'sm:left-[31.25%] sm:top-[89.3%]' },
  { label: 'Fully Responsive', Icon: MonitorSmartphone, tint: 'blue', pos: 'sm:right-0 sm:top-[82.5%]' },
];

function Scene() {
  return (
    <svg viewBox="0 0 640 560" className="block h-auto w-full" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="ws-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.16" />
          <stop offset="0.6" stopColor={GREEN} stopOpacity="0.07" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ws-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.22" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="ws-head" x1="0" x2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="ws-base" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E6EAF3" />
          <stop offset="1" stopColor="#C9D0E0" />
        </linearGradient>
        <filter id="ws-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor={NAVY} floodOpacity="0.16" />
        </filter>
      </defs>

      {/* backdrop */}
      <circle cx="320" cy="286" r="270" fill="url(#ws-glow)" />
      <circle cx="320" cy="280" r="214" stroke="url(#ws-ring)" strokeWidth="1.5" />
      <circle cx="566" cy="170" r="36" fill={GREEN} fillOpacity="0.1" />
      <circle cx="72" cy="150" r="24" fill={BLUE} fillOpacity="0.08" />
      <ellipse cx="320" cy="456" rx="280" ry="17" fill={NAVY} fillOpacity="0.06" />

      {/* devices, scaled to fill the frame */}
      <g transform="translate(-111 -43) scale(1.1)">

      {/* plant (behind the phone) */}
      <g transform="translate(-24 0)">
        <path d="M603 330c-26-18-30-52-14-74 8 22 18 44 14 74z" fill={GREEN} />
        <path d="M606 334c6-30 30-48 52-46-12 20-28 38-52 46z" fill="#13931F" />
        <path d="M600 338c-22 2-44-12-50-34 22 2 40 14 50 34z" fill="#3FCB4C" />
        <path d="M604 340c2-36-8-62-24-78" stroke="#13931F" strokeWidth="2" strokeLinecap="round" />
        <path d="M582 344h44l-6 52a8 8 0 0 1-8 7h-16a8 8 0 0 1-8-7z" fill="#fff" stroke={LINE} strokeWidth="1.5" />
        <path d="M584 358h40" stroke={LINE} strokeWidth="1.5" />
      </g>

      {/* laptop */}
      <g filter="url(#ws-shadow)">
        <rect x="185" y="146" width="322" height="222" rx="14" fill="#1A1960" />
        <path d="M150 368h392l-14 18a10 10 0 0 1-8 4H172a10 10 0 0 1-8-4z" fill="url(#ws-base)" />
      </g>
      <rect x="196" y="157" width="300" height="200" rx="5" fill="#fff" />
      <path d="M318 368h56l-3 5h-50z" fill="#B8C0D3" />
      <circle cx="346" cy="152" r="2" fill="#3A3980" />
      {/* website on the laptop */}
      <g>
        <rect x="208" y="168" width="10" height="10" rx="3" fill={NAVY} />
        <rect x="222" y="171" width="36" height="5" rx="2.5" fill={NAVY} />
        {[318, 344, 370, 396].map((x) => (
          <rect key={x} x={x} y="171" width="20" height="4" rx="2" fill={MUTED} />
        ))}
        <rect x="438" y="166" width="46" height="14" rx="7" fill={GREEN} />
        <rect x="196" y="188" width="300" height="0.75" fill={LINE} />
        <rect x="210" y="204" width="122" height="10" rx="3" fill={NAVY} />
        <rect x="210" y="219" width="96" height="10" rx="3" fill="url(#ws-head)" />
        <rect x="210" y="238" width="120" height="4" rx="2" fill="#AEB7CC" />
        <rect x="210" y="246" width="108" height="4" rx="2" fill="#AEB7CC" />
        <rect x="210" y="254" width="76" height="4" rx="2" fill="#AEB7CC" />
        <rect x="210" y="266" width="56" height="16" rx="8" fill={BLUE} />
        <rect x="271.5" y="266.5" width="45" height="15" rx="7.5" stroke={MUTED} />
        <rect x="350" y="198" width="134" height="90" rx="8" fill="#EEF3FF" />
        <circle cx="398" cy="244" r="26" fill={BLUE} />
        <rect x="414" y="218" width="50" height="50" rx="12" fill={GREEN} fillOpacity="0.92" />
        <rect x="362" y="266" width="70" height="16" rx="5" fill="#fff" />
        <rect x="369" y="271" width="34" height="3" rx="1.5" fill={NAVY} />
        <rect x="369" y="277" width="50" height="2.5" rx="1.25" fill={MUTED} />
        {[210, 304, 398].map((x) => (
          <g key={x}>
            <rect x={x + 0.5} y="300.5" width="85" height="45" rx="6" fill="#F6F8FD" stroke={LINE} />
            <rect x={x + 9} y="309" width="12" height="12" rx="4" fill={BLUE} fillOpacity="0.15" />
            <rect x={x + 9} y="327" width="48" height="4" rx="2" fill={NAVY} />
            <rect x={x + 9} y="335" width="64" height="3" rx="1.5" fill={MUTED} />
          </g>
        ))}
      </g>

      {/* mouse */}
      <g>
        <rect x="160" y="398" width="34" height="50" rx="17" fill="#fff" stroke={LINE} strokeWidth="1.5" />
        <path d="M177 398v16M160 414h34" stroke={LINE} strokeWidth="1.5" />
        <rect x="175" y="403" width="4" height="8" rx="2" fill={MUTED} />
      </g>

      {/* phone */}
      <g transform="translate(-28 0)">
      <g filter="url(#ws-shadow)">
        <rect x="488" y="248" width="92" height="190" rx="18" fill="#1A1960" />
        <rect x="495" y="258" width="78" height="172" rx="12" fill="#fff" />
      </g>
      <rect x="521" y="262" width="26" height="5" rx="2.5" fill="#1A1960" />
      <rect x="503" y="276" width="8" height="8" rx="2.5" fill={NAVY} />
      <rect x="514" y="278" width="24" height="4" rx="2" fill={NAVY} />
      <path d="M554 277h10M554 280.5h10M554 284h10" stroke={NAVY} strokeWidth="1.4" strokeLinecap="round" />
      <rect x="503" y="296" width="62" height="8" rx="2.5" fill={NAVY} />
      <rect x="503" y="308" width="48" height="8" rx="2.5" fill="url(#ws-head)" />
      <rect x="503" y="322" width="62" height="3" rx="1.5" fill="#AEB7CC" />
      <rect x="503" y="329" width="52" height="3" rx="1.5" fill="#AEB7CC" />
      <rect x="503" y="340" width="62" height="14" rx="7" fill={BLUE} />
      <rect x="503" y="362" width="62" height="40" rx="6" fill="#EEF3FF" />
      <circle cx="526" cy="382" r="11" fill={BLUE} />
      <rect x="533" y="371" width="22" height="22" rx="6" fill={GREEN} fillOpacity="0.92" />
      <rect x="503" y="408" width="62" height="16" rx="4" fill="#F6F8FD" stroke={LINE} />
      </g>
      </g>
    </svg>
  );
}

export default function WebsiteWorkspace({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div role="img" aria-label={label} className={`@container relative ${className}`}>
      <Scene />
      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:absolute sm:inset-0 sm:mt-0 sm:block">
        {CARDS.map(({ label: text, Icon, tint, pos }, i) => (
          <li
            key={text}
            className={`flex items-center gap-2 rounded-xl border border-dark/[0.06] bg-white px-2.5 py-2.5 shadow-[0_12px_28px_-14px_rgba(5,4,74,0.28)] sm:absolute sm:gap-[0.6em] sm:rounded-[0.9em] sm:px-[0.8em] sm:py-[0.6em] sm:text-[length:min(2.5cqw,14px)] ${pos} ${
              i === CARDS.length - 1 ? 'col-span-2 justify-self-center sm:col-span-1' : ''
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-[2.1em] sm:w-[2.1em] sm:rounded-[0.6em] ${
                tint === 'green' ? 'bg-accent/10 text-accent' : 'bg-primary/10 text-primary'
              }`}
            >
              <Icon strokeWidth={2} className="h-4 w-4 sm:h-[1.15em] sm:w-[1.15em]" />
            </span>
            <span className="text-[12.5px] font-semibold leading-tight text-dark sm:whitespace-nowrap sm:text-[1em]">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
