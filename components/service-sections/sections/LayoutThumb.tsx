/** Small page-layout thumbnails for the bento and showcase cards; they cycle by position (presentation only). */
export default function LayoutThumb({ index, className = '' }: { index: number; className?: string }) {
  const N = '#05044A', B = '#0753F6', G = '#1AB728', M = '#C3CBDD', T = '#EEF3FF';
  const patterns = [
    // business: nav, hero split, three columns
    <g key="a"><rect x="10" y="10" width="22" height="5" rx="2" fill={N} /><rect x="96" y="9" width="24" height="7" rx="3.5" fill={B} /><rect x="10" y="26" width="52" height="6" rx="2" fill={N} /><rect x="10" y="36" width="40" height="4" rx="2" fill={M} /><rect x="10" y="46" width="24" height="8" rx="4" fill={B} /><rect x="72" y="24" width="48" height="32" rx="5" fill={T} /><circle cx="90" cy="40" r="8" fill={B} /><rect x="96" y="33" width="14" height="14" rx="4" fill={G} />{[10, 48, 86].map((x) => <rect key={x} x={x} y="64" width="34" height="18" rx="3" fill="#fff" stroke="#E3E8F4" />)}</g>,
    // corporate: mega navigation, tiles grid
    <g key="b"><rect x="10" y="10" width="22" height="5" rx="2" fill={N} />{[48, 64, 80, 96].map((x) => <rect key={x} x={x} y="11" width="12" height="3" rx="1.5" fill={M} />)}<rect x="10" y="22" width="110" height="14" rx="3" fill={T} /><rect x="16" y="27" width="40" height="4" rx="2" fill={N} />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={10 + (i % 3) * 38} y={42 + Math.floor(i / 3) * 21} width="34" height="17" rx="3" fill={i === 1 ? B : '#fff'} fillOpacity={i === 1 ? 0.9 : 1} stroke="#E3E8F4" />)}</g>,
    // startup: centred hero and growth chart
    <g key="c"><rect x="10" y="10" width="22" height="5" rx="2" fill={N} /><rect x="96" y="9" width="24" height="7" rx="3.5" fill={B} /><rect x="35" y="25" width="60" height="6" rx="2" fill={N} /><rect x="43" y="35" width="44" height="4" rx="2" fill={M} /><rect x="51" y="44" width="28" height="8" rx="4" fill={G} /><rect x="10" y="60" width="110" height="24" rx="4" fill={T} /><path d="M18 78l18-6 14 3 18-9 16 2 20-10" stroke={B} strokeWidth="2" fill="none" strokeLinecap="round" /></g>,
    // service business: service rows and enquiry panel
    <g key="d"><rect x="10" y="10" width="22" height="5" rx="2" fill={N} /><rect x="96" y="9" width="24" height="7" rx="3.5" fill={B} />{[24, 40, 56, 72].map((y) => <g key={y}><rect x="10" y={y} width="66" height="12" rx="3" fill="#fff" stroke="#E3E8F4" /><rect x="15" y={y + 4} width="4" height="4" rx="1" fill={B} /><rect x="23" y={y + 5} width="32" height="2.5" rx="1.25" fill={N} /></g>)}<rect x="82" y="24" width="38" height="60" rx="4" fill={N} /><rect x="88" y="32" width="24" height="3" rx="1.5" fill="#fff" fillOpacity="0.8" /><rect x="88" y="42" width="26" height="6" rx="2" fill="#fff" fillOpacity="0.15" /><rect x="88" y="52" width="26" height="6" rx="2" fill="#fff" fillOpacity="0.15" /><rect x="88" y="66" width="26" height="8" rx="4" fill={G} /></g>,
    // landing page: single focused column with form
    <g key="e"><rect x="10" y="10" width="22" height="5" rx="2" fill={N} /><rect x="10" y="24" width="56" height="7" rx="2" fill={N} /><rect x="10" y="35" width="46" height="7" rx="2" fill={B} /><rect x="10" y="48" width="54" height="3" rx="1.5" fill={M} /><rect x="10" y="55" width="44" height="3" rx="1.5" fill={M} /><rect x="74" y="22" width="46" height="62" rx="5" fill="#fff" stroke="#E3E8F4" /><rect x="80" y="30" width="34" height="7" rx="2" fill={T} /><rect x="80" y="41" width="34" height="7" rx="2" fill={T} /><rect x="80" y="52" width="34" height="7" rx="2" fill={T} /><rect x="80" y="66" width="34" height="9" rx="4.5" fill={B} /></g>,
  ];
  return (
    <svg viewBox="0 0 130 94" aria-hidden="true" className={className} fill="none">
      <rect x="0.5" y="0.5" width="129" height="93" rx="9" fill="#F8FAFF" stroke="#E3E8F4" />
      {patterns[index % patterns.length]}
    </svg>
  );
}
