"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, CheckCircle2 } from "lucide-react";
import CTABottomSection from "@/components/CTABottomSection";
import PageHeader from "@/components/PageHeader";
import ConsultationPopup from "@/components/ConsultationPopup";
import Footer from "@/components/Footer";
import EyebrowMark from '@/components/ui/EyebrowMark';
import introStyles from '@/components/KochiIntroSection.module.css';
import { SectionHeading } from '@/components/service-sections/SectionHeader';
import { portfolioBreadcrumb } from '@/lib/breadcrumbs';

// The local fallback image (used when a project has no featured image) and the 3:2 ratio the portfolio
// images are uploaded at, used when WordPress does not report a file's dimensions.
const FALLBACK_IMAGE = { src: "/images/fallback.jpg", width: 1254, height: 1254 };
const DEFAULT_RATIO = { width: 1536, height: 1024 };

// A next/image source: the WordPress URL with its reported dimensions, or the local fallback image.
function portfolioImage(src: unknown, details: any): { src: string; width: number; height: number } {
  if (typeof src !== "string" || !src) return FALLBACK_IMAGE;
  const width = Number(details?.width);
  const height = Number(details?.height);
  return width > 0 && height > 0 ? { src, width, height } : { src, ...DEFAULT_RATIO };
}

// Data is loaded on the server (app/portfolio/[slug]/page.tsx), so the case
// study is in the initial HTML and unknown projects return a real 404.
export default function CaseStudyDetail({
  data,
  related,
}: {
  data: any;
  related: any[];
}) {

  const acf = data.acf || {};

  // End-of-content marker: the Request Proposal popup opens only when the user scrolls past all the case study
  // details (summary, image, challenge/solution, results and the sidebar details), just before Related Works.
  const proposalTriggerRef = useRef<HTMLDivElement>(null);

  const featured = data?._embedded?.["wp:featuredmedia"]?.[0];
  const image = portfolioImage(featured?.source_url, featured?.media_details);

  return (

    <main className="min-h-screen bg-white">

      {/* HEADER */}
      <PageHeader
        title="Portfolio Details"
        titleTag="p"
        description="Discover detailed insights into our projects, showcasing our approach, solutions, and the impact we deliver for our clients."
        breadcrumb={portfolioBreadcrumb(data)}
      />

      {/* HERO */}
      <section className="pt-12 pb-10 md:pt-14 md:pb-12 bg-gray-50">

        <div className="container-custom">

          <div className="max-w-5xl mx-auto">

            {/* {*<Link
              href="/portfolio"
              className="inline-flex items-center gap-2 text-text-gray hover:text-primary mb-8 font-medium transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Portfolio
            </Link>*} */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >

              <span className="inline-flex items-center gap-2.5 px-4 py-1  rounded-full bg-primary/10 text-[#1AB728] text-xs font-bold uppercase tracking-wider">
                <EyebrowMark />

                {acf.subtitle || "Web Development"}

              </span>

              <h1 className="mt-3 text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-bold leading-[1.12] tracking-[-0.02em] text-dark break-words">

                <span className={introStyles.detailH1GradientText}>{data.title?.rendered || "No Title"}</span>

              </h1>

              <div aria-hidden="true" className="mt-4 mb-4 h-px w-full bg-[linear-gradient(90deg,#05044a_0%,#0753f6_48%,#1ab728_100%)] opacity-60" />

              <p className="text-xl text-text-gray max-w-3xl leading-relaxed">

                {acf.hero_subtitle}

              </p>

            </motion.div>

          </div>

        </div>

      </section>

      {/* MAIN CONTENT */}
      <section className="pt-12 pb-12 md:pt-14 md:pb-16 bg-white">

        <div className="container-custom">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">

            {/* SIDEBAR */}
            <aside className="lg:col-span-4 order-2 lg:order-1">

              <div className="sticky top-32 space-y-8">

                {/* SERVICES */}
                <div>

                  <h3 className="text-xl md:text-2xl font-bold leading-snug text-dark mb-4">
                    Services Provided
                  </h3>

                  <div className="flex flex-wrap gap-3">

                    {[
                      acf.service_1,
                      acf.service_2,
                      acf.service_3,
                      acf.service_4,
                      acf.service_5,
                    ]
                      .filter(Boolean)
                      .map((service, i) => (

                        <span
                          key={i}
                          className="px-5 py-2.5 rounded-full border border-gray-200 text-sm font-bold text-text-gray hover:border-primary hover:text-primary transition-all shadow-sm"
                        >

                          {service}

                        </span>

                      ))}

                  </div>

                </div>

              {/* STATS */}
<div className="border-t border-gray-100 pt-8">

  <div className="space-y-5">

    {/* LANGUAGE */}
    <div className="grid grid-cols-[120px_1fr] gap-6 items-start">

      <span className="text-gray-500 font-medium">
        Language
      </span>

      <p className="font-bold text-dark leading-relaxed">
        {acf.language}
      </p>

    </div>

    {/* TIMESCALE */}
    <div className="grid grid-cols-[120px_1fr] gap-6 items-start">

      <span className="text-gray-500 font-medium">
        Timescale
      </span>

      <p className="font-bold text-dark leading-relaxed">
        {acf.duration}
      </p>

    </div>

    {/* SYSTEM */}
    <div className="grid grid-cols-[120px_1fr] gap-6 items-start">

      <span className="text-gray-500 font-medium">
        System
      </span>

      <p className="font-bold text-dark leading-relaxed">
        {acf.system}
      </p>

    </div>

  </div>

  {/* BUTTON */}
  {acf.live_site_url && (

    <div className="mt-8">

      <Link
        href={acf.live_site_url}
        target="_blank"
        className="group inline-flex items-center gap-3 text-lg font-bold text-primary hover:text-dark transition-all"
      >

        View Live Site

        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />

      </Link>

    </div>

  )}

</div>

              </div>

            </aside>

            {/* RIGHT CONTENT */}
            <article className="lg:col-span-8 order-1 lg:order-2 space-y-12 md:space-y-14">

              <div className="space-y-6">

                <SectionHeading className="border-l-4 border-primary pl-5 md:pl-6">
                  {acf.main_title}
                </SectionHeading>

                <div
  className="text-[15px] md:text-base leading-[1.68] text-text-gray space-y-4"
  dangerouslySetInnerHTML={{
    __html: acf.short_desc,
  }}
/>

                <div className="rounded-box-lg overflow-hidden shadow-2xl">

                  {/* Below the first screen and never the LCP element, so it loads lazily; next/image serves a
                      resized WebP instead of the full-size WordPress original. */}
                  <Image
                    src={image.src}
                    alt={data.title?.rendered ?? ''}
                    width={image.width}
                    height={image.height}
                    sizes="(max-width: 767px) 100vw, 790px"
                    loading="lazy"
                    className="h-auto w-full"
                  />

                </div>

              </div>

              {/* CHALLENGE + SOLUTION */}
              <div className="grid md:grid-cols-2 gap-8 md:gap-10">

                <div>

                  <h3 className="text-xl md:text-2xl font-bold leading-snug text-dark mb-3">
                    The Challenge
                  </h3>

                 <div
 className="text-[15px] md:text-base leading-[1.68] text-text-gray space-y-4"
  dangerouslySetInnerHTML={{
    __html: acf.challenge,
  }}
/>

                </div>

                <div>

                  <h3 className="text-xl md:text-2xl font-bold leading-snug text-dark mb-3">
                    Our Solution
                  </h3>

                  <div
                    className="text-[15px] md:text-base leading-[1.68] text-text-gray space-y-4"
                    dangerouslySetInnerHTML={{
                      __html: acf.solution,
                    }}
                  />

                </div>

              </div>

              {/* RESULTS */}
              <div className="bg-gray-50 rounded-box-lg p-6 md:p-10">

                <h3 className="text-xl md:text-2xl font-bold leading-snug text-dark text-center mb-6">

                  Project Results

                </h3>

                <div className="grid sm:grid-cols-2 gap-4 md:gap-5">

                  {[
                    acf.result_1,
                    acf.result_2,
                    acf.result_3,
                    acf.result_4,
                  ]
                    .filter(Boolean)
                    .map((r, i) => (

                      <div
                        key={i}
                        className="flex gap-3 p-5 bg-white rounded-box-lg"
                      >

                        <CheckCircle2 className="text-primary shrink-0 mt-0.5" />

                        <p className="text-[15px] md:text-base font-bold leading-[1.5] text-dark">{r}</p>

                      </div>

                    ))}

                </div>

              </div>

            </article>

          </div>

          {/* END OF CASE STUDY CONTENT: opens the Request Proposal popup */}
          <div ref={proposalTriggerRef} aria-hidden="true" className="h-px" />

        </div>

      </section>

      {/* RELATED */}
      <section className="py-12 md:py-16 bg-gray-50">

        <div className="container-custom">

          <SectionHeading className="mb-8">Related Works</SectionHeading>

          <div className="grid md:grid-cols-2 gap-8">

            {related
              .filter((item) => item.id !== data.id)
              .slice(0, 2)
              .map((item) => {

                // Cards are at most ~600px wide, so WordPress's "large" (1024px) size is enough.
                const media = item._embedded?.["wp:featuredmedia"]?.[0];
                const large = media?.media_details?.sizes?.large;
                const img = large?.source_url
                  ? portfolioImage(large.source_url, large)
                  : portfolioImage(media?.source_url, media?.media_details);

                return (

                  <Link
                    key={item.id}
                    href={`/portfolio/${item.slug}`}
                  >

                    <div className="group">

                      <Image
                        src={img.src}
                        alt={item.title?.rendered ?? ''}
                        width={img.width}
                        height={img.height}
                        sizes="(max-width: 767px) 100vw, 600px"
                        loading="lazy"
                        className="rounded-box-lg mb-4 h-auto w-full"
                      />

                      <h3 className="text-xl md:text-2xl font-bold leading-snug text-dark mb-1 group-hover:text-primary">

                        {item.title?.rendered || "No Title"}

                      </h3>

                      <span className="text-primary font-bold">

                        View Case Study →

                      </span>

                    </div>

                  </Link>

                );

              })}

          </div>

        </div>

      </section>

      <CTABottomSection />
      <ConsultationPopup
        key={data.id}
        triggerRef={proposalTriggerRef}
        projectTitle={data.title?.rendered}
      />
     
    </main>

  );

}