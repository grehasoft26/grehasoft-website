'use client';

import { useId, useState } from 'react';
import {
  Clock,
  Code2,
  Globe,
  Layers,
  LayoutGrid,
  MapPin,
  Monitor,
  RefreshCw,
  Search,
  ShoppingCart,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';

const FAQ_ICONS = [
  Monitor,
  Code2,
  Layers,
  Clock,
  Smartphone,
  Search,
  RefreshCw,
  Globe,
  ShoppingCart,
  MapPin,
  TrendingUp,
  Wallet,
  LayoutGrid,
] as const;

/**
 * Accessible single-open FAQ accordion: each question is an H3 wrapping a native button (aria-expanded /
 * aria-controls; Enter, Space and Tab work natively) inside a compact rounded card with alternating blue/green icons
 * and circular plus/minus controls. Only one item remains open at a time (managed via `activeIndex`); the first
 * question starts open.
 */
export default function FaqAccordion({
  items,
  tone = 'light',
}: {
  items: { question: string; answer: string }[];
  tone?: 'light' | 'dark';
  surface?: 'white' | 'tint';
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);
  const base = useId();
  const toggle = (i: number) => setActiveIndex((prev) => (prev === i ? null : i));
  const dark = tone === 'dark';

  return (
    <div className="space-y-2.5">
      {items.map((item, i) => {
        const isOpen = activeIndex === i;
        const isGreen = i % 2 === 1;
        const Icon = FAQ_ICONS[i % FAQ_ICONS.length];
        const btnId = `${base}-q${i}`;
        const panelId = `${base}-a${i}`;

        return (
          <div
            key={item.question}
            className={`rounded-[14px] border transition-[background-color,border-color,box-shadow] duration-200 ${
              dark
                ? isOpen
                  ? 'border-white/25 bg-white/[0.08]'
                  : 'border-white/10 bg-white/[0.04]'
                : isOpen
                  ? 'border-[#0753F6]/25 bg-[linear-gradient(135deg,#F3F8FF_0%,#E6F0FF_100%)] shadow-[0_10px_24px_-16px_rgba(7,83,246,0.28)]'
                  : 'border-dark/[0.07] bg-white shadow-[0_6px_18px_-14px_rgba(5,4,74,0.14)] hover:border-[#0753F6]/25'
            }`}
          >
            <h3 className="m-0">
              <button
                type="button"
                id={btnId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className="group flex w-full items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-3.5 sm:px-4 sm:py-3"
              >
                <span className="flex min-w-0 flex-1 items-center gap-3 sm:gap-3.5">
                  {/* Compact alternating blue / green icon badge */}
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      dark
                        ? 'bg-white/10 text-white'
                        : isGreen
                          ? 'bg-[#1AB728]/12 text-[#1AB728]'
                          : 'bg-[#0753F6]/10 text-[#0753F6]'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.9} />
                  </span>

                  {/* Subtle vertical divider between icon and question */}
                  <span
                    aria-hidden="true"
                    className={`hidden h-5 w-px shrink-0 sm:inline-block ${
                      dark ? 'bg-white/15' : 'bg-dark/10'
                    }`}
                  />

                  <span
                    className={`min-w-0 flex-1 text-[15px] font-bold leading-snug sm:text-[15.5px] ${
                      dark
                        ? 'text-white'
                        : isOpen
                          ? 'text-[#0753F6]'
                          : 'text-[#05044A] group-hover:text-[#0753F6]'
                    }`}
                  >
                    {item.question}
                  </span>
                </span>

                {/* Compact circular plus / minus control */}
                <span
                  aria-hidden="true"
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                    isOpen
                      ? 'border-[#0753F6] bg-[#0753F6] text-white shadow-[0_4px_10px_-4px_rgba(7,83,246,0.55)]'
                      : dark
                        ? 'border-white/30 text-white'
                        : 'border-dark/15 bg-white text-[#05044A] group-hover:border-[#0753F6] group-hover:text-[#0753F6]'
                  }`}
                >
                  <span className="absolute h-[1.5px] w-2.5 rounded bg-current" />
                  <span
                    className={`absolute h-2.5 w-[1.5px] rounded bg-current transition-transform duration-200 motion-reduce:transition-none ${
                      isOpen ? 'scale-y-0' : ''
                    }`}
                  />
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div className="overflow-hidden">
                <p
                  className={`px-3.5 pb-3.5 pt-0 text-[14.5px] leading-[1.65] sm:pl-[77px] sm:pr-10 sm:pb-4 ${
                    dark ? 'text-white/75' : 'text-[#444444]'
                  }`}
                >
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
