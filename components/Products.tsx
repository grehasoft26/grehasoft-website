'use client';

import { motion } from 'motion/react';
import { ArrowRight, Layers, Zap, Shield, BarChart } from 'lucide-react';
import Link from 'next/link';
import { toInternalHref } from '@/lib/internal-href';
import PmsShowcaseSlider from '@/components/home/PmsShowcaseSlider';
import ProductEcosystemIllustration from '@/components/products/ProductEcosystemIllustration';
import { useEffect, useState } from 'react';

// ICON MAP (important)
const iconMap: any = {
  analytics: BarChart,
  security: Shield,
  integration: Layers,
  performance: Zap,
};

import { ProductsData } from '@/types/wordpress';
import EyebrowMark from '@/components/ui/EyebrowMark';
import { HOME_BUTTON_GRADIENT } from '@/components/home/buttonStyles';

// Homepage-only shorter wording for the two PMS feature descriptions that wrapped to three lines in the 231px desktop
// text column (by feature index). Same meaning as the WordPress text; features 3 and 4 already fit two lines and keep
// the WordPress wording. /products keeps the full WordPress descriptions.
const HOME_FEATURE_DESCRIPTIONS: Partial<Record<number, string>> = {
  0: 'Real-time dashboards and reports for informed decisions.',
  1: 'Enterprise-grade security for your sensitive business data.',
};

interface ProductsProps {
  data?: ProductsData | null;
  /** 'home': the homepage section heading scale (28 / 36 / 40px). Other pages keep the default. */
  headingSize?: 'default' | 'home';
}

