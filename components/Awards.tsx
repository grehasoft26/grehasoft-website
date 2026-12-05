'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  X,
  Award,
  Trophy,
  Star,
  Target,
  ArrowRight,
} from 'lucide-react';

import { AwardsData } from '@/types/wordpress';
import styles from './KochiIntroSection.module.css';
import EyebrowMark from '@/components/ui/EyebrowMark';
import { HOME_BUTTON_GRADIENT } from '@/components/home/buttonStyles';

// Awards page H2s: brand gradient (navy -> blue -> green), as on the other updated pages.
const BRAND_GRADIENT_TEXT = {
  backgroundImage: 'linear-gradient(90deg, #05044A 0%, #0753F6 50%, #1AB728 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

interface AwardsProps {
  data?: AwardsData | null;
  variant?: 'home' | 'page';
}

export default function Awards({
  data,
  variant = 'home',
}: AwardsProps) {
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);

  if (!data) return null;

  const awards = [
    {
      title: data.card1_title,
      year: data.card1_year,
      videoUrl: data.awards_media?.card1_video_url,
      icon: Trophy,
      color: 'bg-yellow-500',
      image: data.awards_media?.card1_image_url,
    },
    {
      title: data.card2_title,
      year: data.card2_year,
      videoUrl: data.awards_media?.card2_video_url,
      icon: Award,
      color: 'bg-blue-500',
      image: data.awards_media?.card2_image_url,
    },
    {
      title: data.card3_title,
      year: data.card3_year,
      videoUrl: data.awards_media?.card3_video_url,
      icon: Star,
      color: 'bg-purple-500',
      image: data.awards_media?.card3_image_url,
    },
    {
      title: data.card4_title,
      year: data.card4_year,
      videoUrl: data.awards_media?.card4_video_url,
      icon: Target,
      color: 'bg-green-500',
      image: data.awards_media?.card4_image_url,
    },
  ];

  const FeaturedIcon = awards[0]?.icon || Trophy;

  /* =====================================================
     HOME PAGE VERSION
  ===================================================== */

  if (variant === 'home') {
    return (
      <>
        {/* Own padding instead of the shared .section-padding: a shorter top (48px desktop, 40px phones), same bottom.
            From 1440px the content column widens to 1376px (64px from the edges at 1440) so the cards use more of
            the screen; narrower screens keep the standard container. */}
        <section className="bg-gray-50 pt-10 pb-12 md:pt-12 md:pb-16">
          <div className="container-custom min-[1440px]:max-w-[1376px]">

            {/* HEADER: homepage copy. The Home ACF section_tag / section_title / highlight_text fields keep
                driving the /awards-and-recognitions page; the award cards below stay data-driven. */}
            <div className="mb-10 text-center md:mb-12">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="mb-4 flex justify-center"
              >
                <p className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full">
                  <EyebrowMark />

                  <span className="text-xs font-bold text-accent uppercase tracking-widest">
                    Recognition
                  </span>
                </p>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="w-full text-center text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-semibold tracking-[-0.032em] leading-tight text-balance text-dark"
              >
                <span className={styles.gradientText}>Awards &amp; Recognition</span>
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-balance text-text-gray md:text-[17px]"
              >
                Grehasoft&apos;s work and business journey have received recognition through awards and industry features. Explore selected recognitions and achievements below
              </motion.p>
            </div>

            {/* CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {awards.map((award, index) => {
                const Icon = award.icon;
                return (
                  <motion.div
                    key={index}
                    className="group relative h-[400px] rounded-box-lg overflow-hidden cursor-pointer shadow-lg"
                    onClick={() =>
                      setSelectedVideo(award.videoUrl || null)
                    }
                  >
                    <div className="absolute inset-0 bg-dark/40 group-hover:bg-dark/20 transition-all duration-500 z-10" />

                    <Image
                      src={
                        award.image ||
                        `https://picsum.photos/seed/award${index}/400/600`
                      }
                      alt={award.title ?? ''}
                      fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 300px"
                      className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                    />

                    <div className="absolute inset-0 z-20 p-8 flex flex-col justify-between">

                      <div
                        className={`w-12 h-12 rounded-box-sm flex items-center justify-center text-white shadow-lg ${award.color}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>

                      <div>
                        <span className="text-accent font-bold text-lg mb-2 block">
                          {award.year}
                        </span>

                        <h3 className="text-xl font-bold text-white mb-4 leading-tight group-hover:text-accent transition-colors">
                          {award.title}
                        </h3>

                        <div className="flex items-center gap-3 text-white/80 group-hover:text-white transition-colors">
                          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:bg-accent transition-all">
                            <Play className="w-4 h-4 fill-current" />
                          </div>

                          <span className="text-sm font-medium">
                            Watch Video
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* CTA to the dedicated Awards & Recognition page */}
            <div className="mt-10 flex justify-center md:mt-12">
              <Link href="/awards-and-recognitions" className={`btn-primary gap-2 ${HOME_BUTTON_GRADIENT}`}>
                View Recognition
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <VideoModal
          selectedVideo={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      </>
    );
  }

  /* =====================================================
     DEDICATED AWARDS PAGE VERSION
  ===================================================== */

  return (
    <>
    <section className="relative overflow-hidden bg-white py-10 md:py-12">

        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-primary/5 blur-[120px]" />

          <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-accent/5 blur-[120px]" />
        </div>

        <div className="container-custom relative z-10">

          {/* SECTION INTRO */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl lg:max-w-none mx-auto text-center mb-8 md:mb-10"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/5 border border-primary/10 rounded-full mb-3">
              <EyebrowMark />

              <span className="text-xs font-bold text-accent uppercase tracking-[0.2em]">
                {data.section_tag}
              </span>
            </div>

            {/* Centred intro: brand gradient H2 (the /services H2 typography) and the description below it. */}
            <h2 className="text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance">
              <span className="box-decoration-clone bg-clip-text text-transparent" style={BRAND_GRADIENT_TEXT}>
                {data.section_title}{' '}{data.highlight_text}
              </span>
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-lg md:text-xl text-text-gray leading-relaxed text-balance">
              Celebrating the achievements, milestones and industry
              recognition that continue to shape our journey.
            </p>
          </motion.div>


          {/* FEATURED AWARD */}
          {awards[0] && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative mb-12 md:mb-14"
            >
              <div className="grid lg:grid-cols-[1.15fr_0.85fr] bg-dark rounded-box-lg overflow-hidden shadow-2xl">

                {/* IMAGE */}
                <div
                  className="relative min-h-[300px] md:min-h-[380px] lg:min-h-[460px] cursor-pointer overflow-hidden"
                  onClick={() =>
                    setSelectedVideo(awards[0].videoUrl || null)
                  }
                >
                  <Image
                    src={
                      awards[0].image ||
                      `https://picsum.photos/seed/award-featured/1000/700`
                    }
                    alt={awards[0].title ?? ''}
                    fill
                    sizes="(max-width: 1023px) 100vw, 700px"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-r from-dark/30 via-dark/10 to-transparent" />

                  {/* PLAY */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-accent transition-all duration-300">
                      <Play className="w-7 h-7 fill-current ml-1" />
                    </div>
                  </div>

                  {/* YEAR */}
                  <div className="absolute top-8 left-8">
                    <span className="px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white font-bold">
                      {awards[0].year}
                    </span>
                  </div>
                </div>


                {/* CONTENT */}
                <div className="relative p-7 md:p-10 lg:p-12 flex flex-col justify-center">

                  <div className="absolute top-8 right-8 w-20 h-20 rounded-full bg-primary/10 blur-xl" />

                  <div className="relative">

                    <div className="w-14 h-14 rounded-box-sm bg-primary flex items-center justify-center text-white mb-6">
                      {FeaturedIcon && <FeaturedIcon className="w-7 h-7" />}
                    </div>

                    <p className="text-accent text-sm font-bold uppercase tracking-[0.2em] mb-4">
                      Featured Recognition
                    </p>

                   <h3 className="text-2xl md:text-3xl lg:text-4xl font-black text-white leading-tight mb-4">
  {awards[0].title}
</h3>
                    <p className="text-white/60 text-lg leading-relaxed mb-7">
                      A milestone that reflects our commitment to excellence,
                      innovation and meaningful impact.
                    </p>

                    {awards[0].videoUrl && (
                      <button
                        onClick={() =>
                          setSelectedVideo(awards[0].videoUrl || null)
                        }
                        className="inline-flex items-center gap-3 px-6 py-4 rounded-full bg-primary text-white font-bold hover:bg-accent transition-all duration-300"
                      >
                        <Play className="w-4 h-4 fill-current" />

                        Watch Award Video

                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}


          {/* OTHER AWARDS */}
          <div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">

              <div>
                <p className="text-accent text-sm font-bold uppercase tracking-[0.2em] mb-2">
                  <span className="inline-flex items-center gap-2.5">
                    <EyebrowMark />
                  More Recognition
                  </span>
                </p>

                <h2 className="text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance">
                  <span className="box-decoration-clone bg-clip-text text-transparent" style={BRAND_GRADIENT_TEXT}>Awards that mark our journey</span>
                </h2>
              </div>

              <div className="hidden md:block w-32 h-[2px] bg-gradient-to-r from-primary to-accent" />
            </div>


            <div className="grid md:grid-cols-3 gap-6">

              {awards.slice(1).map((award, index) => {
                const Icon = award.icon;
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.6,
                      delay: index * 0.1,
                    }}
                    className="group"
                  >

                    <div
                      className="relative aspect-[4/3] rounded-box-lg overflow-hidden cursor-pointer bg-gray-100"
                      onClick={() =>
                        setSelectedVideo(award.videoUrl || null)
                      }
                    >

                      <Image
                        src={
                          award.image ||
                          `https://picsum.photos/seed/award${index + 1}/800/600`
                        }
                        alt={award.title ?? ''}
                        fill
                        sizes="(max-width: 767px) 100vw, 400px"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-dark/20 group-hover:bg-dark/40 transition-all duration-500" />

                      <div className="absolute top-5 left-5">
                        <span className="px-3 py-1.5 rounded-full bg-white/90 text-dark text-sm font-bold">
                          {award.year}
                        </span>
                      </div>

                      {award.videoUrl && (
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="w-14 h-14 rounded-full bg-accent text-white flex items-center justify-center shadow-xl">
                            <Play className="w-5 h-5 fill-current ml-1" />
                          </div>
                        </div>
                      )}
                    </div>


                    <div className="pt-5">

                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-box-sm bg-primary/10 flex items-center justify-center text-primary">
                          <Icon className="w-5 h-5" />
                        </div>

                        <span className="text-sm font-bold text-accent uppercase tracking-wider">
                          {award.year}
                        </span>
                      </div>

                      <h3 className="text-xl md:text-2xl font-bold text-dark leading-tight group-hover:text-primary transition-colors">
                        {award.title}
                      </h3>

                      {award.videoUrl && (
                        <button
                          onClick={() =>
                            setSelectedVideo(award.videoUrl || null)
                          }
                          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-dark hover:text-primary transition-colors"
                        >
                          Watch Video

                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      )}

                    </div>
                  </motion.div>
                );
              })}

            </div>
          </div>

        </div>
      </section>

      <VideoModal
        selectedVideo={selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </>
  );
}


/* =====================================================
   VIDEO MODAL
===================================================== */

function VideoModal({
  selectedVideo,
  onClose,
}: {
  selectedVideo: string | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {selectedVideo && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-dark/90 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="relative w-full max-w-5xl aspect-video bg-black rounded-box-lg overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white"
              onClick={onClose}
              aria-label="Close video"
            >
              <X className="w-6 h-6" />
            </button>

            <video
              src={selectedVideo}
              autoPlay
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}