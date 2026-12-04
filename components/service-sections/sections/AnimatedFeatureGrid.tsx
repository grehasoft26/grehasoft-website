'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { TitledItem } from '@/lib/service-sections/types';
import { ItemIcon } from '../parts';

type Tone = 'light' | 'dark';

/**
 * Balanced, image-free feature card grid with subtle viewport fade-in and stagger animation.
 * Uses 3 columns on desktop when item count divides evenly by 3 (3, 6, 9, ...); otherwise uses a
 * balanced 2-column grid (e.g. 4x2 for 8 items) to avoid empty slots or unbalanced last rows.
 * Respects `prefers-reduced-motion`.
 */
export default function AnimatedFeatureGrid({
  items,
  tone,
  columns = 'auto',
  centerOddLast = false,
  className = 'mt-8 md:mt-9',
}: {
  items: TitledItem[];
  tone: Tone;
  columns?: 'auto' | 2;
  centerOddLast?: boolean;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const dark = tone === 'dark';
  const useThreeColsDesktop = columns === 'auto' && items.length >= 3 && items.length % 3 === 0;

  return (
    <ul
      className={`grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:gap-5 ${
        useThreeColsDesktop ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
      } ${className}`}
    >
      {items.map((item, i) => {
        const isEven = i % 2 === 1;
        const isCenteredOddLast =
          centerOddLast && !useThreeColsDesktop && items.length % 2 === 1 && i === items.length - 1;
        return (
          <motion.li
            key={item.title}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.48,
                    delay: Math.min(i * 0.06, 0.36),
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className={`flex h-full flex-col rounded-[16px] p-5 transition-[border-color,box-shadow] duration-200 ${
              dark
                ? 'bg-white/[0.05] ring-1 ring-white/10 hover:ring-white/20'
                : isEven
                  ? 'border border-[#C9E8D1] bg-[#EAF8EE] shadow-[0_12px_28px_-24px_rgba(5,4,74,0.35)] hover:border-[#1AB728]/45 hover:shadow-[0_16px_34px_-22px_rgba(5,4,74,0.28)]'
                  : 'border border-[#C9DCFF] bg-[#EAF2FF] shadow-[0_12px_28px_-24px_rgba(5,4,74,0.35)] hover:border-primary/35 hover:shadow-[0_16px_34px_-22px_rgba(5,4,74,0.28)]'
            } ${isCenteredOddLast ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.625rem)]' : ''}`}
          >
            <div className="flex items-center gap-3">
              <ItemIcon name={item.icon} tone={tone} size="sm" />
              <h3 className="min-w-0 flex-1 text-[17px] font-bold leading-snug text-[#1AB728]">{item.title}</h3>
            </div>
            <p className={`mt-2.5 text-[15px] leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>
              {item.text}
            </p>
          </motion.li>
        );
      })}
    </ul>
  );
}
