/**
 * Custom SVG illustration for the /products "Grehasoft Advantage" section: a central software dashboard (browser
 * window) connected to CRM, Projects (kanban), Analytics, Automation and a mobile app preview. Pure SVG, so it stays
 * sharp at every size; brand colours only (navy #05044A, blue #0753F6, green #1AB728, white).
 * The only motion is a slow dash flow on the connection lines, disabled for prefers-reduced-motion.
 * Server component (no hooks); the ids are prefixed "gx-" to avoid clashes with other inline SVGs on the page.
 */

const NAVY = '#05044A';
const BLUE = '#0753F6';
const GREEN = '#1AB728';

function PanelLabel({ x, y, dot, children }: { x: number; y: number; dot: string; children: string }) {
  return (
    <g>
      <circle cx={x} cy={y - 3.5} r={3} fill={dot} />
      <text x={x + 8} y={y} fontSize="10.5" fontWeight="700" fill={NAVY} letterSpacing="0.2">
        {children}
      </text>
    </g>
  );
}

/**
 * transparent: no backdrop (no light card, dot grid or rounded clip), for placing directly on a dark section such as
 * the navy PMS section. Shadows switch to black so the white panels still lift off the navy, and the navy phone frame
 * gets a faint light rim. Nothing outside the panels is painted except a soft radial glow that fades to zero.
 */
