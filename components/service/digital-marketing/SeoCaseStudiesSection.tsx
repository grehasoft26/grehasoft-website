'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import Image from 'next/image';
import { Navigation, Pagination, Autoplay, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperClass } from 'swiper';
import { commonSwiperConfig } from '@/lib/swiperConfig';
import { SERVICE_H2_CLASS } from '@/components/service/headingStyles';

// Swiper Styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import EyebrowMark from '@/components/ui/EyebrowMark';

interface Props {
  acf?: any;
  caseStudiesData?: Record<string, any>;
  embedded?: boolean;
}

export default function SeoCaseStudiesSection({ acf, caseStudiesData, embedded = false }: Props) {
  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);

  const data = caseStudiesData || acf?.digital_marketing?.seo_case_studies || {};

  if (!embedded && !data?.section_title) return null;

  const caseStudies = [
    {
      image: data.case_study_1_image,
      title: data.case_study_1_title,
      description: data.case_study_1_description,
    },
    {
      image: data.case_study_2_image,
      title: data.case_study_2_title,
      description: data.case_study_2_description,
    },
    {
      image: data.case_study_3_image,
      title: data.case_study_3_title,
      description: data.case_study_3_description,
    },
    {
      image: data.case_study_4_image,
      title: data.case_study_4_title,
      description: data.case_study_4_description,
    },
    {
      image: data.case_study_5_image,
      title: data.case_study_5_title,
      description: data.case_study_5_description,
    },
    {
      image: data.case_study_6_image,
      title: data.case_study_6_title,
      description: data.case_study_6_description,
    },

  ].filter((item) => item.title);

  // Graceful Empty State Handling
  if (caseStudies.length === 0) {
    if (embedded) return null;
    return (
      <section className="section-padding bg-white border-b border-gray-100">
        <div className="container-custom text-center py-16">
          <p className="text-gray-500 font-medium">No SEO Case Studies Available.</p>
        </div>
      </section>
    );
  }

  // Duplicate slides for smooth infinite loop if we have very few projects
  let slides = [...caseStudies];
  if (caseStudies.length > 0) {
    while (slides.length < 6) {
      slides = [...slides, ...caseStudies];
    }
  }

  const arrowButtonBaseClass =
    'z-10 w-10 h-10 md:w-12 md:h-12 rounded-full border border-gray-200 bg-white text-dark hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 flex items-center justify-center shadow-sm disabled:opacity-30 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2';

  const carousel = (
    <>
      {/* SWIPER CAROUSEL WRAPPER */}
      <div className="relative w-full group/swiper px-0 lg:px-14">

        {/* Slider Container */}
        <Swiper
          modules={[Navigation, Pagination, Autoplay, Keyboard]}
          {...commonSwiperConfig}
          navigation={{
            prevEl,
            nextEl,
          }}
          pagination={{
            el: '.seo-case-studies-pagination-dots',
            clickable: true,
          }}
          onInit={(swiper: SwiperClass) => {
            // Bind custom arrow refs to Swiper navigation safely
            const navParams = swiper.params.navigation;
            if (navParams && typeof navParams === 'object') {
              const customNav = navParams as { prevEl?: unknown; nextEl?: unknown };
              customNav.prevEl = prevEl;
              customNav.nextEl = nextEl;
            }
            swiper.navigation.init();
            swiper.navigation.update();
          }}
          className="w-full !py-2"
        >
          {slides.map((cs, i) => (
            <SwiperSlide key={`${cs.title}-${i}`} className="!h-auto flex">
              {embedded ? (
                <article className="group flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-dark/[0.08] bg-white shadow-[0_12px_30px_-22px_rgba(5,4,74,0.2)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_20px_40px_-22px_rgba(7,83,246,0.24)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  {cs.image && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-dark/[0.06] bg-[#F7F9FC]">
                      <Image
                        src={cs.image}
                        alt={cs.title}
                        fill
                        sizes="(max-width: 767px) 100vw, (max-width: 1199px) 50vw, 33vw"
                        className="object-contain p-2.5 transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5 md:p-6">
                    <h3 className="text-[17px] font-bold leading-snug text-[#05044A] transition-colors duration-200 group-hover:text-primary md:text-[18px]">
                      {cs.title}
                    </h3>
                    {cs.description && (
                      <p className="mt-3 text-[14.5px] leading-[1.65] text-[#4B5563]">
                        {cs.description}
                      </p>
                    )}
                  </div>
                </article>
              ) : (
                <div className="group flex flex-col justify-between w-full h-full">
                  <div>
                    {cs.image && (
                      <div className="aspect-[4/4] rounded-box-lg overflow-hidden mb-6 bg-gray-50 border border-gray-100 relative">
                        <Image
                          src={cs.image}
                          alt={cs.title}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        />
                      </div>
                    )}

                    <h3 className="text-xl md:text-2xl font-black text-dark leading-snug group-hover:text-primary transition-colors duration-300">
                      {cs.title}
                    </h3>

                    {cs.description && (
                      <p className="text-gray-500 mt-4 text-sm md:text-base leading-relaxed font-sans font-medium">
                        {cs.description}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Navigation Arrows: centered below cards until lg (where lg:px-14 reserves side gutter) for embedded seo-case-studies */}
        <div className={embedded ? 'mt-5 flex items-center justify-center gap-4 lg:contents' : 'contents'}>
          <button
            ref={setPrevEl}
            aria-label="Previous slide"
            className={`${arrowButtonBaseClass} ${
              embedded
                ? 'lg:absolute lg:left-0 lg:top-1/2 lg:-translate-y-1/2'
                : 'absolute left-2 lg:left-0 top-1/2 -translate-y-1/2'
            }`}
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          </button>

          <button
            ref={setNextEl}
            aria-label="Next slide"
            className={`${arrowButtonBaseClass} ${
              embedded
                ? 'lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2'
                : 'absolute right-2 lg:right-0 top-1/2 -translate-y-1/2'
            }`}
          >
            <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
          </button>
        </div>

      </div>

      {/* Clickable Pagination Dots below Swiper container */}
      <div
        className={`seo-case-studies-pagination-dots flex justify-center items-center gap-1.5 ${
          embedded ? 'mt-4 lg:mt-8' : 'mt-8'
        } [&_.swiper-pagination-bullet]:bg-gray-300 [&_.swiper-pagination-bullet]:opacity-100 [&_.swiper-pagination-bullet-active]:!bg-primary [&_.swiper-pagination-bullet-active]:w-6 [&_.swiper-pagination-bullet]:w-2.5 [&_.swiper-pagination-bullet]:h-2.5 [&_.swiper-pagination-bullet]:mx-1.5 [&_.swiper-pagination-bullet]:transition-all [&_.swiper-pagination-bullet]:duration-300 [&_.swiper-pagination-bullet]:rounded-full [&_.swiper-pagination-bullet]:cursor-pointer`}
      />
    </>
  );

  if (embedded) {
    return carousel;
  }

  return (
    <section className="section-padding bg-white border-b border-gray-100 overflow-hidden">
      <div className="container-custom relative">

        {/* HEADER */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          {data?.section_tag && (
            <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4 block">
              <span className="inline-flex items-center gap-2.5">
                <EyebrowMark />
              {data.section_tag}
              </span>
            </span>
          )}

          <h2 className={`${SERVICE_H2_CLASS} font-black text-dark mb-6 leading-tight`}>
            {data.section_title}
          </h2>

          {data?.section_description && (
            <p className="text-gray-600">
              {data.section_description}
            </p>
          )}
        </div>

        {carousel}

      </div>
    </section>
  );
}