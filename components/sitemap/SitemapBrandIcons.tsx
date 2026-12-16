import type { SitemapIcon } from '@/lib/sitemap-directory';

const BLUE = '#0753f6';
const GREEN = '#1ab728';
const NAVY = '#05044a';

interface IconProps {
  className?: string;
}

function SvgBase({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

/** Core Corporate Pages: blue corporate tower with green window accents and navy base/entrance. */
function CorporateBuildingIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path d="M6.5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 17.5 5v15.5" stroke={BLUE} />
      <path d="M6.5 11.5H4.2a1 1 0 0 0-1 1v8" stroke={BLUE} />
      <path d="M17.5 9.5h2.3a1 1 0 0 1 1 1v10" stroke={BLUE} />
      <path d="M10 7.25h1m2 0h1M10 10.75h1m2 0h1M10 14.25h1m2 0h1" stroke={GREEN} />
      <path d="M10.25 20.5v-2.75a1.75 1.75 0 0 1 3.5 0v2.75" stroke={NAVY} />
      <path d="M2.5 20.5h19" stroke={NAVY} />
    </SvgBase>
  );
}

/** Web Design & Creative Media: blue browser window, green & navy top controls, green hero layout card. */
function BrowserWindowIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2.2" stroke={BLUE} />
      <path d="M3 8.5h18" stroke={BLUE} />
      <circle cx="6.2" cy="6.25" r="0.85" fill={GREEN} stroke="none" />
      <circle cx="8.9" cy="6.25" r="0.85" fill={NAVY} stroke="none" />
      <rect x="6" y="11.2" width="5.5" height="5.8" rx="1" stroke={GREEN} />
      <path d="M14 12h4M14 15.2h3" stroke={NAVY} />
    </SvgBase>
  );
}

/** eCommerce Solution Engines: blue shopping bag, green handle & check accent, warm tag dot. */
function ShoppingBagIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path d="M5 8.5h14l-1.1 10.3a2 2 0 0 1-2 1.7H8.1a2 2 0 0 1-2-1.7L5 8.5z" stroke={BLUE} />
      <path d="M8.5 8.5V6.3a3.5 3.5 0 0 1 7 0v2.2" stroke={GREEN} />
      <path d="M9.3 14.6l1.7 1.7 3.4-3.4" stroke={GREEN} />
      <circle cx="15.7" cy="11.3" r="1.05" fill="#f59e0b" stroke="none" />
    </SvgBase>
  );
}

/** Branding & Visual Artistry: navy/blue artist palette with individually colored paint dots. */
function ColorPaletteIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path
        d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A3.7 3.7 0 0 0 21 10.7C21 6.5 17 3 12 3z"
        stroke={NAVY}
      />
      <circle cx="7.1" cy="10.4" r="1.35" fill="#ef4444" stroke="none" />
      <circle cx="9.4" cy="7.2" r="1.35" fill="#f97316" stroke="none" />
      <circle cx="13.4" cy="6.8" r="1.35" fill={GREEN} stroke="none" />
      <circle cx="16.7" cy="9.1" r="1.35" fill="#8b5cf6" stroke="none" />
      <circle cx="16.8" cy="12.2" r="1.25" fill={BLUE} stroke="none" />
      <circle cx="9.1" cy="15.2" r="1.35" stroke={BLUE} />
    </SvgBase>
  );
}

/** Enterprise Software Solutions: blue/green angle brackets with navy slash and terminal accent dot. */
function CodeBracketsIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path d="M8.5 7.5L4 12l4.5 4.5" stroke={BLUE} />
      <path d="M15.5 7.5L20 12l-4.5 4.5" stroke={GREEN} />
      <path d="M13.6 5.5l-3.2 13" stroke={NAVY} />
      <circle cx="19" cy="6" r="1" fill={BLUE} stroke="none" />
    </SvgBase>
  );
}

/** Mobile App Development: blue smartphone chassis, navy speaker/home bar, green UI components. */
function SmartphoneUiIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <rect x="6" y="2.75" width="12" height="18.5" rx="2.4" stroke={BLUE} />
      <path d="M10.5 5.6h3" stroke={NAVY} />
      <rect x="8.7" y="8.4" width="6.6" height="3.8" rx="0.9" stroke={GREEN} />
      <path d="M9 14.8h6" stroke={GREEN} />
      <path d="M10.8 18.4h2.4" stroke={NAVY} />
    </SvgBase>
  );
}