export default function ProductEcosystemIllustration({ className = '', transparent = false }: { className?: string; transparent?: boolean }) {
  const shadowColor = transparent ? '#000000' : NAVY;
  return (
    <svg
      viewBox="0 0 600 540"
      className={className}
      role="img"
      aria-labelledby="gx-title gx-desc"
      style={{ fontFamily: 'inherit', overflow: transparent ? 'visible' : undefined }}
    >
      <title id="gx-title">Connected custom software ecosystem</title>
      <desc id="gx-desc">
        A central business dashboard linked to CRM, project management, analytics, workflow automation and a mobile app,
        illustrating Grehasoft custom software, digital products and business automation.
      </desc>

      <defs>
        <linearGradient id="gx-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EAF0FF" />
          <stop offset="0.55" stopColor="#F6F8FF" />
          <stop offset="1" stopColor="#EAF8EC" />
        </linearGradient>
        <linearGradient id="gx-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={NAVY} />
          <stop offset="0.55" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="gx-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="gx-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.28" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="gx-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor="#4F86FF" />
        </linearGradient>
        <linearGradient id="gx-bar-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN} />
          <stop offset="1" stopColor="#5AD267" />
        </linearGradient>
        <linearGradient id="gx-phone-head" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <radialGradient id="gx-glow-b">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.22" />
          <stop offset="1" stopColor={BLUE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gx-glow-g">
          <stop offset="0" stopColor={GREEN} stopOpacity="0.18" />
          <stop offset="1" stopColor={GREEN} stopOpacity="0" />
        </radialGradient>
        <pattern id="gx-dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill={NAVY} fillOpacity="0.09" />
        </pattern>
        <filter id="gx-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor={shadowColor} floodOpacity={transparent ? 0.5 : 0.18} />
        </filter>
        <filter id="gx-shadow-sm" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor={shadowColor} floodOpacity={transparent ? 0.42 : 0.16} />
        </filter>
        <clipPath id="gx-win">
          <rect x="130" y="150" width="340" height="230" rx="14" />
        </clipPath>
        <clipPath id="gx-screen">
          <rect x="397" y="335" width="82" height="160" rx="12" />
        </clipPath>
        <clipPath id="gx-card">
          <rect x="0" y="0" width="600" height="540" rx="28" />
        </clipPath>
      </defs>

      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .gx-flow { animation: gx-dash 2.8s linear infinite; }
          .gx-flow-slow { animation: gx-dash 9s linear infinite; }
        }
        @keyframes gx-dash { to { stroke-dashoffset: -48; } }
      `}</style>

      <g clipPath={transparent ? undefined : 'url(#gx-card)'}>
        {/* BACKDROP (card variant only); the transparent variant keeps just a soft glow that fades out fully. */}
        {transparent ? (
          <circle cx="300" cy="290" r="250" fill="url(#gx-glow-b)" />
        ) : (
          <>
            <rect width="600" height="540" fill="url(#gx-bg)" />
            <rect width="600" height="540" fill="url(#gx-dots)" />
            <circle cx="170" cy="170" r="210" fill="url(#gx-glow-b)" />
            <circle cx="470" cy="430" r="200" fill="url(#gx-glow-g)" />
          </>
        )}

        {/* ORBIT: the connecting ring behind all modules */}
        <ellipse cx="300" cy="290" rx="262" ry="196" fill="none" stroke="url(#gx-line)" strokeOpacity={transparent ? 0.6 : 0.45} strokeWidth="1.5" strokeDasharray="3 9" className="gx-flow-slow" />
        <ellipse cx="300" cy="470" rx="190" ry="24" fill={transparent ? '#FFFFFF' : NAVY} fillOpacity={transparent ? 0.05 : 0.06} />
        <ellipse cx="300" cy="470" rx="150" ry="17" fill="none" stroke={BLUE} strokeOpacity="0.25" strokeDasharray="2 6" />
        {[[52, 250, BLUE], [548, 300, GREEN], [300, 94, BLUE], [196, 474, GREEN]].map(([cx, cy, c]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx as number} cy={cy as number} r="7" fill={c as string} fillOpacity="0.15" />
            <circle cx={cx as number} cy={cy as number} r="3.2" fill={c as string} />
          </g>
        ))}

        {/* CONNECTORS between modules and the dashboard */}
        <g fill="none" stroke="url(#gx-line)" strokeWidth="1.6" strokeDasharray="5 7" strokeLinecap="round" className="gx-flow">
          <path d="M120 178 C 112 200, 116 222, 130 236" />
          <path d="M486 172 C 498 186, 500 200, 498 214" />
          <path d="M218 386 C 240 410, 262 418, 290 420" />
          <path d="M470 326 C 486 330, 494 334, 492 336" />
        </g>

        {/* MAIN DASHBOARD (browser window) */}
        <g filter="url(#gx-shadow)">
          <rect x="130" y="150" width="340" height="230" rx="14" fill="#FFFFFF" />
        </g>
        <g clipPath="url(#gx-win)">
          <rect x="130" y="150" width="340" height="26" fill="#F3F6FC" />
          <circle cx="146" cy="163" r="3.6" fill={NAVY} fillOpacity="0.35" />
          <circle cx="158" cy="163" r="3.6" fill={BLUE} fillOpacity="0.5" />
          <circle cx="170" cy="163" r="3.6" fill={GREEN} fillOpacity="0.6" />
          <rect x="214" y="157" width="172" height="12" rx="6" fill="#FFFFFF" stroke="#E3E9F5" />
          <rect x="222" y="161.5" width="8" height="3" rx="1.5" fill={GREEN} />
          <rect x="234" y="161.5" width="70" height="3" rx="1.5" fill="#CBD5E1" />

          {/* sidebar */}
          <rect x="130" y="176" width="64" height="204" fill={NAVY} />
          <rect x="146" y="188" width="16" height="16" rx="5" fill="url(#gx-brand)" stroke="#FFFFFF" strokeOpacity="0.4" />
          <rect x="140" y="216" width="46" height="16" rx="5" fill="#FFFFFF" fillOpacity="0.1" />
          <rect x="146" y="222" width="5" height="5" rx="1.5" fill={GREEN} />
          <rect x="155" y="223" width="24" height="3.5" rx="1.75" fill="#FFFFFF" fillOpacity="0.85" />
          {[244, 264, 284, 304].map((y) => (
            <g key={y}>
              <rect x="146" y={y} width="5" height="5" rx="1.5" fill="#FFFFFF" fillOpacity="0.35" />
              <rect x="155" y={y + 1} width="22" height="3.5" rx="1.75" fill="#FFFFFF" fillOpacity="0.3" />
            </g>
          ))}

          {/* header */}
          <rect x="210" y="190" width="96" height="8" rx="4" fill={NAVY} />
          <rect x="210" y="204" width="62" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="400" y="188" width="54" height="18" rx="9" fill={BLUE} />
          <rect x="412" y="195.5" width="30" height="3" rx="1.5" fill="#FFFFFF" />

          {/* KPI tiles */}
          {[
            { x: 210, c: NAVY, w: 38 },
            { x: 296, c: BLUE, w: 46 },
            { x: 382, c: GREEN, w: 34 },
          ].map((t) => (
            <g key={t.x}>
              <rect x={t.x} y="218" width="72" height="46" rx="8" fill="#F7F9FD" stroke="#EAEFF8" />
              <rect x={t.x + 10} y="228" width="28" height="4" rx="2" fill="#A3B0C4" />
              <rect x={t.x + 10} y="240" width={t.w} height="9" rx="3" fill={t.c} />
              <path d={`M${t.x + 54} 254 l5 -6 l4 3 l5 -7`} fill="none" stroke={GREEN} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}

          {/* line / area chart */}
          <rect x="210" y="274" width="166" height="92" rx="8" fill="#F7F9FD" stroke="#EAEFF8" />
          <rect x="220" y="283" width="44" height="4" rx="2" fill={NAVY} fillOpacity="0.7" />
          {[310, 330, 350].map((y) => (
            <line key={y} x1="220" x2="366" y1={y} y2={y} stroke="#E3E9F5" strokeDasharray="2 4" />
          ))}
          <path d="M220 350 C 236 344, 246 330, 262 334 S 290 344, 304 326 S 334 312, 346 314 S 360 300, 366 298 L 366 358 L 220 358 Z" fill="url(#gx-area)" />
          <path d="M220 350 C 236 344, 246 330, 262 334 S 290 344, 304 326 S 334 312, 346 314 S 360 300, 366 298" fill="none" stroke="url(#gx-line)" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="366" cy="298" r="4.5" fill="#FFFFFF" stroke={GREEN} strokeWidth="2.4" />

          {/* bar chart */}
          <rect x="382" y="274" width="72" height="92" rx="8" fill="#F7F9FD" stroke="#EAEFF8" />
          {[
            { x: 393, h: 28, f: 'url(#gx-bar)' },
            { x: 406, h: 44, f: 'url(#gx-bar-g)' },
            { x: 419, h: 36, f: 'url(#gx-bar)' },
            { x: 432, h: 56, f: 'url(#gx-bar-g)' },
          ].map((b) => (
            <rect key={b.x} x={b.x} y={356 - b.h} width="8" height={b.h} rx="3" fill={b.f} />
          ))}
        </g>

        {/* CRM panel (top left) */}
        <g filter="url(#gx-shadow-sm)">
          <rect x="34" y="70" width="172" height="110" rx="12" fill="#FFFFFF" />
        </g>
        <PanelLabel x={50} y={93} dot={BLUE}>CRM</PanelLabel>
        <rect x="160" y="85" width="30" height="11" rx="5.5" fill={BLUE} fillOpacity="0.1" />
        <rect x="167" y="89" width="16" height="3" rx="1.5" fill={BLUE} />
        {[
          { y: 112, c: BLUE, s: GREEN },
          { y: 134, c: GREEN, s: BLUE },
          { y: 156, c: NAVY, s: GREEN },
        ].map((r) => (
          <g key={r.y}>
            <circle cx="58" cy={r.y} r="8" fill={r.c} fillOpacity="0.9" />
            <circle cx="58" cy={r.y - 2} r="2.8" fill="#FFFFFF" />
            <path d={`M53 ${r.y + 5} a5 4 0 0 1 10 0`} fill="#FFFFFF" />
            <rect x="74" y={r.y - 6} width="64" height="4.5" rx="2.25" fill={NAVY} fillOpacity="0.75" />
            <rect x="74" y={r.y + 2} width="40" height="3.5" rx="1.75" fill="#B6C2D4" />
            <rect x="160" y={r.y - 5} width="30" height="10" rx="5" fill={r.s} fillOpacity="0.15" />
            <rect x="166" y={r.y - 1.5} width="18" height="3" rx="1.5" fill={r.s} />
          </g>
        ))}

        {/* PROJECTS / kanban panel (top right) */}
        <g filter="url(#gx-shadow-sm)">
          <rect x="398" y="50" width="172" height="122" rx="12" fill="#FFFFFF" />
        </g>
        <PanelLabel x={414} y={73} dot={GREEN}>Projects</PanelLabel>
        {[
          { x: 412, c: NAVY, cards: [18, 18, 18] },
          { x: 464, c: BLUE, cards: [18, 18] },
          { x: 516, c: GREEN, cards: [18] },
        ].map((col) => (
          <g key={col.x}>
            <rect x={col.x} y="86" width="42" height="4" rx="2" fill={col.c} fillOpacity="0.8" />
            {col.cards.map((h, i) => (
              <g key={i}>
                <rect x={col.x} y={96 + i * 23} width="42" height={h} rx="4" fill="#F5F7FC" stroke="#E6ECF6" />
                <rect x={col.x} y={96 + i * 23} width="3" height={h} rx="1.5" fill={col.c} />
                <rect x={col.x + 8} y={101 + i * 23} width="26" height="3" rx="1.5" fill="#94A3B8" />
                <rect x={col.x + 8} y={107 + i * 23} width="16" height="3" rx="1.5" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        ))}
        <circle cx="537" cy="131" r="9" fill={GREEN} fillOpacity="0.15" />
        <path d="M533 131 l3 3 l5 -6" fill="none" stroke={GREEN} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* ANALYTICS panel (right) */}
        <g filter="url(#gx-shadow-sm)">
          <rect x="446" y="214" width="128" height="112" rx="12" fill="#FFFFFF" />
        </g>
        <PanelLabel x={460} y={236} dot={BLUE}>Analytics</PanelLabel>
        <g transform="rotate(-90 486 282)">
          <circle cx="486" cy="282" r="24" fill="none" stroke="#E8EEFA" strokeWidth="9" />
          <circle cx="486" cy="282" r="24" fill="none" stroke={BLUE} strokeWidth="9" strokeDasharray="90 151" strokeLinecap="round" />
          <circle cx="486" cy="282" r="24" fill="none" stroke={GREEN} strokeWidth="9" strokeDasharray="34 151" strokeDashoffset="-98" strokeLinecap="round" />
        </g>
        <circle cx="486" cy="282" r="12" fill="#FFFFFF" />
        <rect x="480" y="280.5" width="12" height="3" rx="1.5" fill={NAVY} />
        {[
          { y: 266, c: BLUE },
          { y: 280, c: GREEN },
          { y: 294, c: '#D5DEEE' },
        ].map((l) => (
          <g key={l.y}>
            <rect x="520" y={l.y} width="6" height="6" rx="2" fill={l.c} />
            <rect x="530" y={l.y + 1.5} width="30" height="3" rx="1.5" fill="#A3B0C4" />
          </g>
        ))}

        {/* AUTOMATION panel (bottom left) */}
        <g filter="url(#gx-shadow-sm)">
          <rect x="28" y="338" width="190" height="98" rx="12" fill="#FFFFFF" />
        </g>
        <PanelLabel x={44} y={360} dot={GREEN}>Automation</PanelLabel>
        <g fill="none" stroke="url(#gx-line)" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" className="gx-flow">
          <path d="M76 400 H 104" />
          <path d="M136 400 H 164" />
        </g>
        <rect x="46" y="384" width="32" height="32" rx="9" fill={BLUE} />
        <path d="M58 392 l9 8 l-9 8 z" fill="#FFFFFF" />
        <rect x="104" y="384" width="32" height="32" rx="9" fill={NAVY} />
        <circle cx="120" cy="400" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="3.5 2" />
        <circle cx="120" cy="400" r="2.4" fill="#FFFFFF" />
        <circle cx="181" cy="400" r="16" fill={GREEN} />
        <path d="M174 400 l5 5 l9 -10" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {[46, 104, 165].map((x) => (
          <rect key={x} x={x} y="422" width="32" height="3.5" rx="1.75" fill="#B6C2D4" />
        ))}

        {/* MOBILE app preview (bottom right) */}
        <g filter="url(#gx-shadow)">
          <rect x="392" y="330" width="92" height="170" rx="17" fill={NAVY} stroke={transparent ? '#FFFFFF' : undefined} strokeOpacity={transparent ? 0.3 : undefined} strokeWidth={transparent ? 1.5 : undefined} />
        </g>
        <rect x="397" y="335" width="82" height="160" rx="12" fill="#FFFFFF" />
        <g clipPath="url(#gx-screen)">
          <rect x="397" y="335" width="82" height="40" fill="url(#gx-phone-head)" />
          <rect x="407" y="352" width="36" height="4" rx="2" fill="#FFFFFF" />
          <rect x="407" y="361" width="22" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="405" y="383" width="66" height="34" rx="7" fill="#F5F7FC" stroke="#E6ECF6" />
          <path d="M411 409 l9 -7 l8 4 l9 -9 l9 5 l10 -8" fill="none" stroke={BLUE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {[425, 443, 461].map((y, i) => (
            <g key={y}>
              <circle cx="413" cy={y + 5} r="5" fill={[BLUE, GREEN, NAVY][i]} fillOpacity="0.85" />
              <rect x="423" y={y + 1.5} width="36" height="3.5" rx="1.75" fill="#94A3B8" />
              <rect x="423" y={y + 7} width="22" height="3" rx="1.5" fill="#CBD5E1" />
            </g>
          ))}
          <rect x="397" y="481" width="82" height="14" fill="#F3F6FC" />
          {[418, 438, 458].map((x, i) => (
            <circle key={x} cx={x} cy="488" r="2.6" fill={i === 0 ? BLUE : '#B6C2D4'} />
          ))}
        </g>
        <rect x="425" y="338" width="26" height="5" rx="2.5" fill={NAVY} />
      </g>
    </svg>
  );
}
