'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import {
  Building2,
  ChevronRight,
  Code,
  Cpu,
  DollarSign,
  Globe,
  Layers,
  Map as MapIcon,
  Megaphone,
  Palette,
  Shield,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import type { SitemapIcon, SitemapSection } from '@/lib/sitemap-directory';

const sectionIcons: Record<SitemapIcon, LucideIcon> = {
  building: Building2,
  globe: Globe,
  dollar: DollarSign,
  palette: Palette,
  code: Code,
  smartphone: Smartphone,
  megaphone: Megaphone,
  cpu: Cpu,
  shield: Shield,
  map: MapIcon,
  layers: Layers,
};

export default function SitemapSectionCard({
  section,
  index,
}: {
  section: SitemapSection;
  index: number;
}) {
  const Icon = sectionIcons[section.icon];
  const linkColumns = section.fullWidth
    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
    : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05, duration: 0.5 }}
      className={`bg-white rounded-box-lg p-4 md:p-5 border border-gray-100 shadow-sm hover:shadow-lg transition-all ${
        section.fullWidth ? 'md:col-span-2 lg:col-span-2' : ''
      }`}
    >
      <div className="flex items-start gap-3 border-b border-gray-100 pb-3">
        <div className="w-9 h-9 rounded-box-sm bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
          <Icon className={section.iconClassName} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="font-extrabold text-[#1ab728] text-base leading-snug">{section.title}</h3>
            <span className="text-[11px] text-gray-400 font-bold uppercase tracking-wider font-mono whitespace-nowrap">
              {section.links.length} Links
            </span>
          </div>
          <p className="mt-1 text-gray-400 text-xs leading-snug line-clamp-2">
            {section.description}
          </p>
        </div>
      </div>

      <div className="pt-3">
        {section.errorMessage ? (
          <p role="alert" className="text-sm text-gray-500 leading-relaxed">
            {section.errorMessage}
          </p>
        ) : section.links.length > 0 ? (
          <ul className={`grid ${linkColumns} gap-x-3 gap-y-1.5`}>
            {section.links.map((link) => (
              <li key={link.href} className="min-w-0">
                <Link
                  href={link.href}
                  className="group flex min-w-0 items-start gap-2 rounded-sm py-1 text-sm leading-snug text-gray-600 transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ChevronRight
                    aria-hidden="true"
                    className="mt-[3px] h-3.5 w-3.5 flex-shrink-0 text-primary opacity-60"
                  />
                  <span className="min-w-0 break-words group-hover:underline group-hover:underline-offset-2">
                    {link.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : section.emptyMessage ? (
          <p role="status" className="text-sm text-gray-500 leading-relaxed">
            {section.emptyMessage}
          </p>
        ) : null}
      </div>
    </motion.div>
  );
}
