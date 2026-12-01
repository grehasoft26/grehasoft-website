import type { IconGridSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader from '../SectionHeader';
import CtaLink from '../CtaLink';
import { ItemIcon } from '../parts';

/**
 * Compact icon collections. `index`: a sticky heading beside a two-column hairline index (icon, title, one short
 * line) for long lists such as industries. `5-col` / `4-col`: an even grid of small tiles under a centred heading.
 */
export default function IconGrid({ section, headingId }: { section: IconGridSection; headingId: string }) {
  const { settings, items, variant = '5-col' } = section;
  const tone = settings.background === 'navy' ? 'dark' : 'light';
  const dark = tone === 'dark';

  if (variant === 'index') {
    return (
      <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
            <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} />
            {settings.cta && <div className="mt-7"><CtaLink link={settings.cta} tone={tone} /></div>}
          </div>
          <ul className={`grid border-t sm:grid-cols-2 sm:gap-x-10 lg:col-span-8 ${dark ? 'border-white/10' : 'border-dark/10'}`}>
            {items.map((item) => (
              <li key={item.title} className={`flex gap-4 border-b py-5 ${dark ? 'border-white/10' : 'border-dark/10'}`}>
                <ItemIcon name={item.icon} tone={tone} size="sm" />
                <div className="min-w-0">
                  <h3 className={`text-base font-bold leading-snug ${dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
                  <p className={`mt-1 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </SectionShell>
    );
  }

  const cols = variant === '4-col' ? 'lg:grid-cols-4' : 'lg:grid-cols-5';
  return (
    <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
      <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} align="center" className="mb-8" />
      <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${cols}`}>
        {items.map((item) => (
          <li key={item.title} className={`rounded-[18px] p-5 ${dark ? 'bg-white/[0.05] ring-1 ring-white/10' : 'border border-dark/[0.08] bg-white'}`}>
            <ItemIcon name={item.icon} tone={tone} size="sm" />
            <h3 className={`mt-4 text-base font-bold leading-snug ${dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
            <p className={`mt-1.5 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
