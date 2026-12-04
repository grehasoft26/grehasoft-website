'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TitledItem } from '@/lib/service-sections/types';
import CtaLink from '../CtaLink';
import { getIcon } from '../parts';

export const WEB_DESIGN_SLIDER_AUTOPLAY_MS = 4500;

/** Normalize a raw track index into [0, count - 1] with seamless wrap-around. */
export function normalizeSlideIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/** Next logical slide index (wraps seamlessly from last card to first). */
export function getNextSlideIndex(current: number, count: number): number {
  return normalizeSlideIndex(current + 1, count);
}

/** Previous logical slide index (wraps seamlessly from first card to last). */
export function getPrevSlideIndex(current: number, count: number): number {
  return normalizeSlideIndex(current - 1, count);
}

function getVisibleCountForWidth(width: number): number {
  if (width >= 1024) return 3;
  if (width >= 768) return 2;
  return 1;
}

const SOLUTION_CARD_BACKGROUND = {
  backgroundColor: '#05044a',
  backgroundImage:
    'radial-gradient(ellipse 42% 38% at 100% 100%, rgba(26, 183, 40, 0.72) 0%, rgba(26, 183, 40, 0.24) 45%, transparent 100%)',
} as const;

function SolutionCard({
  item,
  duplicate = false,
}: {
  item: TitledItem;
  duplicate?: boolean;
}) {
  const Title = duplicate ? 'p' : 'h3';
  const Icon = getIcon(item.icon);

  return (
    <article
      style={SOLUTION_CARD_BACKGROUND}
      className="relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/15 p-6 text-white transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-7"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white ring-1 ring-white/20">
          <Icon aria-hidden="true" strokeWidth={1.75} className="h-[18px] w-[18px] shrink-0 text-white" />
        </span>
        <Title className="text-[17px] font-bold leading-snug tracking-[-0.01em] text-white md:text-lg">
          {item.title}
        </Title>
      </div>
      <p className="mt-3.5 text-[15px] leading-relaxed text-white/90">{item.text}</p>
      {item.cta && (
        <div className="mt-5 pt-2">
          <CtaLink link={item.cta} variant="secondary" tone="dark" />
        </div>
      )}
    </article>
  );
}

/**
 * Controlled, autoplaying, seamlessly looping services slider scoped exclusively to the
 * Website Design "Web Design Solutions" (`custom-website-design`) section.
 *
 * - Clean white cards with no background image or card thumbnail artwork.
 * - Visible, accessible Left/Right arrow buttons usable across desktop, tablet, and mobile.
 * - Seamless infinite looping via cloned edge slides + CSS transform transitions.
 * - Autoplay every 4.5s that resets immediately after any manual navigation.
 */
