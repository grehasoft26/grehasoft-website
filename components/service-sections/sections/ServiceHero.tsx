import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { toInternalHref } from '@/lib/internal-href';
import type { ServiceHeroSection } from '@/lib/service-sections/types';
import CtaLink from '../CtaLink';
import { ColumnGuides } from '../SectionShell';
import { Visual } from '../parts';

/**
 * Page hero (navy, with the column-guide motif): breadcrumb, the page's only H1 (the /services H1 scale: 36 / 48 /
 * 52px, weight 700, -0.035em), subtitle, CTA and the visual. From 1280px the text column is 680px and the H1 is
 * capped at 42rem with normal (greedy) wrapping, so it sets in two lines, breaking after "Company"; the visual is
 * held to a compact 500px. `split-visual` puts the visual beside the text from 1024px; `centred` stacks. Top
 * padding clears the fixed site header.
 */
export default function ServiceHero({ section }: { section: ServiceHeroSection }) {
  const { h1, subtitle, visual, breadcrumb, settings, variant } = section;
  const split = variant !== 'centred' && !!visual;
  return (
    <section id={settings.id} className="relative overflow-hidden bg-dark pt-28 pb-14 md:pt-32 md:pb-20">
      <ColumnGuides />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[8%] h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-[120px]" />
      <div className={`container-custom relative grid items-center gap-12 ${split ? 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)] xl:gap-12' : ''}`}>
        <div className={split ? 'max-w-xl lg:max-w-none' : 'mx-auto max-w-3xl text-center'}>
          {breadcrumb.length > 0 && (
            <nav aria-label="Breadcrumb" className={`mb-6 ${split ? '' : 'flex justify-center'}`}>
              <ol className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-white/55">
                {breadcrumb.map((item, i) => {
                  const last = i === breadcrumb.length - 1;
                  return (
                    <li key={item.href + i} className="flex items-center gap-1.5">
                      {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-white/35" />}
                      {last ? (
                        <span aria-current="page" className="text-white">{item.label}</span>
                      ) : (
                        <Link href={toInternalHref(item.href)} className="rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{item.label}</Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
          <h1 className="text-4xl md:text-5xl lg:text-[3.25rem] font-bold leading-[1.06] lg:leading-[1.05] tracking-[-0.035em] text-white text-balance xl:max-w-[42rem] xl:text-wrap">{h1}</h1>
          {subtitle && <p className={`mt-5 text-lg md:text-xl leading-relaxed text-white/75 ${split ? 'max-w-xl' : 'mx-auto max-w-2xl'}`}>{subtitle}</p>}
          {settings.cta && (
            <div className={`mt-8 flex flex-col gap-3 sm:flex-row ${split ? '' : 'justify-center'}`}>
              <CtaLink link={settings.cta} tone="dark" />
              <CtaLink link={settings.ctaSecondary} variant="secondary" tone="dark" />
            </div>
          )}
        </div>
        {visual && (
          <div className={`mx-auto w-full ${split ? 'max-w-[420px] md:max-w-[480px] lg:max-w-[460px] xl:max-w-[500px]' : 'max-w-[480px]'}`}>
            <Visual visual={visual} sizes="(max-width: 767px) 92vw, 500px" />
          </div>
        )}
      </div>
    </section>
  );
}
