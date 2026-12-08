import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { adaptSections } from '../lib/service-sections/adapters';
import { ICONS } from '../components/service-sections/parts';
import CardGrid from '../components/service-sections/sections/CardGrid';
import IconGrid from '../components/service-sections/sections/IconGrid';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import Proof from '../components/service-sections/sections/Proof';
import ServiceHero from '../components/service-sections/sections/ServiceHero';
import Faq from '../components/service-sections/sections/Faq';
import { faqItemsFromSections, faqPageJsonLd, servicePageJsonLd, withServiceBreadcrumb } from '../lib/schema';
import type {
  CardGridSection,
  FaqSection,
  FinalCtaSection,
  IconGridSection,
  IntroSplitSection,
  ProcessStepsSection,
  ProofSection,
  SectionSettings,
  ServiceHeroSection,
} from '../lib/service-sections/types';

const IMPORT_PATH = path.join(
  process.cwd(),
  'wordpress',
  'content',
  'branding-packages-service-sections-import.json',
);
const PREVIEW_ROUTE_PATH = path.join(process.cwd(), 'app', 'branding-packages-new', 'page.tsx');

const rawRows = JSON.parse(fs.readFileSync(IMPORT_PATH, 'utf8'));
const { sections, issues } = adaptSections(rawRows);

const EXPECTED_SECTION_IDS = [
  'bp-hero',
  'bp-intro',
  'bp-process-difference',
  'bp-brand-ecosystems',
  'bp-global-experience',
  'bp-packages',
  'bp-why-branding',
  'bp-local-expertise',
  'bp-conversion-strategy',
  'bp-process',
  'bp-industries',
  'bp-collaboration',
  'bp-faq',
  'bp-final-cta',
];

const EXPECTED_PACKAGE_ICONS = [
  'Rocket',
  'Palette',
  'BriefcaseBusiness',
  'Monitor',
  'Package',
  'FileText',
  'RefreshCw',
  'Layers3',
];

const EXPECTED_WHY_ICONS = ['Sparkles', 'Shield', 'Layers', 'TrendingUp', 'Users', 'BadgeHelp'];

const EXPECTED_PROCESS_ICONS = [
  'Eye',
  'TrendingUp',
  'Palette',
  'SlidersHorizontal',
  'SlidersHorizontal',
  'ShieldCheck',
  'Download',
];

const EXPECTED_INDUSTRY_ICONS = [
  'Cpu',
  'Heart',
  'GraduationCap',
  'UtensilsCrossed',
  'Building2',
  'Shirt',
  'ShoppingBag',
  'Compass',
  'Rocket',
  'Shield',
];

