import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { toInternalHref } from '@/lib/internal-href';
import type { ServiceHeroSection } from '@/lib/service-sections/types';
import CtaLink from '../CtaLink';
import { ColumnGuides } from '../SectionShell';
import { Visual } from '../parts';

/**
 * Page hero (navy, with the column-guide motif): breadcrumb, the page's only H1 (the /services H1 scale: 36 / 48 /
 * 52px, weight 700, -0.035em), subtitle, CTA and optional visual.
 *
 * Global visual rule across all service pages:
 * - When a visual (uploaded image or built-in illustration) is present:
 *   - `split-visual` (default): 2-column desktop split with the text column on the left and compact 500px visual on the right.
 *   - `centred`: centred text stacked above the centred visual.
 * - When NO visual is present (regardless of variant):
 *   - Always left-aligned (breadcrumb, 2-line desktop H1, subtitle, CTA) with consistent vertical rhythm.
 */
export default function ServiceHero({ section }: { section: ServiceHeroSection }) {
  const { h1, subtitle, visual, breadcrumb, settings, variant } = section;
  const hasVisual = Boolean(visual);
  const split = variant !== 'centred' && hasVisual;
  const centered = variant === 'centred' && hasVisual;

  return (
    <section id={settings.id} className="relative overflow-hidden bg-dark pt-28 pb-14 md:pt-32 md:pb-20">
      <ColumnGuides />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[8%] h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-[120px]" />
      <div
        className={`relative grid items-center ${
          split
            ? 'container-custom gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)] xl:gap-12'
            : hasVisual
              ? 'container-custom gap-12'
              : 'container-custom'
        }`}
      >
        <div className={split ? 'max-w-xl lg:max-w-none' : centered ? 'mx-auto max-w-3xl text-center' : 'w-full text-left'}>
          {breadcrumb.length > 0 && (
            <nav aria-label="Breadcrumb" className={`mb-6 ${centered ? 'flex justify-center' : ''}`}>
              <ol className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-white/55">
                {breadcrumb.map((item, i) => {
                  const last = i === breadcrumb.length - 1;
                  return (
                    <li key={item.href + i} className="flex items-center gap-1.5">
                      {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-white/35" />}
                      {last ? (
                        <span aria-current="page" className="text-[#1AB728]">{item.label}</span>
                      ) : (
                        <Link href={toInternalHref(item.href)} className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{item.label}</Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
          <h1
            className={`text-4xl md:text-5xl lg:text-[3.25rem] font-bold leading-[1.06] lg:leading-[1.05] tracking-[-0.035em] text-white text-balance ${
              hasVisual ? 'xl:max-w-[42rem]' : 'w-full max-w-none'
            }`}
          >
            {h1}
          </h1>
          {subtitle &&
            (settings.id === 'leadgen-hero' && subtitle.includes('\n\n') ? (() => {
              const [lead, ...rest] = subtitle.split('\n\n').map((s) => s.trim()).filter(Boolean);
              return (
                <>
                  <p className="mt-5 w-full max-w-none text-left text-xl font-medium leading-snug text-white md:text-2xl">
                    {lead}
                  </p>
                  {rest.map((p, idx) => (
                    <p key={idx} className="mt-4 w-full max-w-none text-left text-lg leading-relaxed text-white/75 md:text-xl">
                      {p}
                    </p>
                  ))}
                </>
              );
            })() : (
              <p className="mt-5 w-full max-w-none text-left text-lg md:text-xl leading-relaxed text-white/75">
                {subtitle}
              </p>
            ))}
          {(settings.cta || settings.ctaSecondary) && (
            <div className={`mt-8 flex flex-col gap-3 sm:flex-row ${centered ? 'justify-center' : ''}`}>
              <CtaLink link={settings.cta} tone="dark" />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone="dark" />
            </div>
          )}
        </div>
        {hasVisual && (
          <div className={`mx-auto w-full ${split ? 'max-w-[420px] md:max-w-[480px] lg:max-w-[460px] xl:max-w-[500px]' : 'max-w-[480px]'}`}>
            <Visual visual={visual} sizes="(max-width: 767px) 92vw, 500px" />
          </div>
        )}
      </div>
    </section>
  );
}