export default function Products({ data, headingSize = 'default' }: ProductsProps) {
  const pms = data;

  if (!pms) return null;

  const isHome = headingSize === 'home';
  // The home ACF group delivers the description as `pms_description___`; read either key so the ACF text renders.
  const description = pms.pms_description || pms.pms_description___;
  // Join only the title parts that are set, so no stray spaces are rendered.
  const title = [pms.pms_title_part1, pms.pms_title_highlight, pms.pms_title_part2]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');

  const features = [
    {
      title: pms.pms_feature1_title,
      description: pms.pms_feature1_desc,
      icon: iconMap.analytics,
    },
    {
      title: pms.pms_feature2_title,
      description: pms.pms_feature2_desc,
      icon: iconMap.security,
    },
    {
      title: pms.pms_feature3_title,
      description: pms.pms_feature3_desc,
      icon: iconMap.integration,
    },
    {
      title: pms.pms_feature4_title,
      description: pms.pms_feature4_desc,
      icon: iconMap.performance,
    },
  ];

  // Homepage layout: a centred intro (badge, H2, description) across the full section width; below it the product
  // image (left) beside the four features in a 2 x 2 grid (right); both CTAs centred underneath. The image card keeps
  // the artwork's own ratio (object-contain on its white background), so it is never cropped or distorted.
  // Other pages (e.g. /products) keep the original layout below.
  if (isHome) {
    return (
      <section id="products" className="py-12 md:py-14 bg-dark text-white overflow-hidden">
        <div className="container-custom">
          {/* INTRO: centred across the full section width. From xl the H2 may use the full width (one line at the
              current title); the description widens from lg (60rem, then 66rem at xl) so it sits on about two lines. */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="mx-auto flex w-full flex-col items-center text-center mb-8 lg:mb-10"
          >
            <p className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-4">
              <EyebrowMark />
              <span className="text-xs font-bold text-accent uppercase tracking-widest">
                {pms.pms_badge}
              </span>
            </p>

            <h2 className="max-w-[48rem] xl:max-w-none text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-bold text-white leading-tight text-balance">
              {title}
            </h2>

            {description && (
              <p className="mt-3 max-w-[46rem] lg:max-w-[60rem] xl:max-w-[66rem] text-base md:text-lg text-white/70 leading-relaxed text-pretty lg:text-balance">
                {description}
              </p>
            )}
          </motion.div>

          {/* SLIDESHOW (left) + FEATURES 2 x 2 and CTAs (right) from xl, the slideshow taking about 46% of the content width
              (0.95 : 1.05). From xl both columns stretch to the same height (the slideshow with its counter and controls),
              and the right column puts the features at the top and the CTAs at the bottom, so both columns share top and
              bottom edges. Below xl they stack: slideshow (up to 760px), features, then the CTAs centred. */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-10 xl:gap-12 items-center xl:items-stretch">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative mx-auto w-full max-w-[760px] xl:max-w-none"
            >
              {/* PMS screenshot slideshow (local mock-data screenshots), filling the left column: about 555px wide from xl,
                  up to 760px when stacked (below xl). No overlay badge: the eyebrow above the heading already says
                  "Our Flagship Product". */}
              <PmsShowcaseSlider sizes="(max-width: 799px) 100vw, (max-width: 1279px) 760px, 580px" />


              <div className="absolute -top-20 -left-20 w-64 h-64 bg-primary/20 rounded-full blur-3xl -z-10" />
              <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-accent/20 rounded-full blur-3xl -z-10" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="mx-auto flex w-full max-w-3xl xl:max-w-none flex-col gap-8 xl:justify-between xl:pt-[9px] xl:pb-5"
            >
              {/* From xl: pt-[9px] starts the features level with the slideshow image (inside its 9px frame); pb-5 lifts the
                  CTA row 20px so its top lines up with the slide title row and its bottom sits within the controls row. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6 xl:gap-y-10">
                {features.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div key={index} className="flex gap-4">
                      <div className="w-12 h-12 rounded-box-sm bg-white/10 flex items-center justify-center text-accent flex-shrink-0">
                        <Icon aria-hidden="true" className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-white leading-snug mb-1">
                          {feature.title}
                        </h3>
                        <p className="text-sm text-white/60 leading-normal text-balance">
                          {HOME_FEATURE_DESCRIPTIONS[index] ?? feature.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* BUTTONS: under the features (centred when stacked, left-aligned with the features from xl). The secondary
                  CTA is an outlined pill (same height and radius as the primary, thin white border on a faint white tint)
                  so the solid green primary stays dominant. */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center xl:justify-start items-stretch sm:items-center gap-3 sm:gap-4">
                <Link href={toInternalHref(pms.pms_btn1_link || '#')} className="btn-accent w-full sm:w-auto whitespace-nowrap bg-[linear-gradient(90deg,#0753f6_0%,#0753f6_52%,#1ab728_88%,#1ab728_100%)] text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)]">
                  {pms.pms_btn1_text?.trim()}
                  <ArrowRight aria-hidden="true" className="ml-2 w-5 h-5" />
                </Link>

                <Link
                  href={toInternalHref(pms.pms_btn2_link || '/contact-us')}
                  className={`group inline-flex w-full sm:w-auto whitespace-nowrap items-center justify-center gap-2 rounded-full border border-white bg-clip-padding px-8 py-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${HOME_BUTTON_GRADIENT}`}
                >
                  {pms.pms_btn2_text?.trim()}
                  <ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="products" className="section-padding bg-dark text-white overflow-hidden">
      <div className="container-custom">
        {/* Column gap 32px at 1024-1279px only (80px stacked and from 1280px): gives each column 464px at 1024, enough
            for the 40px PMS H2 to wrap onto 3 lines instead of 4. */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 lg:gap-8 xl:gap-20 items-center">

          {/* IMAGE */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            {/* Connected software ecosystem SVG (dashboard + CRM / Projects / Analytics / Automation / mobile) in its
                transparent variant: no card, frame or backdrop, so the panels float directly on the navy section.
                Same scaling as before. /products only; the homepage branch above is unchanged. */}
            <div className="relative mx-auto w-full max-w-[600px] lg:max-w-none">
              <ProductEcosystemIllustration transparent className="block h-auto w-full" />
            </div>
          </motion.div>

          {/* TEXT */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >

            {/* Right-side hierarchy: centred badge + two-line heading, the four features in a 2 x 2 grid, then both
                CTAs centred underneath. No description paragraph on this page. */}
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-4">
                <EyebrowMark />
                <span className="text-xs font-bold text-accent uppercase tracking-widest">
                  {pms.pms_badge}
                </span>
              </div>

              {/* Site section-H2 typography (as on /services): 28 / 36 / 40px, weight 900, line height 1.12, tracking -0.02em. */}
              <h2 className="mx-auto max-w-[36rem] text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black mb-8 lg:mb-9 text-white leading-[1.12] tracking-[-0.02em] text-balance">
                {title}
              </h2>
            </div>

            {/* FEATURES: 2 x 2 from sm, single column on phones */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 xl:gap-x-8 gap-y-7 mb-9 lg:mb-10">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="flex gap-4">
                    <div className="w-12 h-12 rounded-box-sm bg-white/10 flex items-center justify-center text-accent flex-shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-white mb-1.5 leading-snug">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-white/60 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* BUTTONS: centred side by side; they wrap onto two lines only when the row is too narrow. The secondary
                CTA uses the same outlined pill as the homepage PMS section so both buttons share one height. */}
            <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4">
              <Link href={toInternalHref(pms.pms_btn1_link || '#')} className="btn-accent whitespace-nowrap bg-[linear-gradient(90deg,#0753f6_0%,#0753f6_52%,#1ab728_88%,#1ab728_100%)] text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)]">
                {pms.pms_btn1_text?.trim()}
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>

              <Link
                href={toInternalHref(pms.pms_btn2_link || '/contact-us')}
                className={`group inline-flex whitespace-nowrap items-center justify-center gap-2 rounded-full border border-white bg-clip-padding px-8 py-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${HOME_BUTTON_GRADIENT}`}
              >
                {pms.pms_btn2_text?.trim()}
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>

          </motion.div>
        </div>
      </div>
    </section>
  );
}