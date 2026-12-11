'use client';

import { useEffect, useRef } from 'react';

/** Grehasoft PMS walkthrough (1440 x 720, 2:1, 15s, H.264, no audio track; its index is at the start of the file). */
const VIDEO_SRC = '/images/pms-showcase/GREHASOFT_PMS_Showcase.mp4';
/** The video's first frame, so nothing jumps when playback starts. */
const POSTER_SRC = '/images/pms-showcase/GREHASOFT_PMS_Showcase-poster.webp';
/** Start a little before the video scrolls into view, so it is already moving when it appears. */
const PLAY_MARGIN = '200px 0px';
/** Allow the metadata fetch only within about a screen of the video (browsers treat `preload` as a hint and often
 *  buffer well beyond the metadata, so a far-off video starts at `preload="none"`). */
const PRELOAD_MARGIN = '1000px 0px';

/**
 * PMS product video in the showcase frame: muted, looping and inline, shown whole (object-contain) in a fixed 2:1
 * box (the video's own ratio), so it never crops, stretches or shifts layout.
 *
 * Playback is driven from here rather than by the `autoPlay` attribute, which would start loading and playing as
 * soon as the page loads, wherever the section is, and even for visitors who asked for reduced motion:
 * - It plays only while the frame is on or near the screen and the tab is visible, and pauses otherwise.
 * - Nothing is fetched while it is far down the page (`preload="none"`); within about a screen it switches to
 *   `preload="metadata"`, and the poster covers the frame until the first frame plays.
 * - Reduced motion: it never starts on its own; native controls appear so it can still be played by choice.
 * - A blocked autoplay or a failed load leaves the poster in place. No React state, so nothing re-renders.
 */
export default function PmsShowcaseVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // React sets `muted` as a property after hydration; set it before any play() call, as autoplay requires.
    video.muted = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let near = false;

    const sync = () => {
      video.controls = reduce.matches;
      if (reduce.matches || !near || document.hidden) {
        if (!video.paused && !reduce.matches) video.pause();
        return;
      }
      if (video.paused) {
        // Rejected when autoplay is blocked (e.g. Low Power Mode) or interrupted by a pause: keep the poster.
        video.play().catch(() => {});
      }
    };

    let observer: IntersectionObserver | undefined;
    let preloadObserver: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      preloadObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          video.preload = 'metadata';
          preloadObserver?.disconnect();
        },
        { rootMargin: PRELOAD_MARGIN },
      );
      preloadObserver.observe(video);
      observer = new IntersectionObserver(
        ([entry]) => {
          near = entry.isIntersecting;
          sync();
        },
        { rootMargin: PLAY_MARGIN },
      );
      observer.observe(video);
    } else {
      video.preload = 'metadata';
      near = true;
    }
    sync();
    reduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      preloadObserver?.disconnect();
      observer?.disconnect();
      reduce.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, []);

  return (
    <div className="rounded-box-lg border border-white/10 bg-white/5 p-1 shadow-2xl sm:p-1.5 lg:p-2">
      {/* Navy (the video's own backdrop) behind the poster, so loading never flashes white or black. */}
      <div className="aspect-[2/1] w-full overflow-hidden rounded-box-sm bg-dark">
        <video
          ref={videoRef}
          className="block h-full w-full object-contain"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          disableRemotePlayback
          aria-label="Grehasoft PMS product walkthrough: the company overview dashboard, projects, client management, invoices and finance, financial dashboard, live monitor, HR document automation and backup screens, shown with sample data"
        />
      </div>
    </div>
  );
}
