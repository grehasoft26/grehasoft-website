import type { ReactNode } from 'react';
import type { SectionBackground } from '@/lib/service-sections/types';

const BG: Record<SectionBackground, string> = {
  white: 'bg-white text-text-gray',
  tint: 'bg-[#F6F8FD] text-text-gray',
  navy: 'relative overflow-hidden bg-dark text-white/80',
};

/**
 * The page's signature motif: faint layout-column guides (6 columns on phones, 12 from 1024px) drawn inside the
 * content container, as on a design file. Used on the navy brand moments (hero, Why Grehasoft, final CTA).
 */
export function ColumnGuides({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <div className="container-custom h-full">
        <div
          className="h-full [--cols:6] lg:[--cols:12]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px calc(100% / var(--cols))), linear-gradient(90deg, transparent calc(100% - 1px), rgba(255,255,255,0.06) 0)',
            maskImage: 'linear-gradient(180deg, transparent, #000 15%, #000 85%, transparent)',
            WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 15%, #000 85%, transparent)',
          }}
        />
      </div>
    </div>
  );
}

/**
 * Outer wrapper for every flexible section: background (white, light tint or navy), the shared vertical rhythm
 * (48px phones, 64px from 768px) and the 1216px content container. `id` becomes the in-page anchor. Navy sections
 * get the column-guide motif unless `guides={false}`.
 */
export default function SectionShell({
  id,
  background = 'white',
  labelledBy,
  className = '',
  guides = true,
  children,
}: {
  id?: string;
  background?: SectionBackground;
  /** id of the section's H2, so the region is announced by its heading. */
  labelledBy?: string;
  className?: string;
  guides?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${BG[background]} py-12 md:py-16 scroll-mt-24 ${className}`}>
      {background === 'navy' && guides && <ColumnGuides />}
      <div className="container-custom relative">{children}</div>
    </section>
  );
}
