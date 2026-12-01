'use client';

import { useId, useState } from 'react';
import { RedesignAfter, RedesignBefore } from '../illustrations';

/**
 * Interactive before/after comparison for the redesign section. A native range input (keyboard: arrows, Home/End)
 * drives the divider, so it is accessible without custom key handling; the visible handle shows the input's focus
 * ring. Without JavaScript it renders at 50 / 50. The pictures are decorative; the label describes them.
 */
export default function BeforeAfterCompare({ label }: { label: string }) {
  const [pos, setPos] = useState(50);
  const id = useId();
  return (
    <figure className="overflow-hidden rounded-[22px] border border-dark/[0.08] bg-white shadow-[0_30px_60px_-40px_rgba(5,4,74,0.45)]">
      <div className="flex items-center gap-1.5 border-b border-dark/[0.06] bg-[#EEF2FB] px-4 py-3" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-[#C3CBDD]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#C3CBDD]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#C3CBDD]" />
        <span className="ml-4 h-4 w-40 rounded-full bg-white sm:w-56" />
      </div>
      <div className="relative aspect-[16/10] select-none">
        <RedesignAfter className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <RedesignBefore className="h-full w-full" />
        </div>
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-dark/80 px-3 py-1 text-xs font-semibold text-white md:left-4 md:top-4" aria-hidden="true">Before</span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white md:right-4 md:top-4" aria-hidden="true">After</span>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`${label}. Move the slider to compare the old and redesigned layouts`}
          aria-valuetext={`${pos}% of the old layout shown`}
          className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize appearance-none bg-transparent opacity-0"
        />
        <div className="pointer-events-none absolute inset-y-0 z-[5] w-0.5 -translate-x-1/2 bg-primary peer-focus-visible:bg-dark" style={{ left: `${pos}%` }} aria-hidden="true" />
        <div
          className="pointer-events-none absolute top-1/2 z-[5] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-primary bg-white text-primary shadow-lg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dark"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 6l-4 4 4 4M13 6l4 4-4 4" />
          </svg>
        </div>
      </div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
