/**
 * Code-built SVG illustrations for the flexible service sections. Each is decorative-but-meaningful: role="img" with
 * the section's label, brand colours only, text inherits Poppins. Ids are prefixed per illustration (wdh-, rsp-, seo-,
 * ux-, dd-, rd-) because each appears once per page. The hero carries the page's one orchestrated load animation
 * (a wireframe being revealed as finished UI); it is CSS-only and switched off under prefers-reduced-motion.
 */
import type { IllustrationName } from '@/lib/service-sections/types';
import WebsiteWorkspace from './WebsiteWorkspace';
import WebsiteShowcase from './WebsiteShowcase';

type Props = { label: string; className?: string };

const NAVY = '#05044A';
const BLUE = '#0753F6';
const GREEN = '#1AB728';
const LINE = '#E3E8F4';
const MUTED = '#C3CBDD';

/* ---------------------------------------------------------------- hero: wireframe -> finished UI, desktop + mobile */
export function WebsiteDesignHero({ label, className }: Props) {
  return (
    <svg viewBox="6 12 598 466" role="img" aria-label={label} className={className} fill="none">
      <style>{`
        .wdh-a,.wdh-wipe,.wdh-split,.wdh-phone,.wdh-tag,.wdh-card{transform-box:fill-box}
        @media (prefers-reduced-motion: no-preference){
          .wdh-a{animation:wdh-rise .8s cubic-bezier(.22,1,.36,1) both}
          .wdh-wipe{transform-origin:0 0;animation:wdh-wipe 1.5s cubic-bezier(.65,0,.35,1) .45s both}
          .wdh-split{animation:wdh-split 1.5s cubic-bezier(.65,0,.35,1) .45s both}
          .wdh-phone{animation:wdh-rise .9s cubic-bezier(.22,1,.36,1) 1.1s both}
          .wdh-card{animation:wdh-rise .8s cubic-bezier(.22,1,.36,1) 1.35s both}
          .wdh-tag{animation:wdh-pop .5s cubic-bezier(.22,1,.36,1) both}
        }
        @keyframes wdh-rise{from{opacity:0;transform:translateY(18px)}}
        @keyframes wdh-wipe{from{transform:scaleX(0)}}
        @keyframes wdh-split{from{transform:translateX(-264px)}}
        @keyframes wdh-pop{from{opacity:0;transform:scale(.85)}}
      `}</style>
      <defs>
        <filter id="wdh-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="20" stdDeviation="18" floodColor="#000" floodOpacity="0.35" />
        </filter>
        <linearGradient id="wdh-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <clipPath id="wdh-done">
          <rect className="wdh-wipe" x="60" y="80" width="264" height="290" />
        </clipPath>
        <clipPath id="wdh-screen">
          <rect x="60" y="80" width="440" height="290" />
        </clipPath>
      </defs>

      {/* desktop width annotation */}
      <g className="wdh-a" stroke="rgba(255,255,255,0.35)" strokeWidth="1">
        <path d="M60 22v12M500 22v12M60 28h170M330 28h170" />
      </g>
      <g className="wdh-a">
        <rect x="236" y="18" width="88" height="20" rx="10" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" />
        <text x="280" y="32" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="rgba(255,255,255,0.75)">Desktop 1440</text>
      </g>

      {/* browser window */}
      <g className="wdh-a" filter="url(#wdh-shadow)">
        <rect x="60" y="50" width="440" height="320" rx="14" fill="#fff" />
        <path d="M60 64a14 14 0 0 1 14-14h412a14 14 0 0 1 14 14v16H60z" fill="#EEF2FB" />
        <circle cx="80" cy="65" r="4" fill={MUTED} />
        <circle cx="94" cy="65" r="4" fill={MUTED} />
        <circle cx="108" cy="65" r="4" fill={MUTED} />
        <rect x="180" y="58" width="200" height="14" rx="7" fill="#fff" />
        <rect x="190" y="63" width="70" height="4" rx="2" fill={MUTED} />
      </g>

      <g clipPath="url(#wdh-screen)">
        {/* wireframe layer (always underneath) */}
        <g>
          <rect x="60" y="80" width="440" height="290" fill="#F4F7FE" />
          <g stroke={BLUE} strokeOpacity="0.09">
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M${80 + (i + 1) * 33.3} 80v290`} />
            ))}
          </g>
          <g stroke={BLUE} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="4 3">
            <rect x="80" y="96" width="46" height="10" rx="3" />
            <rect x="430" y="92" width="52" height="18" rx="9" />
            <rect x="80" y="132" width="190" height="16" rx="3" />
            <rect x="80" y="154" width="150" height="16" rx="3" />
            <rect x="80" y="182" width="180" height="28" rx="3" />
            <rect x="80" y="222" width="84" height="24" rx="12" />
            <rect x="172" y="222" width="70" height="24" rx="12" />
            <rect x="300" y="124" width="182" height="130" rx="10" />
            <path d="M300 124l182 130M482 124L300 254" />
            <rect x="80" y="272" width="126" height="78" rx="8" />
            <rect x="217" y="272" width="126" height="78" rx="8" />
            <rect x="354" y="272" width="126" height="78" rx="8" />
          </g>
          <g fill={BLUE} fillOpacity="0.35">
            <rect x="250" y="99" width="22" height="4" rx="2" />
            <rect x="282" y="99" width="22" height="4" rx="2" />
            <rect x="314" y="99" width="22" height="4" rx="2" />
            <rect x="346" y="99" width="22" height="4" rx="2" />
          </g>
        </g>

        {/* finished UI layer, revealed left to right */}
        <g clipPath="url(#wdh-done)">
          <rect x="60" y="80" width="440" height="290" fill="#fff" />
          <rect x="80" y="96" width="46" height="10" rx="3" fill={NAVY} />
          <g fill={MUTED}>
            <rect x="250" y="99" width="22" height="4" rx="2" />
            <rect x="282" y="99" width="22" height="4" rx="2" />
            <rect x="314" y="99" width="22" height="4" rx="2" />
            <rect x="346" y="99" width="22" height="4" rx="2" />
          </g>
          <rect x="430" y="92" width="52" height="18" rx="9" fill={BLUE} />
          <rect x="80" y="134" width="190" height="13" rx="4" fill={NAVY} />
          <rect x="80" y="156" width="150" height="13" rx="4" fill="url(#wdh-grad)" />
          <rect x="80" y="184" width="180" height="5" rx="2.5" fill="#AEB7CC" />
          <rect x="80" y="194" width="165" height="5" rx="2.5" fill="#AEB7CC" />
          <rect x="80" y="204" width="120" height="5" rx="2.5" fill="#AEB7CC" />
          <rect x="80" y="222" width="84" height="24" rx="12" fill={BLUE} />
          <rect x="94" y="232" width="48" height="4" rx="2" fill="#fff" />
          <rect x="172.5" y="222.5" width="69" height="23" rx="11.5" stroke={MUTED} />
          <rect x="300" y="124" width="182" height="130" rx="10" fill="#EEF3FF" />
          <circle cx="362" cy="186" r="36" fill={BLUE} />
          <rect x="384" y="150" width="72" height="72" rx="16" fill={GREEN} fillOpacity="0.92" />
          <rect x="318" y="216" width="96" height="26" rx="7" fill="#fff" />
          <rect x="328" y="224" width="44" height="4" rx="2" fill={NAVY} />
          <rect x="328" y="232" width="66" height="3" rx="1.5" fill={MUTED} />
          {[80, 217, 354].map((x) => (
            <g key={x}>
              <rect x={x + 0.5} y="272.5" width="125" height="77" rx="8" fill="#F6F8FD" stroke={LINE} />
              <rect x={x + 12} y="284" width="16" height="16" rx="5" fill={BLUE} fillOpacity="0.14" />
              <rect x={x + 12} y="310" width="70" height="6" rx="3" fill={NAVY} />
              <rect x={x + 12} y="322" width="96" height="4" rx="2" fill={MUTED} />
              <rect x={x + 12} y="331" width="78" height="4" rx="2" fill={MUTED} />
            </g>
          ))}
        </g>

        {/* split handle */}
        <g className="wdh-split">
          <path d="M324 80v290" stroke={BLUE} strokeWidth="2" />
          <circle cx="324" cy="236" r="12" fill="#fff" stroke={BLUE} strokeWidth="2" />
          <path d="M320 232l-4 4 4 4M328 232l4 4-4 4" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>

      {/* annotation tags */}
      <g className="wdh-tag" style={{ animationDelay: '1.7s' }}>
        <path d="M54 141h26" stroke={GREEN} strokeWidth="1.2" />
        <rect x="18" y="131" width="36" height="20" rx="6" fill={GREEN} />
        <text x="36" y="145" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">H1</text>
      </g>
      <g className="wdh-tag" style={{ animationDelay: '1.85s' }}>
        <path d="M54 234h26" stroke={GREEN} strokeWidth="1.2" />
        <rect x="10" y="224" width="44" height="20" rx="6" fill={GREEN} />
        <text x="32" y="238" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">CTA</text>
      </g>

      {/* brand card */}
      <g className="wdh-card" filter="url(#wdh-shadow)">
        <rect x="20" y="392" width="206" height="80" rx="12" fill="#fff" />
        <text x="36" y="446" fontSize="34" fontWeight="700" fill={NAVY} letterSpacing="-1">Aa</text>
        <circle cx="106" cy="418" r="9" fill={NAVY} />
        <circle cx="130" cy="418" r="9" fill={BLUE} />
        <circle cx="154" cy="418" r="9" fill={GREEN} />
        <circle cx="178" cy="418" r="9" fill="#444444" />
        <text x="97" y="452" fontSize="11" fontWeight="600" fill="#444444">Poppins</text>
        <rect x="150" y="445" width="56" height="5" rx="2.5" fill={LINE} />
      </g>

      {/* phone */}
      <g className="wdh-phone">
        <g filter="url(#wdh-shadow)">
          <rect x="470" y="186" width="128" height="250" rx="22" fill="#1C1B6E" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
          <rect x="478" y="196" width="112" height="230" rx="15" fill="#fff" />
        </g>
        <rect x="517" y="202" width="34" height="6" rx="3" fill="#1C1B6E" />
        <rect x="490" y="218" width="30" height="7" rx="2" fill={NAVY} />
        <path d="M566 218h12M566 222h12M566 226h12" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" />
        <rect x="490" y="242" width="86" height="9" rx="3" fill={NAVY} />
        <rect x="490" y="256" width="66" height="9" rx="3" fill="url(#wdh-grad)" />
        <rect x="490" y="273" width="86" height="4" rx="2" fill="#AEB7CC" />
        <rect x="490" y="281" width="72" height="4" rx="2" fill="#AEB7CC" />
        <rect x="490" y="295" width="88" height="20" rx="10" fill={BLUE} />
        <rect x="490" y="325" width="88" height="56" rx="8" fill="#EEF3FF" />
        <circle cx="520" cy="353" r="15" fill={BLUE} />
        <rect x="532" y="338" width="30" height="30" rx="8" fill={GREEN} fillOpacity="0.92" />
        <rect x="490" y="391" width="88" height="26" rx="6" fill="#F6F8FD" stroke={LINE} />
      </g>
      <g className="wdh-tag" style={{ animationDelay: '1.95s' }}>
        <path d="M470 458v10M598 458v10M470 463h22M576 463h22" stroke="rgba(255,255,255,0.35)" />
        <rect x="494" y="453" width="80" height="20" rx="10" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" />
        <text x="534" y="467" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="rgba(255,255,255,0.75)">Mobile 390</text>
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- responsive: one layout across three devices */
function SiteBlocks({ x, y, w, cols }: { x: number; y: number; w: number; cols: 1 | 2 | 3 }) {
  const pad = cols === 1 ? 8 : 12;
  const inner = w - pad * 2;
  const gap = 6;
  const cw = (inner - gap * (cols - 1)) / cols;
  const heroH = cols === 3 ? 64 : 46;
  return (
    <g>
      <rect x={x + pad} y={y + 8} width={cols === 1 ? 20 : 28} height="6" rx="2" fill={NAVY} />
      {cols === 1 ? (
        <path d={`M${x + w - pad - 10} ${y + 9}h10M${x + w - pad - 10} ${y + 13}h10`} stroke={NAVY} strokeWidth="1.4" strokeLinecap="round" />
      ) : (
        <rect x={x + w - pad - 22} y={y + 7} width="22" height="8" rx="4" fill={BLUE} />
      )}
      {cols === 3 ? (
        <>
          <rect x={x + pad} y={y + 28} width={inner * 0.42} height="8" rx="2.5" fill={NAVY} />
          <rect x={x + pad} y={y + 40} width={inner * 0.32} height="8" rx="2.5" fill={BLUE} />
          <rect x={x + pad} y={y + 54} width={inner * 0.4} height="3.5" rx="1.75" fill={MUTED} />
          <rect x={x + pad} y={y + 61} width={inner * 0.34} height="3.5" rx="1.75" fill={MUTED} />
          <rect x={x + pad} y={y + 72} width="40" height="12" rx="6" fill={BLUE} />
          <rect x={x + pad + inner * 0.52} y={y + 24} width={inner * 0.48} height={heroH} rx="6" fill="#EEF3FF" />
          <circle cx={x + pad + inner * 0.68} cy={y + 24 + heroH / 2} r="16" fill={BLUE} />
          <rect x={x + pad + inner * 0.74} y={y + 24 + heroH / 2 - 14} width="30" height="30" rx="7" fill={GREEN} fillOpacity="0.9" />
        </>
      ) : (
        <>
          <rect x={x + pad} y={y + 24} width={inner * 0.8} height="7" rx="2.5" fill={NAVY} />
          <rect x={x + pad} y={y + 35} width={inner * 0.6} height="7" rx="2.5" fill={BLUE} />
          <rect x={x + pad} y={y + 48} width={inner} height="3" rx="1.5" fill={MUTED} />
          <rect x={x + pad} y={y + 56} width={cols === 1 ? inner : 40} height="11" rx="5.5" fill={BLUE} />
          <rect x={x + pad} y={y + 74} width={inner} height={heroH - 6} rx="5" fill="#EEF3FF" />
          <circle cx={x + pad + inner * 0.4} cy={y + 74 + (heroH - 6) / 2} r="11" fill={BLUE} />
          <rect x={x + pad + inner * 0.5} y={y + 74 + (heroH - 6) / 2 - 10} width="20" height="20" rx="5" fill={GREEN} fillOpacity="0.9" />
        </>
      )}
      {Array.from({ length: cols === 1 ? 2 : cols === 2 ? 4 : 3 }, (_, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const top = y + (cols === 3 ? 100 : 74 + heroH + 6) + row * 40;
        return (
          <g key={i}>
            <rect x={x + pad + col * (cw + gap) + 0.5} y={top + 0.5} width={cw - 1} height="33" rx="4" fill="#F6F8FD" stroke={LINE} />
            <rect x={x + pad + col * (cw + gap) + 6} y={top + 7} width="8" height="8" rx="2.5" fill={BLUE} fillOpacity="0.18" />
            <rect x={x + pad + col * (cw + gap) + 6} y={top + 20} width={Math.min(cw - 12, 50)} height="3.5" rx="1.75" fill={NAVY} />
          </g>
        );
      })}
    </g>
  );
}

export function ResponsiveDevices({ label, className }: Props) {
  return (
    <svg viewBox="0 0 560 420" role="img" aria-label={label} className={className} fill="none">
      <defs>
        <filter id="rsp-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor={NAVY} floodOpacity="0.16" />
        </filter>
      </defs>
      {/* desktop */}
      <g filter="url(#rsp-shadow)">
        <rect x="90" y="20" width="380" height="240" rx="12" fill={NAVY} />
        <rect x="100" y="30" width="360" height="212" rx="5" fill="#fff" />
      </g>
      <SiteBlocks x={100} y={30} w={360} cols={3} />
      <path d="M252 260h56l12 34h-80z" fill="#C9D1E4" />
      <rect x="212" y="292" width="136" height="8" rx="4" fill="#AEB7CC" />
      {/* tablet */}
      <g filter="url(#rsp-shadow)">
        <rect x="384" y="138" width="160" height="232" rx="16" fill={NAVY} />
        <rect x="392" y="148" width="144" height="212" rx="7" fill="#fff" />
      </g>
      <SiteBlocks x={392} y={148} w={144} cols={2} />
      {/* phone */}
      <g filter="url(#rsp-shadow)">
        <rect x="22" y="188" width="100" height="196" rx="18" fill={NAVY} />
        <rect x="29" y="200" width="86" height="176" rx="10" fill="#fff" />
      </g>
      <SiteBlocks x={29} y={200} w={86} cols={1} />
      {/* breakpoint labels */}
      <g fontSize="11" fontWeight="600" textAnchor="middle">
        <text x="280" y="322" fill={NAVY}>Desktop <tspan fill={BLUE}>1440</tspan></text>
        <text x="464" y="392" fill={NAVY}>Tablet <tspan fill={BLUE}>768</tspan></text>
        <text x="72" y="406" fill={NAVY}>Mobile <tspan fill={BLUE}>390</tspan></text>
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- SEO: sitemap hierarchy, internal links, result */
export function SeoStructure({ label, className }: Props) {
  const l2 = [
    { cx: 110, t: 'Services' },
    { cx: 260, t: 'About' },
    { cx: 410, t: 'Insights' },
  ];
  const l3 = [
    { cx: 62, t: 'Web design' },
    { cx: 160, t: 'SEO' },
    { cx: 260, t: 'Our team' },
    { cx: 362, t: 'Guides' },
    { cx: 460, t: 'Blog' },
  ];
  return (
    <svg viewBox="0 0 520 420" role="img" aria-label={label} className={className} fill="none">
      <defs>
        <pattern id="seo-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0v20" stroke={BLUE} strokeOpacity="0.07" />
        </pattern>
        <filter id="seo-shadow" x="-20%" y="-30%" width="140%" height="170%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor={NAVY} floodOpacity="0.12" />
        </filter>
        <marker id="seo-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0l8 4-8 4z" fill={GREEN} />
        </marker>
      </defs>
      <rect width="520" height="420" rx="18" fill="url(#seo-grid)" />
      {/* search result */}
      <g filter="url(#seo-shadow)">
        <rect x="120" y="22" width="320" height="80" rx="12" fill="#fff" />
      </g>
      <rect x="120.5" y="22.5" width="319" height="79" rx="11.5" stroke={LINE} />
      <circle cx="146" cy="44" r="8" fill={BLUE} fillOpacity="0.15" />
      <circle cx="146" cy="44" r="3.5" fill={BLUE} />
      <rect x="160" y="41" width="120" height="5" rx="2.5" fill={GREEN} />
      <rect x="138" y="58" width="236" height="9" rx="3" fill={BLUE} />
      <rect x="138" y="74" width="282" height="4" rx="2" fill={MUTED} />
      <rect x="138" y="83" width="210" height="4" rx="2" fill={MUTED} />
      {/* tree connectors */}
      <g stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.5">
        <path d="M260 102v20" strokeDasharray="3 3" />
        <path d="M260 174v22M110 196h300M110 196v18M260 196v18M410 196v18" />
        <path d="M110 246v14M62 260h98M62 260v14M160 260v14" />
        <path d="M260 246v28" />
        <path d="M410 246v14M362 260h98M362 260v14M460 260v14" />
      </g>
      {/* root */}
      <rect x="208" y="122" width="104" height="52" rx="10" fill={NAVY} />
      <text x="260" y="145" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">Home</text>
      <text x="260" y="161" textAnchor="middle" fontSize="9.5" fontWeight="600" fill={GREEN}>H1</text>
      {l2.map((n) => (
        <g key={n.t}>
          <rect x={n.cx - 54} y="214.75" width="108" height="31.5" rx="8" fill="#fff" stroke={BLUE} strokeWidth="1.5" />
          <text x={n.cx} y="234.5" textAnchor="middle" fontSize="11.5" fontWeight="600" fill={NAVY}>{n.t}</text>
        </g>
      ))}
      {l3.map((n) => (
        <g key={n.t}>
          <rect x={n.cx - 45} y="274" width="90" height="28" rx="7" fill="#EEF3FF" />
          <text x={n.cx} y="292" textAnchor="middle" fontSize="10.5" fontWeight="600" fill={BLUE}>{n.t}</text>
        </g>
      ))}
      {/* internal links */}
      <path d="M62 302c10 70 270 76 300 0" stroke={GREEN} strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#seo-arrow)" markerStart="url(#seo-arrow)" />
      <path d="M160 302c14 40 86 40 100 0" stroke={GREEN} strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#seo-arrow)" />
      <rect x="196" y="352" width="128" height="24" rx="12" fill="#fff" stroke={GREEN} strokeOpacity="0.5" />
      <text x="260" y="368" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#138A1E">Internal links</text>
    </svg>
  );
}

/* ---------------------------------------------------------------- UI/UX: wireframe + user journey + hierarchy + IA */
export function UiUxWireframe({ label, className }: Props) {
  const stops = [
    { x: 92, y: 84, t: 'Enter', lx: 112 },
    { x: 262, y: 150, t: 'Explore', lx: 196 },
    { x: 108, y: 262, t: 'Evaluate', lx: 128 },
    { x: 238, y: 336, t: 'Act', lx: 174 },
  ];
  return (
    <svg viewBox="0 0 560 400" role="img" aria-label={label} className={className} fill="none">
      <defs>
        <filter id="ux-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor={NAVY} floodOpacity="0.13" />
        </filter>
      </defs>
      {/* wireframe page */}
      <g filter="url(#ux-shadow)">
        <rect x="30" y="30" width="300" height="344" rx="14" fill="#fff" />
      </g>
      <g stroke={MUTED} strokeWidth="1.3">
        <rect x="50" y="50" width="40" height="10" rx="3" />
        <path d="M200 55h20M228 55h20M256 55h20" />
        <rect x="50" y="80" width="130" height="12" rx="3" />
        <rect x="50" y="98" width="100" height="12" rx="3" />
        <path d="M50 122h120M50 130h96" />
        <rect x="200" y="78" width="110" height="96" rx="8" />
        <path d="M200 78l110 96M310 78L200 174" />
        <rect x="50" y="196" width="80" height="70" rx="6" />
        <rect x="140" y="196" width="80" height="70" rx="6" />
        <rect x="230" y="196" width="80" height="70" rx="6" />
      </g>
      <rect x="160" y="322" width="120" height="30" rx="15" fill={BLUE} />
      <rect x="186" y="335" width="68" height="4" rx="2" fill="#fff" />
      {/* journey path */}
      <path d="M92 84C200 70 300 110 262 150S130 200 108 262s110 30 130 74" stroke={BLUE} strokeWidth="1.8" strokeDasharray="2 6" strokeLinecap="round" />
      {stops.map((s, i) => (
        <g key={s.t}>
          <circle cx={s.x} cy={s.y} r="12" fill={i === stops.length - 1 ? GREEN : BLUE} stroke="#fff" strokeWidth="3" />
          <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{i + 1}</text>
          <rect x={s.lx - 4} y={s.y - 30} width={s.t.length * 6.6 + 16} height="18" rx="9" fill={NAVY} />
          <text x={s.lx + 4} y={s.y - 18} fontSize="10" fontWeight="600" fill="#fff">{s.t}</text>
        </g>
      ))}
      {/* cursor on CTA */}
      <path d="M270 340l0 22 6-6 5 10 4-2-5-10 8-1z" fill={NAVY} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />

      {/* visual hierarchy card */}
      <g filter="url(#ux-shadow)">
        <rect x="356" y="30" width="176" height="160" rx="14" fill="#fff" />
      </g>
      <text x="374" y="56" fontSize="11" fontWeight="700" fill={NAVY}>Visual hierarchy</text>
      {[
        { t: 'H1', w: 110, h: 12, c: NAVY, y: 74 },
        { t: 'H2', w: 88, h: 9, c: BLUE, y: 102 },
        { t: 'H3', w: 70, h: 7, c: BLUE, y: 126 },
        { t: 'Body', w: 104, h: 4, c: MUTED, y: 150 },
      ].map((r) => (
        <g key={r.t}>
          <text x="374" y={r.y + r.h - 1} fontSize="9.5" fontWeight="600" fill="#6B7390">{r.t}</text>
          <rect x="408" y={r.y} width={r.w} height={r.h} rx={Math.min(3, r.h / 2)} fill={r.c} />
        </g>
      ))}
      <rect x="408" y="160" width="84" height="4" rx="2" fill={MUTED} />

      {/* information architecture card */}
      <g filter="url(#ux-shadow)">
        <rect x="356" y="210" width="176" height="164" rx="14" fill="#fff" />
      </g>
      <text x="374" y="236" fontSize="11" fontWeight="700" fill={NAVY}>Information architecture</text>
      <g stroke={BLUE} strokeOpacity="0.45" strokeWidth="1.3">
        <path d="M444 262v18M392 280h104M392 280v16M444 280v16M496 280v16M392 314v14M376 328h32M376 328v12M408 328v12M496 314v26" />
      </g>
      <rect x="426" y="250" width="36" height="14" rx="4" fill={NAVY} />
      {[392, 444, 496].map((x) => (
        <rect key={x} x={x - 16} y="296" width="32" height="18" rx="4" fill="#fff" stroke={BLUE} strokeWidth="1.3" />
      ))}
      {[376, 408, 496].map((x) => (
        <rect key={x} x={x - 12} y="340" width="24" height="14" rx="4" fill="#EEF3FF" />
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------------- design + development: system -> code -> website */
export function DesignDevelopment({ label, className }: Props) {
  const code: [number, string, number][][] = [
    [[0, '#8DB4FF', 46], [52, 'rgba(255,255,255,0.55)', 60]],
    [[14, GREEN, 38], [58, 'rgba(255,255,255,0.55)', 70]],
    [[14, GREEN, 30], [50, '#8DB4FF', 54], [110, 'rgba(255,255,255,0.35)', 30]],
    [[28, 'rgba(255,255,255,0.55)', 90]],
    [[28, '#8DB4FF', 40], [74, GREEN, 56]],
    [[14, 'rgba(255,255,255,0.55)', 24]],
    [[0, 'rgba(255,255,255,0.55)', 14]],
    [],
    [[0, '#8DB4FF', 58], [64, 'rgba(255,255,255,0.35)', 74]],
    [[14, GREEN, 66]],
  ];
  return (
    <svg viewBox="0 0 520 430" role="img" aria-label={label} className={className} fill="none">
      <defs>
        <filter id="dd-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#000" floodOpacity="0.35" />
        </filter>
        <marker id="dd-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0l8 4-8 4z" fill={GREEN} />
        </marker>
      </defs>
      {/* design system artboard */}
      <g filter="url(#dd-shadow)">
        <rect x="10" y="20" width="236" height="262" rx="14" fill="#fff" />
      </g>
      <text x="30" y="48" fontSize="11.5" fontWeight="700" fill={NAVY}>Design system</text>
      {[NAVY, BLUE, GREEN, '#444444'].map((c, i) => (
        <rect key={c} x={30 + i * 44} y="62" width="36" height="36" rx="9" fill={c} />
      ))}
      <text x="30" y="156" fontSize="44" fontWeight="700" fill={NAVY} letterSpacing="-1.5">Aa</text>
      <rect x="104" y="120" width="116" height="9" rx="3" fill={NAVY} />
      <rect x="104" y="136" width="92" height="6" rx="3" fill="#444444" />
      <rect x="104" y="149" width="70" height="4" rx="2" fill={MUTED} />
      <rect x="30" y="178" width="96" height="28" rx="14" fill={BLUE} />
      <rect x="50" y="190" width="56" height="4" rx="2" fill="#fff" />
      <rect x="134.75" y="178.75" width="88.5" height="26.5" rx="13.25" stroke={MUTED} strokeWidth="1.5" />
      <text x="30" y="236" fontSize="9.5" fontWeight="600" fill="#6B7390">Spacing</text>
      {[8, 12, 16, 24].map((s, i) => (
        <rect key={s} x={[30, 46, 66, 90][i]} y={262 - s} width={s} height={s} rx="2" fill={GREEN} fillOpacity="0.15" stroke={GREEN} strokeWidth="1.2" />
      ))}
      {/* handoff connector */}
      <path d="M223 192h76" stroke={GREEN} strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#dd-arrow)" />
      <circle cx="262" cy="192" r="5" fill={GREEN} />
      {/* code editor */}
      <g filter="url(#dd-shadow)">
        <rect x="300" y="96" width="210" height="248" rx="14" fill="#100F5E" />
      </g>
      <rect x="300.5" y="96.5" width="209" height="247" rx="13.5" stroke="rgba(255,255,255,0.14)" />
      <circle cx="320" cy="116" r="4" fill="rgba(255,255,255,0.25)" />
      <circle cx="334" cy="116" r="4" fill="rgba(255,255,255,0.25)" />
      <circle cx="348" cy="116" r="4" fill="rgba(255,255,255,0.25)" />
      <text x="368" y="120" fontSize="10.5" fontWeight="500" fill="rgba(255,255,255,0.6)">Button.tsx</text>
      <path d="M300 132h210" stroke="rgba(255,255,255,0.1)" />
      {code.map((line, i) => (
        <g key={i}>
          <text x="314" y={156 + i * 18} fontSize="9" fill="rgba(255,255,255,0.28)">{i + 1}</text>
          {line.map(([x, c, w], j) => (
            <rect key={j} x={334 + x} y={150 + i * 18} width={w} height="6" rx="3" fill={c} />
          ))}
        </g>
      ))}
      {/* result: working website */}
      <path d="M404 344c0 34-60 46-142 46" stroke={GREEN} strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#dd-arrow)" />
      <g filter="url(#dd-shadow)">
        <rect x="10" y="306" width="246" height="112" rx="12" fill="#fff" />
      </g>
      <path d="M10 318a12 12 0 0 1 12-12h222a12 12 0 0 1 12 12v8H10z" fill="#EEF2FB" />
      <circle cx="24" cy="316" r="3" fill={MUTED} />
      <circle cx="34" cy="316" r="3" fill={MUTED} />
      <rect x="26" y="340" width="96" height="9" rx="3" fill={NAVY} />
      <rect x="26" y="354" width="72" height="9" rx="3" fill={BLUE} />
      <rect x="26" y="376" width="58" height="18" rx="9" fill={BLUE} />
      <rect x="146" y="336" width="94" height="66" rx="8" fill="#EEF3FF" />
      <circle cx="180" cy="369" r="16" fill={BLUE} />
      <rect x="192" y="353" width="32" height="32" rx="8" fill={GREEN} fillOpacity="0.92" />
      <circle cx="232" cy="316" r="3.5" fill={GREEN} />
    </svg>
  );
}

/* ---------------------------------------------------------------- redesign: before and after (used by compare) */
export function RedesignBefore(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 640 400" aria-hidden="true" fill="none" preserveAspectRatio="xMidYMid slice" {...props}>
      <rect width="640" height="400" fill="#E4E4E4" />
      <rect width="640" height="58" fill="#7A8296" />
      <rect x="16" y="12" width="120" height="34" fill="#B9BFCC" stroke="#5E6577" strokeWidth="2" />
      <text x="76" y="34" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" fill="#3B4150">WELCOME!!</text>
      {[300, 370, 440, 510].map((x) => (
        <g key={x}>
          <rect x={x} y="20" width="60" height="18" fill="#C8CCD6" stroke="#5E6577" />
          <rect x={x + 10} y="27" width="40" height="4" fill="#3355CC" />
        </g>
      ))}
      <rect y="58" width="640" height="18" fill="#F3E28A" />
      <rect x="40" y="65" width="420" height="4" fill="#A08A1E" />
      <rect x="12" y="88" width="132" height="300" fill="#D2D2D2" stroke="#9A9A9A" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x="24" y={102 + i * 24} width={70 + ((i * 17) % 36)} height="4" fill="#3355CC" />
      ))}
      <rect x="156" y="88" width="472" height="300" fill="#F2F2F2" stroke="#B5B5B5" />
      <text x="392" y="114" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fill="#555">Welcome to our Home Page</text>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x="172" y={128 + i * 9} width={440 - (i % 3) * 30} height="3.5" fill="#9B9B9B" />
      ))}
      {[172, 324, 476].map((x) => (
        <g key={x} stroke="#A9A9A9">
          <rect x={x} y="192" width="136" height="84" fill="#DADADA" />
          <path d={`M${x} 192l136 84M${x + 136} 192L${x} 276`} />
        </g>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x="172" y={292 + i * 9} width={430 - (i % 2) * 60} height="3.5" fill="#9B9B9B" />
      ))}
      <rect x="172" y="346" width="70" height="22" fill="#C8CCD6" stroke="#5E6577" strokeWidth="2" />
      <rect x="250" y="346" width="70" height="22" fill="#C8CCD6" stroke="#5E6577" strokeWidth="2" />
      <rect x="540" y="350" width="72" height="18" fill="#222" />
      <text x="576" y="363" textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#3BFF3B">004213</text>
    </svg>
  );
}

export function RedesignAfter(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 640 400" aria-hidden="true" fill="none" preserveAspectRatio="xMidYMid slice" {...props}>
      <defs>
        <linearGradient id="rd-grad" x1="0" x2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="#fff" />
      <rect x="40" y="26" width="64" height="14" rx="4" fill={NAVY} />
      {[318, 362, 406, 450].map((x) => (
        <rect key={x} x={x} y="31" width="30" height="5" rx="2.5" fill={MUTED} />
      ))}
      <rect x="512" y="22" width="88" height="24" rx="12" fill={BLUE} />
      <rect x="40" y="84" width="260" height="164" rx="16" fill="#EEF3FF" />
      <circle cx="130" cy="166" r="46" fill={BLUE} />
      <rect x="160" y="120" width="92" height="92" rx="20" fill={GREEN} fillOpacity="0.92" />
      <rect x="64" y="206" width="120" height="30" rx="8" fill="#fff" />
      <rect x="76" y="215" width="56" height="5" rx="2.5" fill={NAVY} />
      <rect x="76" y="225" width="84" height="4" rx="2" fill={MUTED} />
      <rect x="350" y="96" width="250" height="20" rx="5" fill={NAVY} />
      <rect x="350" y="124" width="200" height="20" rx="5" fill="url(#rd-grad)" />
      <rect x="350" y="160" width="236" height="6" rx="3" fill="#AEB7CC" />
      <rect x="350" y="173" width="212" height="6" rx="3" fill="#AEB7CC" />
      <rect x="350" y="200" width="112" height="34" rx="17" fill={BLUE} />
      <rect x="372" y="215" width="68" height="5" rx="2.5" fill="#fff" />
      <rect x="472.75" y="200.75" width="94.5" height="32.5" rx="16.25" stroke={MUTED} strokeWidth="1.5" />
      {[40, 230, 420].map((x) => (
        <g key={x}>
          <rect x={x + 0.5} y="280.5" width="179" height="91" rx="12" fill="#F6F8FD" stroke={LINE} />
          <rect x={x + 18} y="298" width="22" height="22" rx="7" fill={BLUE} fillOpacity="0.14" />
          <rect x={x + 18} y="332" width="96" height="7" rx="3.5" fill={NAVY} />
          <rect x={x + 18} y="347" width="136" height="4.5" rx="2.25" fill={MUTED} />
        </g>
      ))}
    </svg>
  );
}

/** Static before/after (for contexts without the interactive compare): both halves side by side. */
export function RedesignBeforeAfter({ label, className }: Props) {
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label={label} className={className}>
      <defs>
        <clipPath id="rd-left"><rect width="320" height="400" /></clipPath>
        <clipPath id="rd-right"><rect x="320" width="320" height="400" /></clipPath>
      </defs>
      <g clipPath="url(#rd-left)"><RedesignBefore width="640" height="400" /></g>
      <g clipPath="url(#rd-right)"><RedesignAfter width="640" height="400" /></g>
      <path d="M320 0v400" stroke={BLUE} strokeWidth="3" />
    </svg>
  );
}

export const ILLUSTRATIONS: Record<IllustrationName, (p: Props) => React.JSX.Element> = {
  'website-design-hero': WebsiteDesignHero,
  'responsive-devices': ResponsiveDevices,
  'seo-structure': SeoStructure,
  'uiux-wireframe': UiUxWireframe,
  'redesign-before-after': RedesignBeforeAfter,
  'design-development': DesignDevelopment,
  'website-workspace': WebsiteWorkspace,
  'website-showcase': WebsiteShowcase,
};
