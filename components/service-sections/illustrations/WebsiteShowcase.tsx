/**
 * Website showcase illustration (Web Design Solutions section): a large laptop showing a business website, a phone
 * with the same site adapted for mobile, a plant, and three floating interface elements (brand palette, a chart
 * widget and a checklist) on a soft blue/green backdrop. One SVG, role="img" with the section's label; ids are
 * prefixed `sc-` (one instance per page). No text inside, so it scales cleanly at every size.
 */
const NAVY = '#05044A';
const BLUE = '#0753F6';
const GREEN = '#1AB728';
const LINE = '#E3E8F4';
const MUTED = '#C3CBDD';

export default function WebsiteShowcase({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox="0 0 640 470" role="img" aria-label={label} className={className} fill="none">
      <defs>
        <radialGradient id="sc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.18" />
          <stop offset="0.55" stopColor={GREEN} stopOpacity="0.08" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sc-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.25" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="sc-head" x1="0" x2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="sc-base" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E9EDF5" />
          <stop offset="1" stopColor="#C6CEDF" />
        </linearGradient>
        <filter id="sc-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor={NAVY} floodOpacity="0.17" />
        </filter>
        <filter id="sc-card" x="-30%" y="-30%" width="160%" height="190%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor={NAVY} floodOpacity="0.14" />
        </filter>
      </defs>

      {/* backdrop */}
      <circle cx="320" cy="226" r="232" fill="url(#sc-glow)" />
      <circle cx="320" cy="220" r="186" stroke="url(#sc-ring)" strokeWidth="1.5" />
      <circle cx="320" cy="220" r="128" stroke="url(#sc-ring)" strokeWidth="1" strokeDasharray="3 6" />
      <circle cx="584" cy="34" r="16" fill={GREEN} fillOpacity="0.14" />
      <circle cx="30" cy="196" r="12" fill={BLUE} fillOpacity="0.12" />
      <ellipse cx="320" cy="400" rx="270" ry="16" fill={NAVY} fillOpacity="0.07" />

      {/* plant (left, partly behind the laptop base) */}
      <g>
        <path d="M58 322c-30-20-34-60-16-86 10 26 22 52 16 86z" fill={GREEN} />
        <path d="M62 326c6-34 34-56 60-54-14 24-32 44-60 54z" fill="#13931F" />
        <path d="M56 330c-26 2-50-14-58-40 26 2 46 16 58 40z" fill="#3FCB4C" />
        <path d="M60 334c2-40-10-70-28-90" stroke="#13931F" strokeWidth="2" strokeLinecap="round" />
        <path d="M36 336h48l-7 54a8 8 0 0 1-8 7H51a8 8 0 0 1-8-7z" fill="#fff" stroke={LINE} strokeWidth="1.5" />
        <path d="M38 350h44" stroke={LINE} strokeWidth="1.5" />
      </g>

      {/* laptop */}
      <g filter="url(#sc-shadow)">
        <rect x="96" y="66" width="420" height="276" rx="16" fill="#1A1960" />
        <path d="M58 342h496l-16 22a10 10 0 0 1-8 4H82a10 10 0 0 1-8-4z" fill="url(#sc-base)" />
      </g>
      <rect x="108" y="78" width="396" height="252" rx="6" fill="#fff" />
      <path d="M272 342h68l-4 6h-60z" fill="#B3BCD0" />
      <circle cx="306" cy="72" r="2.2" fill="#3A3980" />

      {/* website on the laptop */}
      <g>
        <rect x="124" y="92" width="12" height="12" rx="3.5" fill={NAVY} />
        <rect x="141" y="95" width="44" height="6" rx="3" fill={NAVY} />
        {[290, 322, 354, 386].map((x) => (
          <rect key={x} x={x} y="96" width="24" height="4" rx="2" fill={MUTED} />
        ))}
        <rect x="428" y="90" width="60" height="16" rx="8" fill={GREEN} />
        <rect x="108" y="116" width="396" height="0.75" fill={LINE} />
        <rect x="124" y="138" width="160" height="13" rx="4" fill={NAVY} />
        <rect x="124" y="157" width="128" height="13" rx="4" fill="url(#sc-head)" />
        <rect x="124" y="181" width="160" height="5" rx="2.5" fill="#AEB7CC" />
        <rect x="124" y="191" width="146" height="5" rx="2.5" fill="#AEB7CC" />
        <rect x="124" y="201" width="104" height="5" rx="2.5" fill="#AEB7CC" />
        <rect x="124" y="218" width="72" height="22" rx="11" fill={BLUE} />
        <rect x="139" y="227" width="42" height="4" rx="2" fill="#fff" />
        <rect x="204.5" y="218.5" width="62" height="21" rx="10.5" stroke={MUTED} />
        <rect x="306" y="128" width="182" height="118" rx="10" fill="#EEF3FF" />
        <circle cx="372" cy="186" r="34" fill={BLUE} />
        <rect x="394" y="154" width="66" height="66" rx="16" fill={GREEN} fillOpacity="0.92" />
        <rect x="322" y="216" width="92" height="20" rx="6" fill="#fff" />
        <rect x="331" y="222" width="42" height="3.5" rx="1.75" fill={NAVY} />
        <rect x="331" y="229" width="64" height="3" rx="1.5" fill={MUTED} />
        {[124, 250, 376].map((x) => (
          <g key={x}>
            <rect x={x + 0.5} y="262.5" width="111" height="55" rx="7" fill="#F6F8FD" stroke={LINE} />
            <rect x={x + 11} y="273" width="15" height="15" rx="5" fill={BLUE} fillOpacity="0.15" />
            <rect x={x + 11} y="295" width="62" height="5" rx="2.5" fill={NAVY} />
            <rect x={x + 11} y="305" width="84" height="3.5" rx="1.75" fill={MUTED} />
          </g>
        ))}
        {/* cursor on the CTA */}
        <path d="M184 232l0 18 5-5 4 8 3.5-1.6-4-8 7-.6z" fill={NAVY} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </g>

      {/* phone */}
      <g filter="url(#sc-shadow)">
        <rect x="482" y="186" width="104" height="212" rx="20" fill="#1A1960" />
        <rect x="490" y="197" width="88" height="192" rx="13" fill="#fff" />
      </g>
      <rect x="519" y="201" width="30" height="6" rx="3" fill="#1A1960" />
      <rect x="499" y="216" width="9" height="9" rx="3" fill={NAVY} />
      <rect x="512" y="218.5" width="28" height="4" rx="2" fill={NAVY} />
      <path d="M556 217h12M556 221h12M556 225h12" stroke={NAVY} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="499" y="240" width="70" height="9" rx="3" fill={NAVY} />
      <rect x="499" y="253" width="54" height="9" rx="3" fill="url(#sc-head)" />
      <rect x="499" y="269" width="70" height="3.5" rx="1.75" fill="#AEB7CC" />
      <rect x="499" y="277" width="58" height="3.5" rx="1.75" fill="#AEB7CC" />
      <rect x="499" y="289" width="70" height="16" rx="8" fill={BLUE} />
      <rect x="499" y="314" width="70" height="44" rx="7" fill="#EEF3FF" />
      <circle cx="524" cy="336" r="12" fill={BLUE} />
      <rect x="532" y="324" width="24" height="24" rx="6" fill={GREEN} fillOpacity="0.92" />
      <rect x="499" y="365" width="70" height="17" rx="4" fill="#F6F8FD" stroke={LINE} />

      {/* floating UI: brand palette */}
      <g filter="url(#sc-card)">
        <rect x="18" y="40" width="128" height="58" rx="12" fill="#fff" />
      </g>
      {[NAVY, BLUE, GREEN, '#444444'].map((c, i) => (
        <circle key={c} cx={40 + i * 24} cy="62" r="9" fill={c} />
      ))}
      <rect x="31" y="80" width="64" height="5" rx="2.5" fill={NAVY} fillOpacity="0.8" />
      <rect x="100" y="80" width="32" height="5" rx="2.5" fill={MUTED} />

      {/* floating UI: chart widget */}
      <g filter="url(#sc-card)">
        <rect x="514" y="70" width="112" height="84" rx="12" fill="#fff" />
      </g>
      <rect x="528" y="84" width="46" height="5" rx="2.5" fill={NAVY} />
      {[[530, 28, BLUE], [548, 40, BLUE], [566, 22, MUTED], [584, 48, GREEN], [602, 36, GREEN]].map(([x, h, c]) => (
        <rect key={x as number} x={x as number} y={140 - (h as number)} width="11" height={h as number} rx="3" fill={c as string} fillOpacity={c === MUTED ? 1 : 0.9} />
      ))}

      {/* floating UI: checklist */}
      <g filter="url(#sc-card)">
        <rect x="96" y="388" width="164" height="62" rx="12" fill="#fff" />
      </g>
      {[404, 426].map((y, i) => (
        <g key={y}>
          <circle cx="116" cy={y + 3} r="7" fill={i === 0 ? GREEN : BLUE} fillOpacity="0.15" />
          <path d={`M112.5 ${y + 3}l2.5 2.5 4.5-5`} stroke={i === 0 ? GREEN : BLUE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="130" y={y} width={i === 0 ? 96 : 78} height="5" rx="2.5" fill={NAVY} fillOpacity="0.85" />
          <rect x="130" y={y + 9} width={i === 0 ? 112 : 92} height="3" rx="1.5" fill={MUTED} />
        </g>
      ))}
    </svg>
  );
}
