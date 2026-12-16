'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Autoplay, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperClass } from 'swiper';
import { commonSwiperConfig } from '@/lib/swiperConfig';
import type { RecentArticleCardItem } from '@/lib/blog-recent';
import gradientStyles from '@/components/KochiIntroSection.module.css';

import 'swiper/css';
import 'swiper/css/navigation';

interface RecentArticlesCarouselProps {
  articles: RecentArticleCardItem[];
}

export default function RecentArticlesCarousel({ articles }: RecentArticlesCarouselProps) {
  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const swiperRef = useRef<SwiperClass | null>(null);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);

  const syncAutoplay = useCallback(
    (reduced: boolean) => {
      const swiper = swiperRef.current;
      if (!swiper || !swiper.autoplay) return;
      if (reduced || isHoveredRef.current || isFocusedRef.current || articles.length <= 1) {
        swiper.autoplay.stop();
      } else {
        swiper.autoplay.start();
      }
    },
    [articles.length],
  );

  // Respect user's reduced-motion preference and update dynamically if changed.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setPrefersReducedMotion(mq.matches);
      syncAutoplay(mq.matches);
    };
    update();

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    return undefined;
  }, [syncAutoplay]);

  // Bind custom prev/next buttons safely once DOM refs are attached.
  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper || !prevEl || !nextEl) return;
    const navParams = swiper.params.navigation;
    if (navParams && typeof navParams === 'object') {
      const customNav = navParams as { prevEl?: unknown; nextEl?: unknown };
      customNav.prevEl = prevEl;
      customNav.nextEl = nextEl;
    }
    swiper.navigation?.init();
    swiper.navigation?.update();
  }, [prevEl, nextEl]);

  // Clean up Swiper autoplay timer on unmount.
  useEffect(() => {
    return () => {
      swiperRef.current?.autoplay?.stop();
    };
  }, []);

  if (!articles || articles.length === 0) return null;

  const canLoop = articles.length > 3;

  return (
    <section
      aria-labelledby="recent-articles-heading"
      className="section-padding bg-gray-50"
      onMouseEnter={() => {
        isHoveredRef.current = true;
        swiperRef.current?.autoplay?.stop();
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        syncAutoplay(prefersReducedMotion);
      }}
      onFocusCapture={() => {
        isFocusedRef.current = true;
        swiperRef.current?.autoplay?.stop();
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          isFocusedRef.current = false;
          syncAutoplay(prefersReducedMotion);
        }
      }}
    >
      <div className="container-custom">
        {/* Heading + Manual Navigation Arrows */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10 md:mb-12">
          <h2 id="recent-articles-heading" className="text-3xl md:text-4xl font-bold">
            <span className={gradientStyles.h2GradientText}>Our Recent Articles</span>
          </h2>

          {articles.length > 1 && (
            <div
              className="flex items-center gap-3 shrink-0"
              role="group"
              aria-label="Recent articles slider controls"
            >
              <button
                type="button"
                ref={setPrevEl}
                aria-label="Previous articles"
                className="w-11 h-11 rounded-full border border-gray-200 bg-white text-dark hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 flex items-center justify-center shadow-sm disabled:opacity-30 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                ref={setNextEl}
                aria-label="Next articles"
                className="w-11 h-11 rounded-full border border-gray-200 bg-white text-dark hover:bg-primary hover:text-white hover:border-primary transition-all duration-300 flex items-center justify-center shadow-sm disabled:opacity-30 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Swiper Auto-Sliding Carousel */}
        <div role="region" aria-roledescription="carousel" aria-label="Our Recent Articles">
          <Swiper
            modules={[Navigation, Autoplay, Keyboard]}
            slidesPerView={1}
            spaceBetween={20}
            speed={commonSwiperConfig.speed}
            keyboard={commonSwiperConfig.keyboard}
            breakpoints={commonSwiperConfig.breakpoints}
            slidesPerGroup={1}
            watchOverflow={true}
            loop={canLoop}
            autoplay={prefersReducedMotion ? false : commonSwiperConfig.autoplay}
            navigation={{
              prevEl,
              nextEl,
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
              if (prefersReducedMotion) {
                swiper.autoplay?.stop();
              }
            }}
            onInit={(swiper: SwiperClass) => {
              const navParams = swiper.params.navigation;
              if (navParams && typeof navParams === 'object') {
                const customNav = navParams as { prevEl?: unknown; nextEl?: unknown };
                customNav.prevEl = prevEl;
                customNav.nextEl = nextEl;
              }
              swiper.navigation?.init();
              swiper.navigation?.update();
            }}
            className="w-full !py-3 !-my-3"
          >
            {articles.map((post, index) => (
              <SwiperSlide key={post.id} className="!h-auto flex">
                <article className="group flex flex-col w-full h-full bg-white rounded-box-lg shadow-[0_4px_20px_rgba(5,4,74,0.06)] transition-all duration-300 hover:-translate-y-1.5">
                  <div className="relative aspect-[5/3] w-full rounded-box-lg overflow-hidden bg-white">
                    <Image
                      src={post.image}
                      alt={post.imageAlt}
                      fill
                      loading={index < 3 ? 'eager' : 'lazy'}
                      sizes="(max-width: 767px) 100vw, (max-width: 1199px) 50vw, 33vw"
                      className="object-contain"
                    />
                  </div>

                  <div className="flex flex-col flex-grow p-6">
                    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mb-2">
                      <span className="text-primary font-bold text-sm">{post.author}</span>
                      <span className="text-text-gray text-sm whitespace-nowrap">{post.date}</span>
                    </div>

                    <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                      {post.title}
                    </h3>

                    <p className="text-text-gray mb-4 line-clamp-3">{post.description}</p>

                    <Link
                      href={post.href}
                      className="mt-auto text-accent hover:text-primary transition-colors font-bold flex items-center gap-2 focus:outline-none focus-visible:underline"
                    >
                      Read More <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