/** Search Ranking & Marketing: blue axis & bars with accent green upward growth trendline. */
function GrowthChartIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path d="M3.5 4.5v15h17" stroke={NAVY} />
      <path d="M7.5 16.5v-2.2M12 16.5v-4.2M16.5 16.5v-3" stroke={BLUE} />
      <path d="M6.2 13l3.9-3.8 3.2 2.7L19.5 6" stroke={GREEN} />
      <path d="M15.8 6h3.7v3.7" stroke={GREEN} />
    </SvgBase>
  );
}

/** Technology & Cloud Staging: blue dual-tier server rack, green active LEDs, navy bay slots. */
function ServerRackIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <rect x="3" y="4" width="18" height="6.5" rx="1.7" stroke={BLUE} />
      <rect x="3" y="13.5" width="18" height="6.5" rx="1.7" stroke={BLUE} />
      <circle cx="6.8" cy="7.25" r="1.05" fill={GREEN} stroke="none" />
      <circle cx="6.8" cy="16.75" r="1.05" fill={GREEN} stroke="none" />
      <path d="M10.5 7.25h6.8M10.5 16.75h5" stroke={NAVY} />
      <circle cx="17.8" cy="16.75" r="0.85" fill={BLUE} stroke="none" />
    </SvgBase>
  );
}

/** Operational Support & Legal: blue security shield with crisp green verification checkmark. */
function ShieldVerifyIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path
        d="M12 3l7.3 3.1v5.2c0 4.8-3.1 8.6-7.3 10-4.2-1.4-7.3-5.2-7.3-10V6.1L12 3z"
        stroke={BLUE}
      />
      <path d="M9.1 12.1l2.1 2.1 4-4.2" stroke={GREEN} />
    </SvgBase>
  );
}

/** Additional Services: stacked blue, green, and navy planes with clear tier separation. */
function StackedLayersIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path d="M12 3.5l8.5 4.4L12 12.3 3.5 7.9 12 3.5z" stroke={BLUE} />
      <path d="M3.5 12.2L12 16.6l8.5-4.4" stroke={GREEN} />
      <path d="M3.5 16.4L12 20.8l8.5-4.4" stroke={NAVY} />
    </SvgBase>
  );
}

/** Blog Posts: blue page outline, navy folded corner, green editorial content lines. */
function DocumentArticleIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <path
        d="M6.5 3.5h7.3l4.2 4.2v12.8a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20.5V5a1.5 1.5 0 0 1 1.5-1.5z"
        stroke={BLUE}
      />
      <path d="M13.8 3.5v4.2H18" stroke={NAVY} />
      <path d="M8.5 11.4h7M8.5 14.8h7" stroke={GREEN} />
      <path d="M8.5 18h3.8" stroke={NAVY} />
    </SvgBase>
  );
}

/** Portfolio Projects: blue briefcase shell, green handle & clasp, navy horizontal flap seam. */
function ExecutiveBriefcaseIcon({ className }: IconProps) {
  return (
    <SvgBase className={className}>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2" stroke={BLUE} />
      <path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" stroke={GREEN} />
      <path d="M3.5 12.2h17" stroke={NAVY} />
      <rect x="10.4" y="10.9" width="3.2" height="2.6" rx="0.6" fill="#ffffff" stroke={GREEN} />
    </SvgBase>
  );
}

export const SITEMAP_ICON_COMPONENTS: Record<
  SitemapIcon,
  (props: IconProps) => React.ReactElement
> = {
  building: CorporateBuildingIcon,
  browser: BrowserWindowIcon,
  globe: BrowserWindowIcon,
  shopping: ShoppingBagIcon,
  dollar: ShoppingBagIcon,
  palette: ColorPaletteIcon,
  code: CodeBracketsIcon,
  smartphone: SmartphoneUiIcon,
  growth: GrowthChartIcon,
  megaphone: GrowthChartIcon,
  cloud: ServerRackIcon,
  cpu: ServerRackIcon,
  shield: ShieldVerifyIcon,
  articles: DocumentArticleIcon,
  map: DocumentArticleIcon,
  portfolio: ExecutiveBriefcaseIcon,
  layers: StackedLayersIcon,
};
