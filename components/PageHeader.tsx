'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { toInternalHref } from '@/lib/internal-href';
import { buildPageBreadcrumbJsonLd, serializeJsonLd } from '@/lib/seo';

interface PageHeaderProps {
  title: string;
  description: string;
  breadcrumb: { name: string; href: string }[];
  /** Use 'p' when the page renders its own <h1> (detail pages). */
  titleTag?: 'h1' | 'p';
  /** BreadcrumbList JSON-LD for the visible breadcrumb; off when the names are not final in server HTML. */
  breadcrumbSchema?: boolean;
  /**
   * 'service': the service detail page scale (36px mobile, 48px from 768px, 52px from 1024px), used by
   * the WordPress service templates. Omitted, the title keeps the default site-wide size.
   * 'hub': the /services hero H1 typography (ServicesHero): 36 / 48 / 52px, line height 1.06 (1.05 from 1024px),
   * letter spacing -0.035em.
   */
  titleSize?: 'default' | 'service' | 'hub' | 'product';
  /** Shorter hero padding (128 / 56px instead of 160 / 80px) and a smaller title-to-description gap. Off by default. */
  compact?: boolean;
  /**
   * For long final crumbs (blog article titles): on phones the last chevron and crumb move together to a full-width
   * second row; on tablets the trail wraps only when it does not fit; from 1024px the single row is unchanged.
   */
  breadcrumbWrapLast?: boolean;
  /** Let the description use the full content width (no max-width cap) instead of max-w-3xl/5xl. Off by default. */
  descriptionFullWidth?: boolean;
}

// Size, line height and tracking per variant (the line height lives here so 'hub' can differ without affecting the others).
const TITLE_SIZE = {
  default: 'text-5xl md:text-6xl lg:text-[3.5rem] leading-tight',
  service: 'text-4xl md:text-5xl lg:text-[3.25rem] leading-[1.06] lg:leading-[1.05] tracking-[-0.035em]',
  hub: 'text-4xl md:text-5xl lg:text-[3.25rem] leading-[1.06] lg:leading-[1.05] tracking-[-0.035em]',
  // 'product' (Grehasoft PMS): the service scale (36 / 48 / 52px), then 48px on one line from 1280px, where the
  // 1216px content width fits the title (about 1155px wide at 48px); below that it wraps, balanced.
  product: 'text-4xl md:text-5xl lg:text-[3.25rem] xl:text-5xl leading-[1.06] lg:leading-[1.05] tracking-[-0.035em] xl:whitespace-nowrap',
} as const;

// Description width and size per title variant: the product hero uses more of the content width (about 1024px).
const DESCRIPTION_CLASS = {
  default: 'max-w-3xl text-xl',
  service: 'max-w-3xl text-xl',
  hub: 'max-w-3xl text-xl',
  product: 'max-w-5xl text-lg md:text-xl',
} as const;

export default function PageHeader({
  title,
  description,
  breadcrumb,
  titleTag: TitleTag = 'h1',
  breadcrumbSchema = true,
  titleSize = 'default',
  compact = false,
  breadcrumbWrapLast = false,
  descriptionFullWidth = false,
}: PageHeaderProps) {
  const pathname = usePathname();

  // Same trail as the visible breadcrumb; "#" links stand for the current page.
  const schemaItems = [{ name: 'Home', href: '/' }, ...breadcrumb]
    .map((item) => ({
      name: item.name,
      path: !item.href || item.href.startsWith('#') ? pathname : toInternalHref(item.href),
    }))
    .filter((item) => item.name && item.path?.startsWith('/'));

  return (
    <section className={`relative ${compact ? 'pt-32 pb-14' : 'pt-40 pb-20'} bg-dark overflow-hidden`}>
      {breadcrumbSchema && schemaItems.length > 1 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildPageBreadcrumbJsonLd(schemaItems)) }}
        />
      )}
      {/* Decorative Elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

      <div className="container-custom relative z-10">
        <div>
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className={`flex items-center gap-2 mb-6 ${breadcrumbWrapLast ? 'w-full max-lg:flex-wrap max-lg:gap-y-2' : 'max-w-3xl'} text-sm font-medium text-white/60`}
          >
            <Link
              href="/"
              className={`hover:text-accent transition-colors ${breadcrumbWrapLast ? 'shrink-0 whitespace-nowrap' : ''}`}
            >
              Home
            </Link>
            {breadcrumb
              .filter((item, index) => !(index === 0 && (item.href === '/' || item.name.trim().toLowerCase() === 'home')))
              .map((item, index, list) => {
                const isLast = index === list.length - 1;
                return (
                  <div
                    key={index}
                    className={`flex gap-2 ${
                      breadcrumbWrapLast
                        ? isLast
                          ? 'items-start min-w-0 max-md:basis-full lg:flex-1'
                          : 'items-center shrink-0 whitespace-nowrap'
                        : 'items-center'
                    }`}
                  >
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        breadcrumbWrapLast && isLast ? 'mt-0.5' : ''
                      }`}
                    />
                    <Link
                      href={item.href}
                      className={isLast ? 'text-accent min-w-0' : 'hover:text-accent transition-colors'}
                    >
                      {item.name}
                    </Link>
                  </div>
                );
              })}
          </nav>

          <TitleTag className={`${TITLE_SIZE[titleSize]} font-bold text-white ${compact ? 'mb-4' : 'mb-6'} text-balance`}>
            {title}
          </TitleTag>
          <p
            className={`${descriptionFullWidth ? DESCRIPTION_CLASS[titleSize].replace(/\bmax-w-\S+/, 'max-w-none') : DESCRIPTION_CLASS[titleSize]} text-white/70 leading-relaxed`}
          >
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
