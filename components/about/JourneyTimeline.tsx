'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';

/** One milestone of the About page "Our Journey" timeline. The content is passed in unchanged by the page. */
export interface JourneyMilestone {
  badge: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  visual: 'laptop' | 'growth' | 'office' | 'campus';
  /** Badge colour on light cards; the highlighted card always uses green. */
  tone: 'accent' | 'primary';
  /** Dark navy "today" card. */
  highlight?: boolean;
}

const NAVY = '#05044A';
const BLUE = '#0753F6';
const GREEN = '#1AB728';

// useLayoutEffect warns during SSR; fall back to useEffect on the server.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Alternating milestone cards around a gently curved vertical line (from 768px). Below 768px the line runs down the left
 * and every card sits to its right. The curve is drawn from the measured marker centres (recomputed on resize), so it
 * always passes through each marker whatever the card heights; between markers it bows slightly to alternate sides.
 */
export default function JourneyTimeline({ milestones }: { milestones: JourneyMilestone[] }) {
  const reduceMotion = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [geo, setGeo] = useState<{ d: string; w: number; h: number; start: [number, number]; end: [number, number] } | null>(null);
  const [active, setActive] = useState<Set<number>>(() => new Set());

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const box = wrap.getBoundingClientRect();
    const pts = markerRefs.current
      .filter((m): m is HTMLSpanElement => !!m)
      .map((m) => {
        const r = m.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] as [number, number];
      });
    if (pts.length < 2) return;
    const amp = box.width >= 720 ? 28 : 10; // curve bow: gentle on desktop, subtle on mobile
    const lead = 44; // line runs a little above the first and below the last marker
    const start: [number, number] = [pts[0][0], Math.max(4, pts[0][1] - lead)];
    const end: [number, number] = [pts[pts.length - 1][0], Math.min(box.height - 4, pts[pts.length - 1][1] + lead)];
    const all = [start, ...pts, end];
    let d = `M ${start[0]} ${start[1]}`;
    for (let i = 1; i < all.length; i++) {
      const [x0, y0] = all[i - 1];
      const [x1, y1] = all[i];
      const dy = y1 - y0;
      // Straight lead-in and lead-out to the end dots; the bow alternates sides between markers.
      const bow = i === 1 || i === all.length - 1 ? 0 : (i % 2 === 0 ? -1 : 1) * amp;
      d += ` C ${x0 + bow} ${y0 + dy * 0.35}, ${x1 + bow} ${y1 - dy * 0.35}, ${x1} ${y1}`;
    }
    setGeo({ d, w: box.width, h: box.height, start, end });
  }, []);

  useIsoLayoutEffect(() => {
    measure();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div ref={wrapRef} className="relative mx-auto max-w-5xl pl-14 md:pl-0">
      {/* Curved timeline line, behind the cards and markers. */}
      {geo && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${geo.w} ${geo.h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="journey-line" gradientUnits="userSpaceOnUse" x1="0" y1={geo.start[1]} x2="0" y2={geo.end[1]}>
              <stop offset="0" stopColor={BLUE} />
              <stop offset="1" stopColor={GREEN} />
            </linearGradient>
          </defs>
          <path d={geo.d} fill="none" stroke="url(#journey-line)" strokeWidth="3" strokeLinecap="round" />
          <circle cx={geo.start[0]} cy={geo.start[1]} r="5" fill={BLUE} />
          <circle cx={geo.end[0]} cy={geo.end[1]} r="5" fill={GREEN} />
        </svg>
      )}

      <ol className="relative space-y-5 md:space-y-0">
        {milestones.map((m, i) => {
          const right = i % 2 === 1;
          const Icon = m.icon;
          const isActive = active.has(i);
          return (
            <motion.li
              key={m.title}
              className={`relative md:w-[calc(50%-3rem)] ${right ? 'md:ml-auto' : ''} ${i > 0 ? 'md:-mt-16' : ''}`}
              // The server render starts hidden, so the reveal trigger must always be present; with reduced motion it
              // simply completes instantly (no slide), instead of being removed (which would leave the card invisible).
              initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut' }}
              onViewportEnter={() => setActive((prev) => (prev.has(i) ? prev : new Set(prev).add(i)))}
            >
              {/* Marker on the line: left of the card on phones; centred between the columns from 768px. */}
              <span
                ref={(el) => {
                  markerRefs.current[i] = el;
                }}
                aria-hidden="true"
                className={`absolute top-6 -left-[3.125rem] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-[0_6px_16px_-6px_rgba(5,4,74,0.35)] ring-1 transition-[box-shadow,color] duration-500 md:top-1/2 md:h-11 md:w-11 md:-translate-y-1/2 ${
                  right ? 'md:-left-[4.375rem]' : 'md:left-auto md:-right-[4.375rem]'
                } ${isActive ? 'ring-primary/40 shadow-[0_0_0_6px_rgba(7,83,246,0.10),0_6px_16px_-6px_rgba(5,4,74,0.35)]' : 'ring-gray-200'}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>

              <MilestoneCard m={m} />
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

function MilestoneCard({ m }: { m: JourneyMilestone }) {
  const dark = !!m.highlight;
  const badge = dark
    ? 'text-accent bg-accent/20'
    : m.tone === 'accent'
      ? 'text-accent bg-accent/10'
      : 'text-primary bg-primary/10';
  return (
    <div
      className={`relative overflow-hidden rounded-box-lg border p-5 md:p-6 ${
        dark
          ? 'border-white/10 bg-[#05044A] text-white shadow-[0_18px_40px_-18px_rgba(5,4,74,0.7)]'
          : 'border-gray-100 bg-white shadow-[0_12px_32px_-18px_rgba(5,4,74,0.28)]'
      }`}
    >
      {dark && <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/35 blur-3xl" />}
      <div className="relative flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <span className={`mb-3 inline-block rounded-full px-2.5 py-1 text-[12px] sm:text-[10px] font-black uppercase tracking-widest ${badge}`}>{m.badge}</span>
          <h3 className={`mb-2 text-lg font-bold leading-snug md:text-xl ${dark ? 'text-white' : 'text-dark'}`}>{m.title}</h3>
          <p className={`text-sm leading-relaxed ${dark ? 'text-white/75' : 'text-gray-500'}`}>{m.desc}</p>
        </div>
        {/* Decorative illustration (not a photograph); hidden where the cards are narrow (phones under 640px, 768-1023px). */}
        <div aria-hidden="true" className="hidden w-24 shrink-0 self-center sm:block md:hidden lg:block lg:w-28">
          {VISUALS[m.visual]}
        </div>
      </div>
    </div>
  );
}

/* Small decorative SVG illustrations in brand colours. */
const VISUALS: Record<JourneyMilestone['visual'], ReactNode> = {
  // Freelance beginnings: a laptop with code lines.
  laptop: (
    <svg viewBox="0 0 120 96" className="h-auto w-full">
      <defs>
        <linearGradient id="jv-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={NAVY} />
          <stop offset="1" stopColor="#14135f" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="88" rx="50" ry="5" fill={NAVY} opacity="0.08" />
      <rect x="20" y="14" width="80" height="54" rx="6" fill="url(#jv-screen)" />
      <rect x="25" y="19" width="70" height="44" rx="3" fill="#0b0a3a" />
      {[[30, 26, 22, GREEN], [30, 33, 34, BLUE], [36, 40, 26, '#6E9BFF'], [36, 47, 18, GREEN], [30, 54, 30, BLUE]].map(([x, y, w, c], k) => (
        <rect key={k} x={x as number} y={y as number} width={w as number} height="3.5" rx="1.75" fill={c as string} />
      ))}
      <path d="M10 70 h100 l-8 10 H18 z" fill="#d7ddea" />
      <rect x="50" y="72" width="20" height="3" rx="1.5" fill="#b4bdd0" />
    </svg>
  ),
  // Referral growth: rising bars, an arrow and two people.
  growth: (
    <svg viewBox="0 0 120 96" className="h-auto w-full">
      <defs>
        <linearGradient id="jv-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4F86FF" />
          <stop offset="1" stopColor={BLUE} />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="88" rx="50" ry="5" fill={NAVY} opacity="0.08" />
      {[[22, 58, 26], [40, 48, 36], [58, 36, 48], [76, 24, 60]].map(([x, y, h], k) => (
        <rect key={k} x={x} y={y} width="14" height={h} rx="3" fill="url(#jv-bar)" />
      ))}
      <path d="M16 54 C 40 46, 62 34, 92 12" fill="none" stroke={GREEN} strokeWidth="5" strokeLinecap="round" />
      <path d="M84 10 L 96 9 L 93 21 Z" fill={GREEN} />
      <circle cx="46" cy="68" r="7" fill="#dbe6ff" />
      <path d="M34 86 a12 10 0 0 1 24 0 z" fill="#dbe6ff" />
      <circle cx="66" cy="66" r="8" fill="#ffffff" stroke="#c9d6f5" />
      <path d="M52 86 a14 11 0 0 1 28 0 z" fill="#ffffff" stroke="#c9d6f5" />
    </svg>
  ),
  // First office: a glass office building.
  office: (
    <svg viewBox="0 0 120 96" className="h-auto w-full">
      <ellipse cx="60" cy="90" rx="50" ry="4.5" fill={NAVY} opacity="0.08" />
      <path d="M26 88 V22 L70 10 V88 Z" fill="#5f7fb8" />
      <path d="M70 10 L96 20 V88 H70 Z" fill="#3e5c97" />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <rect key={`${r}-${c}`} x={31 + c * 9.5} y={26 + r * 10} width="7" height="6" rx="1" fill={(r + c) % 3 === 0 ? '#cfe0ff' : '#9fbbe8'} />
        )),
      )}
      {Array.from({ length: 6 }, (_, r) => (
        <rect key={r} x="75" y={26 + r * 10} width="16" height="6" rx="1" fill="#7f9fd6" />
      ))}
      <rect x="40" y="78" width="14" height="10" rx="1" fill="#1e2f5c" />
      <circle cx="18" cy="82" r="7" fill={GREEN} opacity="0.85" />
      <circle cx="104" cy="83" r="6" fill={GREEN} opacity="0.85" />
    </svg>
  ),
  // Today: an office campus at night (for the dark card).
  campus: (
    <svg viewBox="0 0 120 96" className="h-auto w-full">
      <ellipse cx="60" cy="90" rx="50" ry="4.5" fill="#000" opacity="0.25" />
      <path d="M22 88 V26 L66 14 V88 Z" fill="#1d2a6b" />
      <path d="M66 14 L98 24 V88 H66 Z" fill="#14205a" />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <rect key={`${r}-${c}`} x={27 + c * 9.5} y={30 + r * 9.5} width="7" height="5.5" rx="1" fill={(r * 3 + c) % 4 === 0 ? '#ffd27a' : '#6E9BFF'} opacity={(r * 3 + c) % 4 === 0 ? 0.95 : 0.75} />
        )),
      )}
      {Array.from({ length: 6 }, (_, r) => (
        <rect key={r} x="71" y={30 + r * 9.5} width="22" height="5.5" rx="1" fill="#4f6fd0" opacity="0.7" />
      ))}
      <rect x="36" y="80" width="14" height="8" rx="1" fill="#ffd27a" opacity="0.9" />
      <circle cx="14" cy="83" r="6" fill={GREEN} opacity="0.9" />
      <circle cx="108" cy="84" r="5" fill={GREEN} opacity="0.9" />
    </svg>
  ),
};
