import type { IconGridSection } from '@/lib/service-sections/types';
import SectionShell from '../SectionShell';
import SectionHeader, { Eyebrow, LOGO_GRADIENT_TEXT, SECTION_H2_CLASS, SectionHeading } from '../SectionHeader';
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

  const cols = variant === '4-col' ? 'lg:grid-cols-4' : 'lg:grid-cols-5';
  const isFacebookAdsIndustries =
    settings.id === 'facebook-ads-industries' ||
    settings.id === 'instagram-industries' ||
    settings.id === 'graphic-design-industries' ||
    settings.id === 'logo-design-industries' ||
    settings.id === 'branding-industries' ||
    settings.id === 'swdev-industries' ||
    settings.id === 'ui-ux-industries' ||
    settings.id === 'technology-industries' ||
    settings.id === 'backend-industries' ||
    settings.id === 'frontend-industries' ||
    settings.id === 'database-industries' ||
    settings.id === 'cloud-industries' ||
    settings.id === 'workflow-industries' ||
    settings.id === 'webapp-industries' ||
    settings.id === 'crm-industries' ||
    settings.id === 'lms-industries' ||
    settings.id === 'booking-industries' ||
    settings.id === 'inventory-industries' ||
    settings.id === 'api-industries' ||
    settings.id === 'sem-industries' ||
    settings.id === 'redesign-industries' ||
    settings.id === 'woocommerce-industries' ||
    settings.id === 'linkedin-industries' ||
    settings.id === 'pinterest-industries' ||
    settings.id === 'twitter-industries';
  const isStaticHtmlBusinessTypes =
    settings.id === 'static-html-business-types' ||
    settings.id === 'seo-industries' ||
    settings.id === 'youtube-industries' ||
    settings.id === 'business-app-industries' ||
    settings.id === 'erp-industries' ||
    settings.id === 'cbs-functions' ||
    settings.id === 'landing-industries' ||
    settings.id === 'shopify-industries' ||
    settings.id === 'bp-local-expertise';
  const isSmmIndustries = settings.id === 'smm-industries' || settings.id === 'bp-industries';
  // Utility App "Applications Across Industries": left-aligned full-width header and compact cards with the icon beside
  // the title (10 title-only cards: two columns up to 1279px so long single-word titles fit beside the icon, two rows
  // of five from xl), slightly tighter padding than the other card sets and the original navy titles.
  const isUtilityIndustries = settings.id === 'utility-app-industries';
  const isLeftAlignedHorizontalCards =
    settings.id === 'wordpress-industries' || isStaticHtmlBusinessTypes || isFacebookAdsIndustries || isSmmIndustries || isUtilityIndustries;

  if (isLeftAlignedHorizontalCards) {
    const gridClasses = isUtilityIndustries
      ? 'grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:gap-4 xl:grid-cols-5'
      : isSmmIndustries
      ? 'grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4'
      : isFacebookAdsIndustries
        ? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'
        : isStaticHtmlBusinessTypes
          ? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'
          : `grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${cols}`;
    const isCompactHeader = isStaticHtmlBusinessTypes || isFacebookAdsIndustries || isSmmIndustries || isUtilityIndustries;
    return (
      <SectionShell
        id={settings.id}
        background={dark ? 'navy' : 'white'}
        labelledBy={headingId}
        className={isCompactHeader ? '!py-10 md:!py-14' : undefined}
      >
        <header className={`${isCompactHeader ? 'mb-6 md:mb-7' : 'mb-7 md:mb-8'} w-full max-w-none text-left`}>
          <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
          {settings.heading && (
            <h2
              id={headingId}
              className={`${SECTION_H2_CLASS} w-full max-w-none${
                isCompactHeader
                  ? ' !text-[1.6rem] !leading-[1.16] sm:!text-[1.9rem] md:!text-[2.05rem] lg:!text-[2.1rem] xl:!text-[2.25rem]'
                  : ''
              }`}
            >
              <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                {settings.heading}
              </span>
            </h2>
          )}
          {settings.intro && (
            <p className={`mt-3 w-full max-w-none text-[15px] leading-[1.68] md:text-base ${dark ? 'text-white/75' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <ul className={gridClasses}>
          {items.map((item, i) => {
            const isEven = i % 2 === 1;
            const n = items.length;
            const isLast = i === n - 1;
            const fullRowSpan =
              !dark && isLast
                ? isFacebookAdsIndustries
                  ? n === 1 || n % 2 === 1
                    ? 'md:col-span-2'
                    : ''
                  : isStaticHtmlBusinessTypes
                    ? n === 1
                      ? 'md:col-span-2 lg:col-span-3'
                      : n % 2 === 1
                        ? 'md:col-span-2 lg:col-span-1'
                        : ''
                    : isSmmIndustries
                      ? n === 1
                        ? 'sm:col-span-2 lg:col-span-5'
                        : n % 2 === 1
                          ? 'sm:col-span-2 lg:col-span-1'
                          : ''
                      : n === 1
                        ? `sm:col-span-2 md:col-span-3 ${variant === '4-col' ? 'lg:col-span-4' : 'lg:col-span-5'}`
                        : n % 2 === 1
                          ? 'sm:col-span-2 md:col-span-1'
                          : ''
                : '';
            return (
              <li
                key={item.title}
                className={`h-full rounded-[18px] ${isUtilityIndustries ? 'p-4' : 'p-5'} ${
                  dark
                    ? 'bg-white/[0.05] ring-1 ring-white/10'
                    : isEven
                      ? 'border border-[#C9E8D1] bg-[#EAF8EE] shadow-[0_6px_22px_-16px_rgba(5,4,74,0.16)]'
                      : 'border border-[#C9DCFF] bg-[#EAF2FF] shadow-[0_6px_22px_-16px_rgba(5,4,74,0.16)]'
                } ${fullRowSpan}`}
              >
                <div className="flex items-center gap-3">
                  <ItemIcon name={item.icon} tone={tone} size="sm" />
                  <h3
                    className={`min-w-0 flex-1 text-base font-bold leading-snug ${
                      isUtilityIndustries ? (dark ? 'text-white' : 'text-dark') : 'text-[#1AB728]'
                    }`}
                  >
                    {item.title}
                  </h3>
                </div>
                {item.text && (
                  <p className={`mt-2.5 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                )}
              </li>
            );
          })}
        </ul>
        {(isSmmIndustries || settings.id === 'bp-local-expertise') && section.note && (
          <p className="mt-6 w-full max-w-none text-[15px] font-medium leading-relaxed text-[#05044A] md:text-base">
            {section.note}
          </p>
        )}
        {settings.cta && <div className="mt-7"><CtaLink link={settings.cta} tone={tone} /></div>}
      </SectionShell>
    );
  }

  if (variant === 'index') {
    if (settings.id === 'website-development-industries') {
      return (
        <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
          <header className="mb-8 w-full max-w-none text-left">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
            {settings.intro && (
              <p className={`mt-4 w-full max-w-none text-base leading-relaxed md:text-[17px] ${dark ? 'text-white/70' : 'text-text-gray'}`}>
                {settings.intro}
              </p>
            )}
            {settings.cta && (
              <div className="mt-6">
                <CtaLink link={settings.cta} tone={tone} />
              </div>
            )}
          </header>
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {items.map((item) => (
              <li
                key={item.title}
                className="flex h-full flex-col rounded-[18px] border border-dark/10 bg-white p-6"
              >
                <div className="flex items-start gap-3.5">
                  <ItemIcon name={item.icon} tone={tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug text-[#1AB728]">{item.title}</h3>
                    {item.text && (
                      <p className={`mt-2 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </SectionShell>
      );
    }

    if (settings.id === 'industry-website-design' || settings.id === 'ecommerce-industries') {
      const isEcommerceIndustries = settings.id === 'ecommerce-industries';
      return (
        <SectionShell id={settings.id} background={settings.background} labelledBy={headingId}>
          <header className="mb-8 w-full max-w-none text-left">
            <Eyebrow tone={tone}>{settings.eyebrow}</Eyebrow>
            {settings.heading && (
              <h2
                id={headingId}
                className={`${SECTION_H2_CLASS} w-full max-w-none`}
              >
                <span className="box-decoration-slice bg-clip-text text-transparent" style={LOGO_GRADIENT_TEXT}>
                  {settings.heading}
                </span>
              </h2>
            )}
            {settings.intro && (
              <p className={`mt-4 w-full max-w-none text-base leading-relaxed md:text-[17px] ${dark ? 'text-white/70' : 'text-text-gray'}`}>
                {settings.intro}
              </p>
            )}
            {settings.cta && (
              <div className="mt-6">
                <CtaLink link={settings.cta} tone={tone} />
              </div>
            )}
          </header>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
            {items.map((item, i) => {
              const spanOddLast = isEcommerceIndustries && items.length % 2 === 1 && i === items.length - 1 ? 'md:col-span-2' : '';
              return (
                <li
                  key={item.title}
                  className={`flex h-full items-start gap-4 rounded-[18px] border border-dark/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(5,4,74,0.22)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_14px_28px_-20px_rgba(5,4,74,0.28)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${spanOddLast}`}
                >
                  <ItemIcon name={item.icon} tone={tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug text-[#1AB728]">{item.title}</h3>
                    <p className={`mt-1.5 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionShell>
      );
    }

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

  // Branding and Graphic Design deliverables: centred heading without the 768px header cap (one line on desktop when it
  // fits), tighter section/header spacing, and compact tiles with the icon and title side by side.
  // Columns: 1 / 2 (sm) / 3 (md) / 5 (lg), except 1024-1090px (max-[1091px] means width < 1091px): five tiles leave
  // titles ~100px wide there (3-line wraps, overflow at 1024), so it is 3 columns on a 6-track grid (each tile spans
  // 2 tracks) and a short last row is centred.
  if (settings.id === 'branding-deliverables') {
    const n = items.length;
    const lastRowStart = n % 3 === 0 ? -1 : n - (n % 3);
    const narrowLgCentre = (i: number) =>
      i === lastRowStart ? (n % 3 === 2 ? 'lg:max-[1091px]:col-start-2' : 'lg:max-[1091px]:col-start-3') : '';
    return (
      <SectionShell id={settings.id} background={dark ? 'navy' : 'white'} labelledBy={headingId} className="!py-10 md:!py-14">
        <header className="mb-6 text-center md:mb-8">
          <Eyebrow tone={tone} className="justify-center">{settings.eyebrow}</Eyebrow>
          <SectionHeading id={headingId} tone={tone} className="mx-auto w-full max-w-none text-center">
            {settings.heading}
          </SectionHeading>
          {settings.intro && (
            <p className={`mx-auto mt-3 max-w-3xl text-base leading-relaxed md:text-lg ${dark ? 'text-white/70' : 'text-text-gray'}`}>
              {settings.intro}
            </p>
          )}
        </header>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-4 lg:max-[1091px]:grid-cols-6">
          {items.map((item, i) => (
            <li
              key={item.title}
              className={`flex items-center gap-3 rounded-[18px] p-4 lg:max-[1091px]:col-span-2 ${narrowLgCentre(i)} ${
                dark ? 'bg-white/[0.05] ring-1 ring-white/10' : 'border border-[#C9DCFF] bg-[#EAF2FF]'
              }`}
            >
              <ItemIcon name={item.icon} tone={tone} size="sm" />
              <h3 className={`min-w-0 flex-1 text-base font-bold leading-snug ${dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
            </li>
          ))}
        </ul>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={settings.id} background={dark ? 'navy' : 'white'} labelledBy={headingId}>
      <SectionHeader id={headingId} eyebrow={settings.eyebrow} heading={settings.heading} intro={settings.intro} tone={tone} align="center" className="mb-8" />
      <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${cols}`}>
        {items.map((item, i) => {
          const isEven = i % 2 === 1;
          const n = items.length;
          const isLast = i === n - 1;
          const fullRowSpan =
            !dark && isLast
              ? n === 1
                ? `sm:col-span-2 md:col-span-3 ${variant === '4-col' ? 'lg:col-span-4' : 'lg:col-span-5'}`
                : n % 2 === 1
                  ? 'sm:col-span-2 md:col-span-1'
                  : ''
              : '';
          return (
            <li
              key={item.title}
              className={`rounded-[18px] p-5 ${
                dark
                  ? 'bg-white/[0.05] ring-1 ring-white/10'
                  : isEven
                    ? 'border border-[#C9E8D1] bg-[#EAF8EE]'
                    : 'border border-[#C9DCFF] bg-[#EAF2FF]'
              } ${fullRowSpan}`}
            >
              <ItemIcon name={item.icon} tone={tone} size="sm" />
              <h3 className={`mt-4 text-base font-bold leading-snug ${dark ? 'text-white' : 'text-dark'}`}>{item.title}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${dark ? 'text-white/65' : 'text-text-gray'}`}>{item.text}</p>
            </li>
          );
        })}
      </ul>
    </SectionShell>
  );
}
