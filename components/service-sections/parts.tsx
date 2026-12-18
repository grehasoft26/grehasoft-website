/** Small shared pieces for the section components: rich text, item icons and visuals. */
import Image from 'next/image';
import {
  Accessibility, ArrowRightLeft, BadgeCheck, Banknote, Briefcase, Building, Building2, Check, CheckSquare,
  ClipboardList, Clock, Code2, Factory, FolderTree, Gauge, Globe, GraduationCap, Handshake, Heading, Headset,
  Home, IdCard, Landmark, Layers, LayoutDashboard, LayoutGrid, LayoutTemplate, Link2, ListTree, MapPin, Menu, Monitor,
  MonitorSmartphone, MousePointerClick, Network, Palette, PenTool, Plane, RefreshCw, Rocket, Route, Search,
  SearchCheck, ShieldCheck, ShoppingCart, Smartphone, Sprout, Stethoscope, Tag, Target, TrendingUp,
  Type, Users, Wallet, Wrench, Zap,
  // Branding and Graphic Design page icons (names as stored in its WordPress data).
  Badge, BookOpenCheck, BriefcaseBusiness, ChartColumnIncreasing, ChartLine, CreditCard, FileText, Fingerprint,
  HeartPulse, Hotel, Lightbulb, Package, ShoppingBag,
  // Branding Packages page icons (names as stored in WordPress post 5224).
  BadgeHelp, Compass, Cpu, Download, Eye, Heart, Layers3, Shield, Shirt, SlidersHorizontal, UtensilsCrossed,
  // Additional WordPress dark-card & capability icons.
  Award, BarChart3, CheckCircle2, Clapperboard, Cloud, Database, Film, GitBranch, LineChart, ListChecks, Megaphone,
  Plug, Puzzle, ScrollText, UserCheck, UserPlus, Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { RichText, SectionVisual } from '@/lib/service-sections/types';
import { sanitizeRichTextHtml } from '@/lib/service-sections/sanitize';
import { ILLUSTRATIONS } from './illustrations';

/** Lucide icons available to section items by name; unknown names fall back to a check mark (or caller fallback). */
export const ICONS: Record<string, LucideIcon> = {
  Accessibility, ArrowRightLeft, BadgeCheck, Banknote, Briefcase, Building, Building2, Check, CheckSquare,
  ClipboardList, Clock, Code2, Factory, FolderTree, Gauge, Globe, GraduationCap, Handshake, Heading, Headset,
  Home, IdCard, Landmark, Layers, LayoutDashboard, LayoutGrid, LayoutTemplate, Link2, ListTree, MapPin, Menu, Monitor,
  MonitorSmartphone, MousePointerClick, Network, Palette, PenTool, Plane, RefreshCw, Rocket, Route, Search,
  SearchCheck, ShieldCheck, ShoppingCart, Smartphone, Sprout, Stethoscope, Tag, Target, TrendingUp,
  Type, Users, Wallet, Wrench, Zap,
  Badge, BookOpenCheck, BriefcaseBusiness, ChartColumnIncreasing, ChartLine, CreditCard, FileText, Fingerprint,
  HeartPulse, Hotel, Lightbulb, Package, ShoppingBag,
  BadgeHelp, Compass, Cpu, Download, Eye, Heart, Layers3, Shield, Shirt, SlidersHorizontal, UtensilsCrossed,
  Award, BarChart3, CheckCircle2, Clapperboard, Cloud, Database, Film, GitBranch, LineChart, ListChecks, Megaphone,
  Plug, Puzzle, ScrollText, UserCheck, UserPlus, Workflow,
};

/** Resolve an ACF icon name to a Lucide component with a safe fallback when missing or unknown. */
export function getIcon(name?: string, fallback: LucideIcon = Check): LucideIcon {
  return (name && ICONS[name]) || fallback;
}

/** Icon tile. `plain` drops the tile and renders only the stroked glyph. */
export function ItemIcon({ name, tone = 'light', size = 'md', plain = false }: { name?: string; tone?: 'light' | 'dark'; size?: 'sm' | 'md'; plain?: boolean }) {
  const Icon = getIcon(name, Check);
  const glyph = size === 'sm' ? 'h-[18px] w-[18px]' : 'h-5 w-5';
  if (plain) return <Icon aria-hidden="true" strokeWidth={1.75} className={`${glyph} shrink-0 ${tone === 'dark' ? 'text-accent' : 'text-primary'}`} />;
  const box = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  return (
    <span
      aria-hidden="true"
      className={`flex ${box} shrink-0 items-center justify-center rounded-box-sm ${tone === 'dark' ? 'bg-white/[0.07] text-accent ring-1 ring-white/15' : 'bg-white text-primary ring-1 ring-dark/10'}`}
    >
      <Icon strokeWidth={1.75} className={glyph} />
    </span>
  );
}

/** Paragraph list or sanitized CMS HTML, with consistent body typography. */
export function RichTextBlock({ text, tone = 'light', className = '' }: { text?: RichText; tone?: 'light' | 'dark'; className?: string }) {
  if (!text) return null;
  const color = tone === 'dark' ? 'text-white/75' : 'text-text-gray';
  const cls = `space-y-4 text-[15px] md:text-base leading-relaxed ${color} ${className}`;
  if (text.kind === 'html') {
    const clean = sanitizeRichTextHtml(text.html);
    if (!clean) return null;
    return <div className={cls} dangerouslySetInnerHTML={{ __html: clean }} />;
  }
  if (!text.paragraphs.length) return null;
  return (
    <div className={cls}>
      {text.paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** A section visual: built-in SVG illustration (role="img" + label) or an uploaded image with its alt text. */
export function Visual({ visual, className = '', sizes = '(max-width: 1023px) 90vw, 560px' }: { visual?: SectionVisual; className?: string; sizes?: string }) {
  if (!visual) return null;
  if (visual.kind === 'illustration') {
    const Illustration = ILLUSTRATIONS[visual.name];
    return <Illustration label={visual.label} className={`block h-auto w-full ${className}`} />;
  }
  return (
    <Image
      src={visual.url}
      alt={visual.alt}
      width={visual.width || 1200}
      height={visual.height || 900}
      sizes={sizes}
      className={`h-auto w-full rounded-box-lg object-cover ${className}`}
    />
  );
}