describe('Branding Packages flexible template migration (Post 5224)', () => {
  it('adapts all 14 sections in exact approved order with zero adapter issues', () => {
    assert.deepEqual(issues, []);
    assert.equal(sections.length, 14);
    assert.deepEqual(
      sections.map((s) => s.settings.id),
      EXPECTED_SECTION_IDS,
    );
  });

  it('preserves hero H1, subtitle, breadcrumb, and no visual', () => {
    const hero = sections[0] as ServiceHeroSection;
    assert.equal(hero.layout, 'service_hero');
    assert.equal(hero.h1, 'One of the Best Branding Packages Companies in Kochi, Kerala');
    assert.match(hero.subtitle ?? '', /Grehasoft's Best Branding Packages in Kochi, Kerala/);
    assert.equal(hero.visual, undefined);
    assert.deepEqual(hero.breadcrumb, [
      { label: 'Home', href: '/' },
      { label: 'Branding Packages', href: '/branding-packages' },
    ]);
  });

  it('preserves all 4 intro paragraphs, stats, floating badge, and Featured Image 5778 fallback', () => {
    const intro = sections[1] as IntroSplitSection;
    assert.equal(intro.layout, 'intro_split');
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.settings.eyebrow, 'COMPLETE BRAND IDENTITY SOLUTIONS');
    assert.equal(intro.settings.heading, 'Complete Brand Identity & Business Branding Solutions');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 4);
      assert.match(intro.body.paragraphs[0], /^Your brand is much more than a logo/);
      assert.match(intro.body.paragraphs[1], /^At Grehasoft, we provide Professional Branding Packages in Kochi/);
      assert.match(intro.body.paragraphs[2], /^Our branding packages are carefully tailored for startups/);
      assert.match(intro.body.paragraphs[3], /^Whether you're launching a new business/);
    }
    assert.deepEqual(intro.stats, [
      { value: '10+ Years', label: 'Industry Mastery' },
      { value: 'Global Reach', label: 'Middle East, US, EU' },
      { value: 'Brand Guidelines', label: 'Robust manual included' },
    ]);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/branding-packages.webp',
      );
      assert.equal(
        intro.visual.alt,
        'Complete brand identity and branding packages design showcase by Grehasoft',
      );
    }
  });

  it('splits standout section cleanly and applies only the 2 approved copy fixes', () => {
    const diff = sections[2] as CardGridSection;
    assert.equal(diff.layout, 'card_grid');
    assert.equal(diff.settings.heading, 'What Makes Our Branding Process Different');
    assert.ok(diff.settings.intro?.includes('As a trusted Branding Agency Kerala businesses choose'));
    assert.ok(diff.settings.intro?.includes('across multiple channels. We handle every detail'));
    assert.ok(!diff.settings.intro?.includes('**'));
    assert.ok(!diff.settings.intro?.includes('channels.We'));
    assert.deepEqual(
      diff.items.map((it) => it.title),
      ['Brand Developer Support', 'Conversion Patterns', 'High Visual Retention', 'Scalable Design Systems'],
    );
    // No invented descriptions on the 4 feature tags
    assert.ok(diff.items.every((it) => it.text === ''));

    const eco = sections[3] as CardGridSection;
    assert.equal(eco.layout, 'card_grid');
    assert.equal(eco.settings.eyebrow, 'COMPLETE BRAND ECOSYSTEMS');
    assert.equal(eco.settings.heading, 'Branding Solutions That Build Strong, Recognizable Businesses');
    assert.equal(eco.items.length, 8);
    assert.equal(eco.items[0].title, 'Logo Design');
    assert.equal(eco.items[7].title, 'Long-term brand recognition');
  });

  it('preserves global experience paragraphs, quote, subheading, and all 5 points', () => {
    const global = sections[4] as ProofSection;
    assert.equal(global.layout, 'proof');
    assert.equal(global.settings.eyebrow, 'Global Reaching Scope');
    assert.equal(global.settings.heading, 'Global Branding Experience with Local Market Expertise');
    assert.equal(global.settings.intro, 'What This Global Exposure Allows Us To Understand:');
    assert.equal(global.body.kind, 'paragraphs');
    if (global.body.kind === 'paragraphs') {
      assert.equal(global.body.paragraphs.length, 3);
      assert.match(global.body.paragraphs[2], /^Our master designers marry refined global visual structures/);
    }
    assert.equal(global.points.length, 5);
  });

  it('preserves all 8 branding packages, 6 why-branding benefits, 6 local features, and 6 strategy points', () => {
    const packages = sections[5] as CardGridSection;
    assert.equal(packages.items.length, 8);
    assert.deepEqual(
      packages.items.map((it) => it.icon),
      EXPECTED_PACKAGE_ICONS,
    );

    const why = sections[6] as CardGridSection;
    assert.equal(why.items.length, 6);
    assert.deepEqual(
      why.items.map((it) => it.icon),
      EXPECTED_WHY_ICONS,
    );
    assert.match(why.note ?? '', /A powerful brand isn't built overnight/);
    assert.ok(why.items.every((it) => it.title.length > 80 && it.text === ''));

    const local = sections[7] as IconGridSection;
    assert.equal(local.items.length, 6);
    assert.match(local.note ?? '', /^By combining local market knowledge with global branding expertise/);

    const strategy = sections[8] as CardGridSection;
    assert.equal(strategy.variant, 'checklist');
    assert.equal(strategy.items.length, 6);
    assert.equal(
      strategy.note,
      'This structured branding process helps businesses create stronger market presence and customer trust.',
    );
  });

  it('preserves all 7 process steps, 10 industries, collaboration proof + CTA, 10 FAQs, and final CTA', () => {
    const processSec = sections[9] as ProcessStepsSection;
    assert.equal(processSec.steps.length, 7);
    assert.deepEqual(
      processSec.steps.map((s) => s.icon),
      EXPECTED_PROCESS_ICONS,
    );
    // Titles must not duplicate step numbers like "Step 01"
    assert.ok(processSec.steps.every((s) => !/^Step\s*\d+/i.test(s.title)));

    const industries = sections[10] as IconGridSection;
    assert.equal(industries.items.length, 10);
    assert.deepEqual(
      industries.items.map((it) => it.icon),
      EXPECTED_INDUSTRY_ICONS,
    );
    assert.match(industries.note ?? '', /^From fast startups to healthcare facilities/);

    const collab = sections[11] as ProofSection;
    assert.equal(collab.statValue, '10+');
    assert.equal(collab.statLabel, 'Years Client Experience');
    assert.deepEqual(collab.settings.cta, { label: 'INQUIRE NOW', href: '/contact-us' });
    assert.equal(collab.points.length, 3);

    const faq = sections[12] as FaqSection;
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.match(faq.note ?? '', /^Expert Perspective\nConsistency is the secret key/);
    assert.ok(faq.items.every((q) => q.question === q.question.trim() && q.answer === q.answer.trim()));

    const finalCta = sections[13] as FinalCtaSection;
    assert.equal(finalCta.layout, 'final_cta');
    assert.equal(finalCta.settings.background, 'navy');
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started Now', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'View Our Work', href: '/portfolio' });
  });

  it('resolves every icon name used across all 14 sections in ICONS', () => {
    const usedIcons = new Set<string>();
    for (const section of sections) {
      if ('items' in section && Array.isArray(section.items)) {
        for (const item of section.items) {
          if ('icon' in item && item.icon) usedIcons.add(item.icon);
        }
      }
      if ('steps' in section && Array.isArray(section.steps)) {
        for (const step of section.steps) {
          if (step.icon) usedIcons.add(step.icon);
        }
      }
      if ('points' in section && Array.isArray(section.points)) {
        for (const point of section.points) {
          if (point.icon) usedIcons.add(point.icon);
        }
      }
    }
    for (const iconName of usedIcons) {
      assert.ok(ICONS[iconName], `Missing Lucide icon in parts.tsx ICONS map: "${iconName}"`);
    }
  });

  it('renders complete SSR HTML without raw Markdown artifacts or missing copy', () => {
    const stripNodeUnsupported = <T extends { settings: SectionSettings }>(s: T): T => ({
      ...s,
      settings: { ...s.settings, eyebrow: undefined, cta: undefined, ctaSecondary: undefined },
    });
    const heroNoLink: ServiceHeroSection = {
      ...stripNodeUnsupported(sections[0] as ServiceHeroSection),
      breadcrumb: [],
    };
    const renders: Array<[string, React.ReactElement]> = [
      ['bp-hero', React.createElement(ServiceHero, { section: heroNoLink })],
      ['bp-process-difference', React.createElement(CardGrid, { section: stripNodeUnsupported(sections[2] as CardGridSection), headingId: 'bp-process-difference-h' })],
      ['bp-brand-ecosystems', React.createElement(CardGrid, { section: stripNodeUnsupported(sections[3] as CardGridSection), headingId: 'bp-brand-ecosystems-h' })],
      ['bp-global-experience', React.createElement(Proof, { section: stripNodeUnsupported(sections[4] as ProofSection), headingId: 'bp-global-experience-h' })],
      ['bp-packages', React.createElement(CardGrid, { section: stripNodeUnsupported(sections[5] as CardGridSection), headingId: 'bp-packages-h' })],
      ['bp-why-branding', React.createElement(CardGrid, { section: stripNodeUnsupported(sections[6] as CardGridSection), headingId: 'bp-why-branding-h' })],
      ['bp-local-expertise', React.createElement(IconGrid, { section: stripNodeUnsupported(sections[7] as IconGridSection), headingId: 'bp-local-expertise-h' })],
      ['bp-conversion-strategy', React.createElement(CardGrid, { section: stripNodeUnsupported(sections[8] as CardGridSection), headingId: 'bp-conversion-strategy-h' })],
      ['bp-process', React.createElement(ProcessSteps, { section: stripNodeUnsupported(sections[9] as ProcessStepsSection), headingId: 'bp-process-h' })],
      ['bp-industries', React.createElement(IconGrid, { section: stripNodeUnsupported(sections[10] as IconGridSection), headingId: 'bp-industries-h' })],
      ['bp-collaboration', React.createElement(Proof, { section: stripNodeUnsupported(sections[11] as ProofSection), headingId: 'bp-collaboration-h' })],
      ['bp-faq', React.createElement(Faq, { section: stripNodeUnsupported(sections[12] as FaqSection), headingId: 'bp-faq-h' })],
    ];
    const html = renders
      .map(([name, el]) => {
        try {
          return renderToStaticMarkup(el);
        } catch (err) {
          throw new Error(`Failed rendering ${name}: ${err instanceof Error ? err.message : String(err)}`);
        }
      })
      .join('\n');
    assert.ok(!html.includes('**Branding Agency Kerala**'));
    assert.ok(!html.includes('channels.We'));
    assert.ok(html.includes('One of the Best Branding Packages Companies in Kochi, Kerala'));
    assert.ok(html.includes('What Makes Our Branding Process Different'));
    assert.ok(html.includes('Branding Solutions That Build Strong, Recognizable Businesses'));
    assert.ok(html.includes('What This Global Exposure Allows Us To Understand:'));
    assert.ok(html.includes('Startup Branding Packages'));
    assert.ok(html.includes('Complete Branding Solutions'));
    assert.ok(html.includes('Expert Perspective'));
    assert.ok(html.includes('Scalable Geographic Integration:'));
    assert.ok(html.includes('Kakkanad'));
    assert.ok(html.includes('Complete Strategic Solutions'));
    assert.ok(html.includes('Years Client Experience'));
  });

  it('configures preview route metadata, canonical, noindex, and valid schema graph', () => {
    const routeSource = fs.readFileSync(PREVIEW_ROUTE_PATH, 'utf8');
    assert.ok(routeSource.includes('robots: { index: false, follow: false }'));
    assert.ok(routeSource.includes("const BRANDING_PACKAGES_SLUG = 'branding-packages'"));
    assert.ok(routeSource.includes('const BRANDING_PACKAGES_SERVICE_ID = 5224'));
    assert.ok(routeSource.includes('alternates: { canonical: CANONICAL_URL }'));

    const canonical = 'https://grehasoft.com/branding-packages';
    const graph = servicePageJsonLd({
      url: canonical,
      name: 'Branding Packages',
      serviceType: 'Branding Packages',
      description:
        'Grehasoft offers logo design, brand identity, corporate branding, visual identity, brand guidelines, stationery, and complete branding solutions across Kerala.',
      webPageName: 'Branding Packages in Kochi, Kerala | Grehasoft',
    });
    const docs = withServiceBreadcrumb([graph], sections, canonical);
    const faqSchema = faqPageJsonLd(faqItemsFromSections(sections), canonical);

    assert.equal(docs.length, 2);
    assert.equal((docs[1] as Record<string, unknown>)['@type'], 'BreadcrumbList');
    assert.ok(faqSchema && faqSchema['@type'] === 'FAQPage');
    assert.equal((faqSchema.mainEntity as unknown[]).length, 10);
  });
});
