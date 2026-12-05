import Image from 'next/image';

/**
 * The Grehasoft G brand mark shown before every eyebrow / badge label on the site: the original standalone logo
 * symbol (/images/icon.png, also the favicon), 18px high and 20px from 768px, at its own proportions, decorative
 * (empty alt) and never shrinking. This is the mark first used by the service-page section eyebrow (SectionHeader's
 * `Eyebrow`); keep every eyebrow on this one component so the mark stays identical everywhere.
 */
export default function EyebrowMark() {
  return <Image src="/images/icon.png" alt="" aria-hidden="true" width={22} height={20} className="h-[18px] w-auto shrink-0 md:h-5" />;
}
