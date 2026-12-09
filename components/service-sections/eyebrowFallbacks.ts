import type { SectionSettings } from '@/lib/service-sections/types';

/**
 * Eyebrow badges for sections whose WordPress eyebrow is empty, keyed by section ID. They render through the shared
 * `Eyebrow` (Grehasoft brand mark + brand-green text), like every other section eyebrow. A WordPress eyebrow, when one
 * is set, always takes precedence.
 */
const EYEBROW_FALLBACKS: Record<string, string> = {
  'twitter-intro': 'GREHASOFT EXPERTISE',
  'twitter-audience-strategy': 'OUR STRATEGIC APPROACH',
};

/** The eyebrow to show for a section: its WordPress eyebrow, else its fallback badge (if it has one). */
export function sectionEyebrow(settings: Pick<SectionSettings, 'id' | 'eyebrow'>): string | undefined {
  return settings.eyebrow || (settings.id ? EYEBROW_FALLBACKS[settings.id] : undefined);
}
