'use client';

import { useEffect, useRef, useState } from 'react';
import axios from '@/lib/axios';
import { getClients } from '@/lib/backend-api';
import { motion } from 'motion/react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import EyebrowMark from '@/components/ui/EyebrowMark';

const LOGO_BOX_W = 220;
const LOGO_BOX_H = 100;
// Every logo gets roughly the same visible area, so wide and compact marks carry similar visual weight.
const LOGO_TARGET_AREA = LOGO_BOX_W * LOGO_BOX_H * 0.45;

// Visible content of an image, as fractions of its full size, plus its aspect ratio.
type ContentBox = { x: number; y: number; w: number; h: number; aspect: number };

const contentBoxCache = new Map<string, Promise<ContentBox | null>>();

// Same-origin Next.js optimizer URL. Widths must be in the default imageSizes/deviceSizes.
const optimizedLogoUrl = (src: string, width: 256 | 640) =>
  `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

// Finds the bounding box of non-transparent, non-white pixels so padding baked into
// a logo file doesn't shrink it. The image is read through the same-origin Next.js
// optimizer because the WordPress media host doesn't send CORS headers.
function measureContentBox(src: string): Promise<ContentBox | null> {
  if (!contentBoxCache.has(src)) {
    contentBoxCache.set(src, new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const width = img.naturalWidth;
          const height = img.naturalHeight;
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx || !width || !height) return resolve(null);
          ctx.drawImage(img, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);

          let minX = width, minY = height, maxX = -1, maxY = -1;
          for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
              const i = (y * width + x) * 4;
              const isBackground = data[i + 3] < 16 || (data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235);
              if (isBackground) continue;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
          if (maxX < 0) return resolve(null);

          resolve({
            x: minX / width,
            y: minY / height,
            w: (maxX - minX + 1) / width,
            h: (maxY - minY + 1) / height,
            aspect: width / height,
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = optimizedLogoUrl(src, 256);
    }));
  }
  return contentBoxCache.get(src)!;
}

function ClientLogo({
  src,
  alt,
  boxClassName = 'w-[220px] h-[100px] shrink-0',
  loading,
  fallback,
  deferred = false,
  optimize = false,
}: {
  src: string;
  alt: string;
  // Must keep the LOGO_BOX_W:LOGO_BOX_H shape; the fit below is in percentages of it.
  boxClassName?: string;
  loading?: 'lazy' | 'eager';
  // Shown instead of the image when there is no src or it fails to load.
  fallback?: React.ReactNode;
  // Render only the empty box: no image request and no measurement yet.
  deferred?: boolean;
  // Display the optimizer's resized copy instead of the original upload.
  optimize?: boolean;
}) {
  const [box, setBox] = useState<ContentBox | null>(null);
  const [failed, setFailed] = useState(false);
  // Set once the optimizer copy fails; the original upload is then tried a single time
  const [useOriginal, setUseOriginal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBox(null);
    setFailed(false);
    setUseOriginal(false);
    if (!src || deferred) return;
    measureContentBox(src).then((result) => {
      if (!cancelled) setBox(result);
    });
    return () => {
      cancelled = true;
    };
  }, [src, deferred]);

  if (deferred) {
    return <div className={`relative flex items-center justify-center overflow-hidden ${boxClassName}`} />;
  }

  if (fallback && (!src || failed)) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden ${boxClassName}`}>
        {fallback}
      </div>
    );
  }

  let fit: React.CSSProperties | undefined;
  if (box) {
    // Size the visible content to the target area, capped by the logo box.
    const ratio = (box.w * box.aspect) / box.h;
    let contentH = Math.sqrt(LOGO_TARGET_AREA / ratio);
    let contentW = contentH * ratio;
    if (contentW > LOGO_BOX_W) {
      contentW = LOGO_BOX_W;
      contentH = contentW / ratio;
    }
    if (contentH > LOGO_BOX_H) {
      contentH = LOGO_BOX_H;
      contentW = contentH * ratio;
    }

    // Scale the whole image so its content hits that size, then centre the content.
    // Expressed as percentages of the box so it scales with responsive boxes.
    const imgH = contentH / box.h;
    const imgW = imgH * box.aspect;
    fit = {
      position: 'absolute',
      left: `${(((LOGO_BOX_W - contentW) / 2 - box.x * imgW) / LOGO_BOX_W) * 100}%`,
      top: `${(((LOGO_BOX_H - contentH) / 2 - box.y * imgH) / LOGO_BOX_H) * 100}%`,
      width: `${(imgW / LOGO_BOX_W) * 100}%`,
      height: `${(imgH / LOGO_BOX_H) * 100}%`,
      maxWidth: 'none',
    };
  }

  const optimized = optimize && !!src && !useOriginal;

  const handleError = () => {
    // If the optimizer fails, retry with the original upload; a second failure is left as is
    if (optimized) {
      setUseOriginal(true);
    } else if (fallback) {
      setFailed(true);
    }
  };

  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${boxClassName}`}>
      <img
        // The 256px copy is the one measureContentBox already fetched, so normal displays reuse it
        src={optimized ? optimizedLogoUrl(src, 256) : src}
        srcSet={optimized ? `${optimizedLogoUrl(src, 256)} 1x, ${optimizedLogoUrl(src, 640)} 2x` : undefined}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={optimized || fallback ? handleError : undefined}
        style={fit}
        className={`
          block
          ${fit ? '' : '!w-full !h-full'}
          object-contain
          object-center
          opacity-100
          transition-all
          duration-500
        `}
      />
    </div>
  );
}

const GRID_PAGE_SIZE = 15;

export default function Clients({
  initialClients = [],
  variant = 'marquee',
}: {
  initialClients?: any[];
  variant?: 'marquee' | 'grid';
}) {
  const [clients, setClients] = useState<any[]>([]);
  const [visibleCount, setVisibleCount] = useState(GRID_PAGE_SIZE);
  const gridSentinelRef = useRef<HTMLDivElement>(null);
  const hasMoreGridClients = variant === 'grid' && visibleCount < clients.length;
  const marqueeRef = useRef<HTMLDivElement>(null);
  // The marquee sits far below the hero; its logos wait until it nears the viewport
  // so they don't compete with the hero video for bandwidth.
  const [marqueeLogosReady, setMarqueeLogosReady] = useState(false);

  useEffect(() => {
    const marquee = marqueeRef.current;
    if (variant !== 'marquee' || marqueeLogosReady || !marquee) return;

    if (typeof IntersectionObserver === 'undefined') {
      setMarqueeLogosReady(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setMarqueeLogosReady(true);
      },
      { rootMargin: '1200px 0px' }
    );
    observer.observe(marquee);

    return () => observer.disconnect();
  }, [variant, marqueeLogosReady]);

  // Reveal the next batch when the sentinel below the grid nears the viewport.
  // Each observer fires at most once, then a fresh one is attached after the new
  // batch renders, so a single scroll can't skip batches.
  useEffect(() => {
    const sentinel = gridSentinelRef.current;
    if (!hasMoreGridClients || !sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setVisibleCount((count) => Math.min(count + GRID_PAGE_SIZE, clients.length));
      },
      { rootMargin: '0px 0px 200px 0px' }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasMoreGridClients, visibleCount, clients.length]);

  useEffect(() => {
    if (initialClients && initialClients.length > 0) {
      const clientsWithImages = initialClients.map((client: any) => ({
        ...client,
        image: client.featured_image_url || "/images/placeholder.jpg",
      }));
      setClients(clientsWithImages);
      return;
    }

    const fetchClients = async () => {
      try {
        const res = await getClients();

        const clientsWithImages = (res || []).map((client: any) => ({
          ...client,
          image:
            client.featured_image_url ||
            "/images/placeholder.jpg",
        }));

        setClients(clientsWithImages);
      } catch (error: any) {
        console.warn("Error fetching clients:", error?.message || error);
      }
    };

    fetchClients();
  }, [initialClients]);

  return (
    <section className={`${variant === 'grid' ? 'py-12 md:py-16' : 'py-24 md:py-32'} bg-[#02025c] relative overflow-hidden`}>
      {/* Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-500/10 blur-[180px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-green-500/10 blur-[180px] rounded-full" />
      </div>

      {/* Grid layout (/portfolio): a wider container (up to 1536px, same 16/24/32px side padding as container-custom)
          so the logo panel uses more of the viewport; the carousel layout keeps container-custom. */}
      <div className={`${variant === 'grid' ? 'mx-auto w-full max-w-[1536px] px-4 sm:px-6 lg:px-8' : 'container-custom'} relative z-10`}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mb-8 md:mb-10 flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
        >
          {/* Left: badge + heading */}
          <div className="shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-4 sm:mb-5">
              <EyebrowMark />
              <span className="text-xs font-bold text-accent uppercase tracking-widest">
                Trusted By Industry Leaders
              </span>
            </div>

            {/* Solid white heading (the brand gradient starts in navy, which disappears on this navy background). */}
            <h2 className="text-6xl sm:text-7xl md:text-8xl lg:text-[70px] font-black leading-none tracking-[-4px] text-white">
              Clients
            </h2>
          </div>

          {/* Right: description (one line from lg) with the two decorative dots beneath it; vertically centred on
              the badge + heading block. */}
          <div className="min-w-0">
            <p className="text-base sm:text-lg md:text-xl xl:text-2xl text-white/50 font-normal leading-relaxed text-balance lg:whitespace-nowrap">
              Our clients are everything to us; so are we to them.
            </p>

            <div aria-hidden="true" className="flex gap-2 mt-3">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <div className="w-2 h-2 rounded-full bg-green-400" />
            </div>
          </div>
        </motion.div>

        {variant === 'grid' ? (
          clients.length > 0 && (
          <>
            {/* LOGO GRID */}
            <div className="bg-white rounded-box-lg p-4 sm:p-6 lg:p-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 min-[90rem]:grid-cols-6 gap-3 sm:gap-4 lg:gap-6">
              {clients.slice(0, visibleCount).map((client, index) => {
                const url = client.acf?.website_url;
                const logo = (
                  <ClientLogo
                    src={client.featured_image_url || ''}
                    alt={client.title.rendered}
                    boxClassName="w-full aspect-[11/5]"
                    loading="lazy"
                    optimize
                    fallback={
                      <span
                        className="px-2 text-center text-sm sm:text-base font-bold text-[#02025c]/70 leading-tight"
                        dangerouslySetInnerHTML={{ __html: client.title.rendered }}
                      />
                    }
                  />
                );
                const cellClassName = 'flex items-center justify-center p-2 sm:p-3 rounded-box-sm transition-colors duration-300';

                return url ? (
                  <a
                    key={client.id ?? index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${cellClassName} hover:bg-[#02025c]/[0.04]`}
                  >
                    {logo}
                  </a>
                ) : (
                  <div key={client.id ?? index} className={cellClassName}>
                    {logo}
                  </div>
                );
              })}
            </div>

            {hasMoreGridClients && (
              <div
                ref={gridSentinelRef}
                role="status"
                aria-label="Loading more clients"
                className="flex justify-center gap-2 mt-10"
              >
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse [animation-delay:150ms]" />
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse [animation-delay:300ms]" />
              </div>
            )}
          </>
          )
        ) : (
        <>
        {/* LOGO MARQUEE */}
        <div ref={marqueeRef} className="relative bg-white border-y border-white/10 py-2 overflow-hidden">
          {/* Left Fade */}
          <div className="absolute left-0 top-0 z-20 h-full w-32 bg-gradient-to-r from-[#02025c]/40 via-[#02025c]/10 to-transparent" />

          {/* Right Fade */}
          <div className="absolute right-0 top-0 z-20 h-full w-32 bg-gradient-to-l from-[#02025c]/40 via-[#02025c]/10 to-transparent" />

        <div className="clients-marquee-track flex items-center gap-24 pr-24 w-max">
  {[...clients, ...clients].map((client, index) => {
    const logo = client.image;
    const name = client.title.rendered;
    const url = client.acf?.website_url;

    if (!logo) return null;

    return (
      <a
        key={index}
        href={url || '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="
          group
          relative
          flex
          items-center
          justify-center
          min-w-[260px]
          h-[108px]
          shrink-0
        "
      >
        {/* TOP LINE */}
        <div
          className="
            absolute
            top-0
            left-0
            h-[1px]
            w-0
            bg-primary
            group-hover:w-full
            transition-all
            duration-500
          "
        />

        {/* BOTTOM LINE */}
        <div
          className="
            absolute
            bottom-0
            right-0
            h-[1px]
            w-0
            bg-accent
            group-hover:w-full
            transition-all
            duration-500
          "
        />

        {/* GLOW */}
        <div
          className="
            absolute
            inset-0
            bg-gradient-to-r
            from-primary/0
            to-accent/0
            group-hover:from-primary/5
            group-hover:to-accent/5
            rounded-box-sm
            transition-all
            duration-500
          "
        />

        <ClientLogo src={logo} alt={name} deferred={!marqueeLogosReady} optimize />
      </a>
    );
  })}
</div>
        </div>

        <div className="flex justify-center mt-12">
          <Link href="/portfolio#clients" className="btn-primary inline-flex items-center gap-2 group">
            View All Clients
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
        </>
        )}

        {/* BUTTON */}
        {/* <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="flex justify-center mt-20"
        >
          <Link
            href="/portfolio"
            className="group relative px-10 py-5 rounded-full border border-white/10 overflow-hidden hover:border-green-400/50 transition-all duration-500"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-green-400/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />

            <div className="relative flex items-center gap-3">
              <span className="text-white uppercase tracking-wider font-bold">
                View All Clients
              </span>

              <ArrowRight className="w-5 h-5 text-green-400 group-hover:translate-x-2 transition-transform duration-500" />
            </div>
          </Link>
        </motion.div> */}
      </div>
    </section>
  );
}