export default function WebDesignSolutionsSlider({
  items,
  label,
}: {
  items: TitledItem[];
  label?: string;
}) {
  const count = items.length;
  const cloneCount = Math.min(3, count);

  const [visibleCount, setVisibleCount] = useState(3);
  const [trackIndex, setTrackIndex] = useState(cloneCount);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [interactionTick, setInteractionTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const isSnappingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateLayout = () => setVisibleCount(getVisibleCountForWidth(window.innerWidth));
    updateLayout();
    window.addEventListener('resize', updateLayout);

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', onChange);
      return () => {
        window.removeEventListener('resize', updateLayout);
        mq.removeEventListener?.('change', onChange);
      };
    }

    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  const stepBy = useCallback(
    (delta: number, isManual: boolean) => {
      if (count <= 1) return;
      if (isManual) {
        setInteractionTick((t) => t + 1);
      }
      if (isSnappingRef.current) return;
      if (reducedMotion) {
        setTransitionEnabled(false);
        setTrackIndex((prev) => cloneCount + normalizeSlideIndex(prev - cloneCount + delta, count));
        return;
      }
      setTransitionEnabled(true);
      setTrackIndex((prev) => {
        const next = prev + delta;
        const maxTrack = count + cloneCount;
        if (next < 0) return cloneCount + count - 1;
        if (next > maxTrack) return cloneCount;
        return next;
      });
    },
    [count, cloneCount, reducedMotion],
  );

  const handleNext = useCallback(() => stepBy(1, true), [stepBy]);
  const handlePrev = useCallback(() => stepBy(-1, true), [stepBy]);

  const handleJumpTo = useCallback(
    (targetLogicalIndex: number) => {
      if (count <= 1) return;
      setInteractionTick((t) => t + 1);
      setTransitionEnabled(!reducedMotion);
      setTrackIndex(cloneCount + normalizeSlideIndex(targetLogicalIndex, count));
    },
    [count, cloneCount, reducedMotion],
  );

  const handleTransitionEnd = useCallback(() => {
    if (count <= 1) return;
    if (trackIndex >= cloneCount + count) {
      isSnappingRef.current = true;
      setTransitionEnabled(false);
      setTrackIndex((prev) => prev - count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          isSnappingRef.current = false;
        });
      });
    } else if (trackIndex < cloneCount) {
      isSnappingRef.current = true;
      setTransitionEnabled(false);
      setTrackIndex((prev) => prev + count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          isSnappingRef.current = false;
        });
      });
    }
  }, [count, cloneCount, trackIndex]);

  // Autoplay timer — stays active and resets immediately whenever `interactionTick` increments from manual navigation
  useEffect(() => {
    if (count <= 1 || reducedMotion) return;
    const id = window.setInterval(() => {
      stepBy(1, false);
    }, WEB_DESIGN_SLIDER_AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, reducedMotion, interactionTick, stepBy]);

  if (!count) return null;

  const activeIndex = normalizeSlideIndex(trackIndex - cloneCount, count);
  const leadingClones = items.slice(count - cloneCount).map((item, idx) => ({
    item,
    logicalIndex: count - cloneCount + idx,
    duplicate: true,
    key: `lead-${idx}-${item.title}`,
  }));
  const realSlides = items.map((item, idx) => ({
    item,
    logicalIndex: idx,
    duplicate: false,
    key: `real-${idx}-${item.title}`,
  }));
  const trailingClones = items.slice(0, cloneCount).map((item, idx) => ({
    item,
    logicalIndex: idx,
    duplicate: true,
    key: `trail-${idx}-${item.title}`,
  }));
  const allSlides = count > 1 ? [...leadingClones, ...realSlides, ...trailingClones] : realSlides;

  const effectiveVisible = Math.min(visibleCount, count);
  const slideWidthPct = 100 / effectiveVisible;
  const translatePct = -(trackIndex * slideWidthPct);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label ? `${label} slider` : 'Web Design Solutions slider'}
      className="relative"
    >
      <div className="flex items-center gap-2.5 sm:gap-4">
        {count > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous service"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dark/15 bg-white text-dark shadow-sm transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-11 sm:w-11"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
        )}

        <div className="min-w-0 flex-1 overflow-hidden py-2">
          <div
            onTransitionEnd={handleTransitionEnd}
            className={`flex items-stretch ${
              transitionEnabled ? 'transition-transform duration-500 ease-out' : 'transition-none'
            }`}
            style={{ transform: `translate3d(${translatePct}%, 0, 0)` }}
          >
            {allSlides.map(({ item, duplicate, key }) => (
              <div
                key={key}
                className="shrink-0 px-2 sm:px-2.5"
                style={{ width: `${slideWidthPct}%` }}
                {...(duplicate ? { 'aria-hidden': true, inert: true } : {})}
              >
                <SolutionCard item={item} duplicate={duplicate} />
              </div>
            ))}
          </div>
        </div>

        {count > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next service"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dark/15 bg-white text-dark shadow-sm transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-11 sm:w-11"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2" role="tablist" aria-label="Slide navigation">
          {items.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show ${item.title}`}
                onClick={() => handleJumpTo(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  active ? 'w-7 bg-primary' : 'w-2.5 bg-dark/20 hover:bg-dark/40'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
