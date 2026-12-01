import type { TitledItem } from '@/lib/service-sections/types';
import { ItemIcon } from '../parts';
import LayoutThumb from './LayoutThumb';

/**
 * Infinite marquee of showcase cards (Web Design Solutions).
 *
 * How it loops: the track holds the card list twice, side by side. Each copy ends with the same 24px gap, so the
 * two copies are exactly equal in width and translating the track by -50% lands the second copy precisely where
 * the first began. The keyframes restart at that point, so the loop has no jump or gap. Pure CSS: no JavaScript,
 * no animation library. Only `transform` animates (compositor-only, no layout shift).
 *
 * Accessibility: the second copy is aria-hidden and inert, so assistive technology reads each card once and nothing
 * in it can take focus; its titles are <p> rather than <h3>, so the heading outline lists each card once. The strip is a labelled, focusable region; hovering it or focusing it pauses the motion.
 * With prefers-reduced-motion the animation is removed, the duplicate is hidden and the strip becomes a static row
 * that scrolls horizontally (keyboard: focus it and use the arrow keys).
 *
 * The strip runs the full viewport width (the section clips horizontal overflow with `overflow-x: clip`), with soft
 * fades at both edges. Cards are 310 / 350 / 400px wide; in a flex row they share the tallest card's height.
 */
const CSS = `
@keyframes sc-marquee { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
.sc-track { animation: sc-marquee var(--sc-duration, 60s) linear infinite; }
.sc-strip:hover .sc-track, .sc-strip:focus-within .sc-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .sc-track { animation: none; }
  .sc-strip { overflow-x: auto; scroll-snap-type: x proximity; -webkit-mask-image: none !important; mask-image: none !important; }
  .sc-copy[aria-hidden="true"] { display: none; }
  .sc-copy { padding-left: max(1rem, calc((100vw - 76rem) / 2)); }
  .sc-copy > li { scroll-snap-align: start; scroll-margin-left: max(1rem, calc((100vw - 76rem) / 2)); }
}`;

/** `duplicate` renders the title as a <p> so the hidden loop copy adds no headings to the document outline. */
function Card({ item, index, duplicate = false }: { item: TitledItem; index: number; duplicate?: boolean }) {
  const green = index % 2 === 1;
  const Title = duplicate ? 'p' : 'h3';
  return (
    <li className="relative flex w-[310px] shrink-0 flex-col rounded-[20px] border border-dark/[0.07] bg-white p-5 shadow-[0_18px_40px_-32px_rgba(5,4,74,0.4)] md:w-[350px] md:p-6 lg:w-[400px]">
      <span aria-hidden="true" className={`absolute left-6 top-0 h-[3px] w-10 rounded-b-full ${green ? 'bg-accent' : 'bg-primary'}`} />
      <div className="flex h-[150px] items-center justify-center rounded-[14px] bg-[#F6F8FD] md:h-[164px]">
        <LayoutThumb index={index} className="h-[118px] w-auto md:h-[128px]" />
      </div>
      <div className="mt-5 flex items-center gap-3">
        <ItemIcon name={item.icon} size="sm" />
        <Title className="text-[17px] font-bold leading-snug tracking-[-0.01em] text-dark md:text-lg">{item.title}</Title>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-text-gray">{item.text}</p>
    </li>
  );
}

export default function ShowcaseCarousel({ items, label }: { items: TitledItem[]; label?: string }) {
  if (!items.length) return null;
  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label ? `${label}: website types` : 'Website types'}
      tabIndex={0}
      className="sc-strip relative left-1/2 w-screen -translate-x-1/2 rounded-[20px] py-3 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      style={{
        maskImage: 'linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent)',
      }}
    >
      <style>{CSS}</style>
      <div className="sc-track flex w-max" style={{ ['--sc-duration' as string]: `${items.length * 12}s` }}>
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            className="sc-copy flex gap-6 pr-6"
            {...(copy === 1 ? { 'aria-hidden': true, inert: true } : {})}
          >
            {items.map((item, i) => (
              <Card key={item.title} item={item} index={i} duplicate={copy === 1} />
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
