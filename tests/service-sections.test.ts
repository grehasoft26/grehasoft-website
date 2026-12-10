// Flexible service-section adapter, sanitizer & ACF-readiness component tests.
// Run: npx tsx --test tests/service-sections.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { Check, Layers, Rocket, ShieldCheck } from 'lucide-react';
import { adaptSection, adaptSections, parseServiceSectionsJson, toLink, toRichText, toVisual } from '../lib/service-sections/adapters';
import {
  fetchWordPressServiceSectionsById,
  resolveFlexibleLayoutForService,
  resolveServiceSectionsFromRecord,
} from '../lib/service-sections/wordpress';
import { sanitizeRichTextHtml } from '../lib/service-sections/sanitize';
import { websiteDesignSections } from '../lib/service-sections/data/website-design';
import { getIcon, RichTextBlock, Visual } from '../components/service-sections/parts';
import ServiceHero from '../components/service-sections/sections/ServiceHero';
import IntroSplit from '../components/service-sections/sections/IntroSplit';
import CardGrid from '../components/service-sections/sections/CardGrid';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import TextBand from '../components/service-sections/sections/TextBand';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import TechGroups from '../components/service-sections/sections/TechGroups';
import Proof from '../components/service-sections/sections/Proof';
import LocationBand from '../components/service-sections/sections/LocationBand';
import Faq from '../components/service-sections/sections/Faq';
import FinalCta from '../components/service-sections/sections/FinalCta';
import ServiceSections, { formatLogoProjectAlt } from '../components/service-sections/ServiceSections';
import IconGrid from '../components/service-sections/sections/IconGrid';
import CtaLink from '../components/service-sections/CtaLink';

const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

function findElementsByType(node: React.ReactNode, targetType: unknown, out: React.ReactElement[] = []): React.ReactElement[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const child of node) findElementsByType(child, targetType, out);
    return out;
  }
  const el = node as React.ReactElement<{ children?: React.ReactNode }>;
  if (el.type === targetType) out.push(el);
  if (el.props && 'children' in el.props) findElementsByType(el.props.children, targetType, out);
  return out;
}



test('links accept ACF link objects and drop incomplete ones', () => {
  assert.deepEqual(toLink({ title: ' Contact ', url: '/contact-us' }), { label: 'Contact', href: '/contact-us' });
  assert.deepEqual(toLink({ label: 'SEO', href: '/seo' }), { label: 'SEO', href: '/seo' });
  assert.equal(toLink({ title: 'No URL' }), undefined);
  assert.equal(toLink('nope'), undefined);
});



test('rich text: HTML stays HTML, plain text splits into paragraphs, arrays are paragraphs', () => {
  assert.deepEqual(toRichText('<p>One</p><p>Two</p>'), { kind: 'html', html: '<p>One</p><p>Two</p>' });
  assert.deepEqual(toRichText('One\n\nTwo'), { kind: 'paragraphs', paragraphs: ['One', 'Two'] });
  assert.deepEqual(toRichText([' A ', '', 'B']), { kind: 'paragraphs', paragraphs: ['A', 'B'] });
});



test('visuals: ACF image arrays keep alt text, illustrations must be known', () => {
  assert.deepEqual(toVisual({ url: 'https://cms.grehasoft.com/a.webp', alt: 'Alt', width: 800, height: 600 }), { kind: 'image', url: 'https://cms.grehasoft.com/a.webp', alt: 'Alt', width: 800, height: 600 });
  assert.deepEqual(toVisual({ illustration: 'seo-structure', label: 'Diagram' }), { kind: 'illustration', name: 'seo-structure', label: 'Diagram' });
  assert.equal(toVisual({ illustration: 'made-up' }), undefined);
  assert.equal(toVisual({ alt: 'no url' }), undefined);
});



test('invalid rows are skipped with a reason instead of throwing', () => {
  const { sections, issues } = adaptSections([
    { acf_fc_layout: 'card_grid', section_settings: { heading: 'Empty' }, items: [] },
    { acf_fc_layout: 'mystery' },
    null,
    { acf_fc_layout: 'rich_text', section_settings: { background: 'purple' }, body: 'Hello' },
  ]);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].layout, 'rich_text');
  assert.equal(sections[0].settings.background, 'white');
  assert.equal(issues.length, 3);
});



test('unknown variants fall back to the layout default; items without a title are dropped', () => {
  const s = adaptSection({ acf_fc_layout: 'card_grid', section_settings: { variant: 'zigzag' }, items: [{ title: 'A', text: 'a' }, { text: 'no title' }] });
  assert.ok(typeof s !== 'string');
  if (typeof s !== 'string' && s.layout === 'card_grid') {
    assert.equal(s.variant, 'icon');
    assert.equal(s.items.length, 1);
  }
});



test('composition variants are accepted per layout and the new illustration is known', () => {
  const bento = adaptSection({ acf_fc_layout: 'card_grid', section_settings: { variant: 'bento' }, items: [{ title: 'A', text: 'a' }] });
  const compare = adaptSection({ acf_fc_layout: 'media_features', section_settings: { variant: 'compare' }, items: [{ title: 'A', text: 'a' }] });
  const index = adaptSection({ acf_fc_layout: 'icon_grid', section_settings: { variant: 'index' }, items: [{ title: 'A', text: 'a' }] });
  const wrong = adaptSection({ acf_fc_layout: 'icon_grid', section_settings: { variant: 'bento' }, items: [{ title: 'A', text: 'a' }] });
  assert.ok(typeof bento !== 'string' && bento.variant === 'bento');
  assert.ok(typeof compare !== 'string' && compare.variant === 'compare');
  assert.ok(typeof index !== 'string' && index.variant === 'index');
  assert.ok(typeof wrong !== 'string' && wrong.variant === '5-col');
  assert.deepEqual(toVisual({ illustration: 'design-development', label: 'L' }), { kind: 'illustration', name: 'design-development', label: 'L' });
  assert.deepEqual(toVisual({ illustration: 'website-workspace', label: 'W' }), { kind: 'illustration', name: 'website-workspace', label: 'W' });
  const showcase = adaptSection({ acf_fc_layout: 'card_grid', section_settings: { variant: 'showcase' }, visual: { illustration: 'website-showcase', label: 'S' }, items: [{ title: 'A', text: 'a' }] });
  assert.ok(typeof showcase !== 'string' && showcase.layout === 'card_grid' && showcase.variant === 'showcase' && showcase.visual?.kind === 'illustration');
});



test('the Website Design preview data has all 17 sections, one H1 and 16 section headings', () => {
  const { sections, issues } = adaptSections(websiteDesignSections);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 17);
  assert.equal(sections[0].layout, 'service_hero');
  assert.equal(sections.filter((s) => s.layout === 'service_hero').length, 1);
  const headings = sections.slice(1).map((s) => s.settings.heading);
  assert.equal(headings.filter(Boolean).length, 16);
  assert.equal(new Set(headings).size, 16);
  const faq = sections.find((s) => s.layout === 'faq');
  assert.ok(faq && faq.layout === 'faq' && faq.items.length === 13 && faq.includeInSchema);
  assert.ok(!JSON.stringify(websiteDesignSections).match(/founded|20(0|1)\d\b/i));
});



test('rich-text sanitizer strips scripts, handlers and unsafe protocols while preserving valid CMS HTML', () => {
  const malicious =
    '<p onclick="alert(1)">Safe <strong>bold</strong></p>' +
    '<script>alert("xss")</script>' +
    '<iframe src="https://evil.example"></iframe>' +
    '<img src="x" onerror="alert(2)" />' +
    '<a href="javascript:alert(3)" onclick="steal()">Bad Link</a>' +
    '<a href="data:text/html,<script>1</script>">Data Link</a>' +
    '<a href="https://grehasoft.com/seo" target="_blank" title="SEO">Good Link</a>' +
    '<ul><li>Item <em>one</em></li></ul>';

  const clean = sanitizeRichTextHtml(malicious);
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('alert('));
  assert.ok(!clean.includes('<iframe'));
  assert.ok(!clean.includes('onerror'));
  assert.ok(!clean.includes('onclick'));
  assert.ok(!clean.includes('javascript:'));
  assert.ok(!clean.includes('data:text/html'));
  assert.ok(clean.includes('<p>Safe <strong>bold</strong></p>'));
  assert.ok(clean.includes('<a href="https://grehasoft.com/seo" title="SEO" target="_blank" rel="noopener noreferrer">Good Link</a>'));
  assert.ok(clean.includes('<ul><li>Item <em>one</em></li></ul>'));

  const rendered = renderToStaticMarkup(
    React.createElement(RichTextBlock, { text: { kind: 'html', html: malicious } }),
  );
  assert.ok(!rendered.includes('<script'));
  assert.ok(rendered.includes('<strong>bold</strong>'));
});



test('getIcon resolves ACF-provided icon names and falls back safely when missing or unknown', () => {
  assert.equal(getIcon('Rocket'), Rocket);
  assert.equal(getIcon('ShieldCheck'), ShieldCheck);
  assert.equal(getIcon(undefined), Check);
  assert.equal(getIcon('NonExistentIcon', Layers), Layers);
});



test('CardGrid dark variant uses ACF icons, safe fallback, and no hardcoded laptop illustration', () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'cg-h',
      section: {
        layout: 'card_grid',
        variant: 'dark',
        settings: { background: 'navy', heading: 'Why Choose Our Cloud Practice', intro: 'Cloud intro' },
        items: [
          { icon: 'Rocket', title: 'Fast Rollout', text: 'Rapid delivery' },
          { title: 'Fallback Icon Item', text: 'No icon specified' },
        ],
      },
    }),
  );
  assert.ok(html.includes('Why Choose Our Cloud Practice'));
  assert.ok(html.includes('Fast Rollout'));
  assert.ok(html.includes('Fallback Icon Item'));
  assert.ok(html.includes('lucide-rocket'));
  assert.ok(html.includes('lucide-sparkles'));
  assert.ok(!html.includes('Modern laptop displaying website interface'));
});



test('MediaFeatures compare variant renders ACF-provided item icons and fallback', () => {
  const html = renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      headingId: 'mf-h',
      section: {
        layout: 'media_features',
        variant: 'compare',
        settings: { background: 'white', heading: 'App Modernisation' },
        body: { kind: 'paragraphs', paragraphs: ['First para', 'Second para'] },
        items: [
          { icon: 'Rocket', title: 'Item One', text: 'Text one' },
          { title: 'Item Two', text: 'Text two' },
        ],
      },
    }),
  );
  assert.ok(html.includes('lucide-rocket'));
  assert.ok(html.includes('lucide-check'));
  assert.ok(!html.includes('lucide-palette'));
});



test('TextBand renders uploaded ACF image visual via Visual and respects light background without forcing navy', () => {
  const imageVisual = {
    kind: 'image' as const,
    url: 'https://cms.grehasoft.com/api-diagram.webp',
    alt: 'API diagram',
    width: 800,
    height: 600,
  };
  const tree = TextBand({
    headingId: 'tb-h',
    section: {
      layout: 'text_band',
      variant: 'split',
      settings: { background: 'white', heading: 'Custom API Integrations' },
      body: { kind: 'paragraphs', paragraphs: ['Seamless integrations.'] },
      visual: imageVisual,
    },
  });
  assert.equal((tree as React.ReactElement<{ background?: string }>).props.background, 'white');
  const visuals = findElementsByType(tree, Visual);
  assert.equal(visuals.length, 1);
  assert.deepEqual((visuals[0].props as { visual: unknown }).visual, imageVisual);

  const nonDesignDevHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'tb-s',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: { background: 'tint', heading: 'SEO Architecture' },
        body: { kind: 'paragraphs', paragraphs: ['Clean crawl paths.'] },
        visual: { kind: 'illustration', name: 'seo-structure', label: 'SEO diagram' },
      },
    }),
  );
  assert.ok(nonDesignDevHtml.includes('SEO Architecture'));
  assert.ok(nonDesignDevHtml.includes('SEO diagram'));
  assert.ok(nonDesignDevHtml.includes('bg-[#F6F8FD]'));
  assert.ok(!nonDesignDevHtml.includes('Design to deployment workflow'));
});

test('TextBand default text-only fallback uses full-width stacked layout without bordered card while preserving tone, bullets, links, intro and CTAs', () => {
  const lightHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'tb-default-light',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'sem-ppc-vs-seo',
          background: 'white',
          eyebrow: 'PAID SEARCH STRATEGY',
          heading: 'Strategic Google Ads & PPC Campaign Management',
          intro: 'Intro summary between heading and body.',
          cta: { label: 'Book a Strategy Call', href: '/contact-us' },
        },
        body: {
          kind: 'html',
          html: '<p>Explore our <a href="/seo">SEO services</a> alongside PPC.</p><ul><li>Keyword intent</li><li>Landing page alignment</li></ul>',
        },
      },
    }),
  );

  // 1-3: Eyebrow, heading, intro, body, CTA stacked full-width without old 2-col split or bordered card
  assert.ok(!lightHtml.includes('lg:grid-cols-12'));
  assert.ok(!lightHtml.includes('rounded-[22px]'));
  assert.ok(lightHtml.includes('w-full max-w-none text-left'));
  const eyebrowIdx = lightHtml.indexOf('PAID SEARCH STRATEGY');
  const headingIdx = lightHtml.indexOf('Strategic Google Ads &amp; PPC Campaign Management');
  const introIdx = lightHtml.indexOf('Intro summary between heading and body.');
  const bodyIdx = lightHtml.indexOf('Explore our');
  const ctaIdx = lightHtml.indexOf('Book a Strategy Call');
  assert.ok(eyebrowIdx > -1 && headingIdx > eyebrowIdx);
  assert.ok(introIdx > headingIdx && bodyIdx > introIdx && ctaIdx > bodyIdx);

  // 4, 6, 7: Light readability, generic bullet list styling, inline link styling
  assert.ok(lightHtml.includes('bg-white text-text-gray'));
  assert.ok(lightHtml.includes('[&amp;_ul]:list-disc'));
  assert.ok(lightHtml.includes('[&amp;_ul]:space-y-2'));
  assert.ok(lightHtml.includes('[&amp;_ul]:pl-5'));
  assert.ok(lightHtml.includes('[&amp;_a]:underline'));
  assert.ok(lightHtml.includes('href="/seo"'));

  // 5: Navy background preserves dark-tone readability without translucent card
  const navyHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'tb-default-navy',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'cloud-business-value',
          background: 'navy',
          eyebrow: 'Business Value',
          heading: 'What Well-Planned Cloud Infrastructure Can Help Your Business Achieve',
          intro: 'Cloud intro on dark background.',
        },
        body: {
          kind: 'html',
          html: '<p>Reliable operations with <a href="/contact-us">cloud planning</a>.</p><ul><li>Scalability</li></ul>',
        },
      },
    }),
  );
  assert.ok(navyHtml.includes('bg-dark text-white/80'));
  assert.ok(navyHtml.includes('text-white'));
  assert.ok(navyHtml.includes('[&amp;_a]:text-[#7DD3FC]'));
  assert.ok(!navyHtml.includes('bg-white/[0.05]'));
  assert.ok(!navyHtml.includes('rounded-[22px]'));

  // 11 & 12: Centred and cta-card variants remain unchanged
  const centredHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'tb-centred',
      section: {
        layout: 'text_band',
        variant: 'centred',
        settings: { background: 'white', heading: 'Centred Band' },
        body: { kind: 'paragraphs', paragraphs: ['Centred copy.'] },
      },
    }),
  );
  assert.ok(centredHtml.includes('mx-auto max-w-3xl'));

  const ctaCardHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'tb-cta-card',
      section: {
        layout: 'text_band',
        variant: 'cta-card',
        settings: {
          background: 'tint',
          heading: 'Ready to Get Started?',
          cta: { label: 'Contact Us', href: '/contact-us' },
        },
        body: { kind: 'paragraphs', paragraphs: ['Speak with our team.'] },
      },
    }),
  );
  assert.ok(ctaCardHtml.includes('rounded-[28px]'));
});

test('TextBand default text-only fallback consolidates ordinary paragraphs globally while preserving lists (UL/OL), bold, links, intro, CTAs, SEM cases and other variants', () => {
  // 1. Multiple paragraph strings merge into 1 continuous paragraph for ANY default section ID (not just SEM)
  const genericParagraphsHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'smm-campaign-strategy-heading',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'smm-campaign-strategy',
          background: 'white',
          eyebrow: 'CAMPAIGN STRATEGY',
          heading: 'Strategic Campaigns That Support Business Growth',
          intro: 'Optional intro stays separate.',
          cta: { label: 'Book a Call', href: '/contact-us' },
        },
        body: {
          kind: 'paragraphs',
          paragraphs: ['First paragraph.', 'Second paragraph.', 'Third paragraph.'],
        },
      },
    }),
  );
  // Eyebrow <p> + Intro <p> + 1 merged body <p> = 3 <p> elements
  assert.equal((genericParagraphsHtml.match(/<p\b/g) || []).length, 3);
  assert.ok(genericParagraphsHtml.includes('First paragraph. Second paragraph. Third paragraph.'));
  assert.ok(genericParagraphsHtml.indexOf('Optional intro stays separate.') < genericParagraphsHtml.indexOf('First paragraph.'));
  assert.ok(genericParagraphsHtml.indexOf('Third paragraph.') < genericParagraphsHtml.indexOf('Book a Call'));

  // 2-4 & 12. Consecutive HTML paragraphs merge into 1 <p> while preserving bold + inline links (SEM sem-ppc-vs-seo)
  const ppcVsSeoHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'sem-ppc-vs-seo-heading',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'sem-ppc-vs-seo',
          background: 'white',
          eyebrow: 'PPC & SEARCH ENGINE MARKETING',
          heading: 'Where PPC Fits Within Search Engine Marketing',
        },
        body: {
          kind: 'html',
          html: '<p>Search Engine Marketing is broader.</p><p><strong>CORE RELATIONSHIP: Search Intent → Paid Advertisement → Relevant Landing Page → Conversion</strong></p><p><a href="/seo">Grehasoft’s separate SEO service</a> improves organic visibility.</p>',
        },
      },
    }),
  );
  assert.equal((ppcVsSeoHtml.match(/<p\b/g) || []).length, 2); // Eyebrow + 1 merged body <p>
  assert.ok(ppcVsSeoHtml.includes('<strong>CORE RELATIONSHIP: Search Intent → Paid Advertisement → Relevant Landing Page → Conversion</strong>'));
  assert.ok(ppcVsSeoHtml.includes('href="/seo"'));

  // 5-7 & 12. Paragraphs before and after <ul> merge independently, list stays in place (sem-cost)
  const semCostHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'sem-cost-heading',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'sem-cost',
          background: 'tint',
          eyebrow: 'PPC COST',
          heading: 'How Much Does Google Ads & PPC Advertising Cost?',
        },
        body: {
          kind: 'html',
          html: '<p>No single budget.</p><p>Costs vary by:</p><ul><li>Industry competition</li><li>Keyword demand</li></ul><p>Separate costs.</p><p>Measure and improve.</p>',
        },
      },
    }),
  );
  assert.equal((semCostHtml.match(/<p\b/g) || []).length, 3); // Eyebrow + 1 lead-in <p> + 1 closing <p>
  assert.ok(semCostHtml.includes('<ul><li>Industry competition</li><li>Keyword demand</li></ul>'));
  assert.ok(semCostHtml.indexOf('No single budget. Costs vary by:') < semCostHtml.indexOf('<ul>'));
  assert.ok(semCostHtml.indexOf('</ul>') < semCostHtml.indexOf('Separate costs. Measure and improve.'));

  // 6-7 & 10. Ordered list (<ol>) preserved in place on navy background
  const navyOlHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'api-efficiency-heading',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'api-efficiency',
          background: 'navy',
          eyebrow: 'BUSINESS EFFICIENCY',
          heading: 'How API Integration Can Improve Business Operations',
        },
        body: {
          kind: 'html',
          html: '<p>Step lead 1.</p><p>Step lead 2:</p><ol><li>First step</li><li>Second step</li></ol><p>Closing 1.</p><p>Closing 2.</p>',
        },
      },
    }),
  );
  assert.equal((navyOlHtml.match(/<p\b/g) || []).length, 3); // Eyebrow + 1 lead-in + 1 closing
  assert.ok(navyOlHtml.includes('<ol><li>First step</li><li>Second step</li></ol>'));
  assert.ok(navyOlHtml.includes('bg-dark text-white/80'));
  assert.ok(navyOlHtml.includes('[&amp;_ol]:list-decimal'));

  // 11. Other TextBand variants (centred) do NOT merge paragraphs
  const centredHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'centred-multi-heading',
      section: {
        layout: 'text_band',
        variant: 'centred',
        settings: { background: 'white', heading: 'Centred Multi' },
        body: { kind: 'paragraphs', paragraphs: ['Para A.', 'Para B.'] },
      },
    }),
  );
  assert.equal((centredHtml.match(/<p\b/g) || []).length, 2); // 2 separate paragraphs preserved
});



test('ProcessSteps respects stepper and vertical variants, ACF step icons, fallback icons, and blue/green accent highlights', () => {
  const baseSection = {
    layout: 'process_steps' as const,
    settings: { background: 'white' as const, heading: 'Delivery Steps' },
    steps: [
      { icon: 'Rocket', title: 'Kickoff', text: 'Start' },
      { title: 'Strategy', text: 'Fallback icon step' },
      { icon: 'ShieldCheck', title: 'Verify', text: 'Check' },
      { title: 'Support', text: 'Final green highlight step' },
    ],
  };

  const stepperHtml = renderToStaticMarkup(
    React.createElement(ProcessSteps, { headingId: 'ps-s', section: { ...baseSection, variant: 'stepper' } }),
  );
  assert.ok(stepperHtml.includes('lg:grid-cols-4'));
  assert.ok(stepperHtml.includes('lucide-rocket'));
  assert.ok(stepperHtml.includes('lucide-target'));
  assert.ok(stepperHtml.includes('lucide-shield-check'));
  assert.ok(stepperHtml.includes('bg-[#EFF5FF]'));
  assert.ok(stepperHtml.includes('bg-[#EEFCF1]'));

  const verticalHtml = renderToStaticMarkup(
    React.createElement(ProcessSteps, { headingId: 'ps-v', section: { ...baseSection, variant: 'vertical' } }),
  );
  assert.ok(verticalHtml.includes('space-y-5'));
  assert.ok(!verticalHtml.includes('lg:grid-cols-4'));
});



test('TechGroups uses dynamic ACF group icons and generic fallback without Website Design SVG art', () => {
  const html = renderToStaticMarkup(
    React.createElement(TechGroups, {
      headingId: 'tg-h',
      section: {
        layout: 'tech_groups',
        settings: { background: 'white', heading: 'Cloud Stack' },
        groups: [
          { icon: 'Rocket', title: 'Runtime', text: 'Edge runtime', chips: ['Node.js'] },
          { title: 'Fallback Group', text: 'No icon', chips: ['Docker'] },
        ],
      },
    }),
  );
  assert.ok(html.includes('lucide-rocket'));
  assert.ok(html.includes('lucide-layers'));
  assert.ok(!html.includes('tg-fe-shadow'));
  assert.ok(!html.includes('tg-cms-shadow'));
});



test('Proof renders dynamic statValue, statLabel, and ACF point icons without hardcoded laptop art', () => {
  const html = renderToStaticMarkup(
    React.createElement(Proof, {
      headingId: 'pr-h',
      section: {
        layout: 'proof',
        settings: { background: 'white', heading: 'Verified Track Record' },
        statValue: '250+',
        statLabel: 'Enterprise deployments delivered',
        body: { kind: 'paragraphs', paragraphs: ['Lead copy', 'Middle copy', 'Evidence copy'] },
        points: [
          { icon: 'Rocket', title: 'Speed', text: 'Fast delivery' },
          { title: 'Reliability', text: 'Fallback icon' },
        ],
      },
    }),
  );
  assert.ok(html.includes('250+'));
  assert.ok(html.includes('Enterprise deployments delivered'));
  assert.ok(html.includes('lucide-rocket'));
  assert.ok(html.includes('lucide-badge-check'));
  assert.ok(!html.includes('ep-laptop-shadow'));
});



test('LocationBand renders dynamic ACF area labels for non-Kerala and Kerala regions', () => {
  const genericHtml = renderToStaticMarkup(
    React.createElement(LocationBand, {
      headingId: 'loc-g',
      section: {
        layout: 'location_band',
        settings: { background: 'tint', heading: 'Serving Across India' },
        body: { kind: 'paragraphs', paragraphs: ['Office copy'] },
        address: 'Bengaluru, Karnataka',
        areas: ['Bengaluru', 'Hyderabad', 'Chennai', 'Global'],
      },
    }),
  );
  assert.ok(genericHtml.includes('Bengaluru'));
  assert.ok(genericHtml.includes('Hyderabad'));
  assert.ok(genericHtml.includes('Chennai'));
  assert.ok(!genericHtml.includes('Kakkanad'));
  assert.ok(!genericHtml.includes('kl-map-fill'));

  const keralaHtml = renderToStaticMarkup(
    React.createElement(LocationBand, {
      headingId: 'loc-k',
      section: {
        layout: 'location_band',
        settings: { background: 'tint', heading: 'Serving Kerala' },
        body: { kind: 'paragraphs', paragraphs: ['Office copy'] },
        areas: ['Kochi', 'Thrissur', 'Kerala'],
      },
    }),
  );
  assert.ok(keralaHtml.includes('kl-map-fill'));
  assert.ok(keralaHtml.includes('Thrissur'));
  assert.ok(!keralaHtml.includes('Kakkanad'));
});



test('Faq renders arbitrary headings directly without Website Design-specific splitting', () => {
  const html = renderToStaticMarkup(
    React.createElement(Faq, {
      headingId: 'faq-h',
      section: {
        layout: 'faq',
        variant: 'split',
        settings: { background: 'white', heading: 'Questions About SEO Audits' },
        includeInSchema: true,
        items: [{ question: 'How long does an audit take?', answer: 'Usually one week.' }],
      },
    }),
  );
  assert.ok(html.includes('Questions About SEO Audits'));
  assert.ok(html.includes('How long does an audit take?'));
});



test('parseServiceSectionsJson safely parses valid JSON and handles empty, malformed, or non-array inputs', () => {
  assert.deepEqual(parseServiceSectionsJson(null), { sections: [], issues: [] });
  assert.deepEqual(parseServiceSectionsJson('   '), { sections: [], issues: [] });

  const badJson = parseServiceSectionsJson('{not valid json');
  assert.equal(badJson.sections.length, 0);
  assert.equal(badJson.issues.length, 1);
  assert.ok(badJson.issues[0].includes('JSON parse error'));

  const notArray = parseServiceSectionsJson('{"acf_fc_layout":"rich_text"}');
  assert.equal(notArray.sections.length, 0);
  assert.ok(notArray.issues[0].includes('JSON array'));

  const valid = parseServiceSectionsJson(
    JSON.stringify([
      { acf_fc_layout: 'rich_text', section_settings: { heading: 'Hello', background: 'white' }, body: 'World' },
      { acf_fc_layout: 'unknown_layout' },
    ]),
  );
  assert.equal(valid.sections.length, 1);
  assert.equal(valid.sections[0].layout, 'rich_text');
  assert.equal(valid.issues.length, 1);
});



test('ACF Free field group JSON (group_service_sections.json) is valid, REST-enabled, and ACF Free compatible', () => {
  const filePath = path.resolve(process.cwd(), 'wordpress/acf-json/group_service_sections.json');
  const group = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    key: string;
    title: string;
    show_in_rest: number;
    location: { param: string; operator: string; value: string }[][];
    fields: { name: string; type: string; new_lines: string }[];
  };
  assert.equal(group.key, 'group_service_sections');
  assert.equal(group.title, 'Service Sections');
  assert.equal(group.show_in_rest, 1);
  assert.deepEqual(group.location, [[{ param: 'post_type', operator: '==', value: 'services' }]]);
  assert.equal(group.fields.length, 1);
  assert.equal(group.fields[0].name, 'service_sections_json');
  assert.equal(group.fields[0].type, 'textarea');
  assert.equal(group.fields[0].new_lines, '');
});



test('Website Design pilot JSON (website-design-service-sections.json) matches all 17 frontend sections exactly', () => {
  const filePath = path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections.json');
  const payload = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { acf?: { service_sections_json?: string } };
  assert.ok(payload.acf && typeof payload.acf.service_sections_json === 'string');

  const fromPilotJson = parseServiceSectionsJson(payload.acf.service_sections_json);
  const fromLocalData = adaptSections(websiteDesignSections);

  assert.deepEqual(fromPilotJson.issues, []);
  assert.equal(fromPilotJson.sections.length, 17);
  assert.deepEqual(fromPilotJson.sections, fromLocalData.sections);
});



test('WordPress builder plugin supports all 13 frontend section layouts', () => {
  const jsPath = path.resolve(
    process.cwd(),
    'wordpress/plugins/grehasoft-service-sections-builder/assets/builder.js',
  );
  const src = fs.readFileSync(jsPath, 'utf8');
  const expectedLayouts = [
    'service_hero',
    'intro_split',
    'card_grid',
    'media_features',
    'text_band',
    'icon_grid',
    'process_steps',
    'tech_groups',
    'proof',
    'location_band',
    'faq',
    'final_cta',
    'rich_text',
  ];
  for (const layout of expectedLayouts) {
    assert.ok(src.includes(`${layout}:`), `builder.js missing layout ${layout}`);
  }
});



test('Phase D: fetchWordPressServiceSectionsById fetches and parses all 17 sections from WordPress REST response', async () => {
  const importPath = path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json');
  const rawImportStr = fs.readFileSync(importPath, 'utf8');
  const wpRows = JSON.parse(rawImportStr) as Array<Record<string, unknown>>;
  // Mutate hero H1 in mocked WP response to prove live WP content is used instead of local data
  wpRows[0] = { ...wpRows[0], h1: 'Live WordPress Hero Heading 4737' };

  let requestedUrl = '';
  const mockFetch = (async (input: string | URL | Request) => {
    requestedUrl = String(input);
    return new Response(
      JSON.stringify({
        id: 4737,
        slug: 'website-design',
        acf: {
          layout_type: 'technology',
          service_sections_json: JSON.stringify(wpRows),
          legacy_field: 'untouched',
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const result = await fetchWordPressServiceSectionsById(4737, {
    baseUrl: 'https://cms.grehasoft.com',
    fetchImpl: mockFetch,
  });

  assert.equal(requestedUrl, 'https://cms.grehasoft.com/wp-json/wp/v2/services/4737?_fields=id,slug,acf');
  assert.equal(result.source, 'wordpress');
  assert.equal(result.serviceId, 4737);
  assert.equal(result.slug, 'website-design');
  assert.equal(result.layoutType, 'technology');
  assert.equal(result.issues.length, 0);
  assert.equal(result.sections.length, 17);
  assert.equal(result.sections[0].layout, 'service_hero');
  if (result.sections[0].layout === 'service_hero') {
    assert.equal(result.sections[0].h1, 'Live WordPress Hero Heading 4737');
  }
});



test('Phase D: resolveServiceSectionsFromRecord handles missing, empty, malformed, and unsupported JSON safely', () => {
  const missing = resolveServiceSectionsFromRecord({ id: 4737, slug: 'website-design', acf: { layout_type: 'technology' } });
  assert.equal(missing.source, 'error');
  assert.equal(missing.sections.length, 0);
  assert.ok(missing.error);

  const empty = resolveServiceSectionsFromRecord({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'technology', service_sections_json: '   ' },
  });
  assert.equal(empty.source, 'error');
  assert.equal(empty.sections.length, 0);

  const malformed = resolveServiceSectionsFromRecord({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'technology', service_sections_json: '{bad json' },
  });
  assert.equal(malformed.source, 'error');
  assert.equal(malformed.sections.length, 0);
  assert.ok(malformed.issues[0]?.includes('JSON parse error'));

  const unsupportedOnly = resolveServiceSectionsFromRecord({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'technology', service_sections_json: JSON.stringify([{ acf_fc_layout: 'unknown_layout' }]) },
  });
  assert.equal(unsupportedOnly.source, 'error');
  assert.equal(unsupportedOnly.sections.length, 0);
  assert.ok(unsupportedOnly.issues[0]?.includes('unknown layout'));
});



test('Phase D: fetchWordPressServiceSectionsById handles HTTP errors and network failures safely', async () => {
  const httpFail = await fetchWordPressServiceSectionsById(4737, {
    fetchImpl: (async () => new Response('Server Error', { status: 503 })) as typeof fetch,
  });
  assert.equal(httpFail.source, 'error');
  assert.equal(httpFail.sections.length, 0);
  assert.ok(httpFail.error?.includes('HTTP 503'));

  const netFail = await fetchWordPressServiceSectionsById(4737, {
    fetchImpl: (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch,
  });
  assert.equal(netFail.source, 'error');
  assert.equal(netFail.sections.length, 0);
  assert.ok(netFail.error?.includes('ECONNREFUSED'));
});



test('Phase D: resolveFlexibleLayoutForService keeps legacy layout_type on legacy templates and only enables flexible when valid', () => {
  const validJson = JSON.stringify([
    { acf_fc_layout: 'rich_text', section_settings: { heading: 'Flexible', background: 'white' }, body: 'Content' },
  ]);

  const legacyPilot = resolveFlexibleLayoutForService({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'technology', service_sections_json: validJson },
  });
  assert.equal(legacyPilot.useFlexible, false);

  const flexibleInvalid = resolveFlexibleLayoutForService({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'flexible', service_sections_json: '{bad' },
  });
  assert.equal(flexibleInvalid.useFlexible, false);

  const flexibleValid = resolveFlexibleLayoutForService({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'flexible', service_sections_json: validJson },
  });
  assert.equal(flexibleValid.useFlexible, true);
  assert.equal(flexibleValid.sections.length, 1);
});



test('Phase D: /website-design-new preview uses WordPress fetcher, never local preview data, and stays noindex/nofollow', () => {
  const previewSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/website-design-new/page.tsx'), 'utf8');
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
  assert.ok(previewSrc.includes('index: false'));
  assert.ok(previewSrc.includes('follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/website-design')"));
});



test('Builder plugin: Service Hero WordPress Media Image picker stays selected, opens wp.media, syncs JSON, and switches modes safely', () => {
  const builderCode = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/plugins/grehasoft-service-sections-builder/assets/builder.js'),
    'utf8',
  );

  class MockNode {
    tagName: string;
    children: unknown[] = [];
    attrs: Record<string, string> = {};
    listeners: Record<string, Array<(e?: unknown) => void>> = {};
    className = '';
    textContent = '';
    value = '';
    checked = false;
    selected = false;
    classList = { add() {}, remove() {} };
    constructor(tag: string) {
      this.tagName = tag.toUpperCase();
    }
    setAttribute(k: string, v: string) {
      this.attrs[k] = v;
    }
    appendChild(child: unknown) {
      this.children.push(child);
      return child;
    }
    addEventListener(type: string, fn: (e?: unknown) => void) {
      (this.listeners[type] ||= []).push(fn);
    }
    dispatch(type: string, eventObj: Record<string, unknown> = {}) {
      eventObj.target = eventObj.target || this;
      (this.listeners[type] || []).forEach((fn) => fn(eventObj));
    }
    click() {
      this.dispatch('click', {});
    }
    set innerHTML(val: string) {
      if (val === '') this.children = [];
    }
  }

  const findNodes = (node: unknown, pred: (n: MockNode) => boolean, out: MockNode[] = []): MockNode[] => {
    if (!node || typeof node !== 'object') return out;
    const n = node as MockNode;
    if (pred(n)) out.push(n);
    (n.children || []).forEach((c) => findNodes(c, pred, out));
    return out;
  };

  const root = new MockNode('div');
  const storage = new MockNode('textarea');
  const acfTextarea = new MockNode('textarea');
  storage.value = JSON.stringify([
    {
      acf_fc_layout: 'service_hero',
      h1: 'Website Design Company in Kochi, Kerala',
      section_settings: { background: 'navy', variant: 'split-visual' },
      visual: { illustration: 'website-design-hero', label: 'Hero illustration' },
    },
  ]);

  let mediaOpenCount = 0;
  let lastMediaType = '';
  const mediaHook: { onSelect: (() => void) | null } = { onSelect: null };
  const mockAttachment = {
    url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/hero-banner.webp',
    alt: 'Grehasoft Hero Banner',
    width: 1200,
    height: 800,
  };

  const mockWindow = {
    wp: {
      media(opts: { library?: { type?: string } }) {
        lastMediaType = opts?.library?.type || '';
        return {
          on(evt: string, cb: () => void) {
            if (evt === 'select') mediaHook.onSelect = cb;
          },
          state() {
            return {
              get() {
                return {
                  first() {
                    return { toJSON: () => mockAttachment };
                  },
                };
              },
            };
          },
          open() {
            mediaOpenCount += 1;
          },
        };
      },
    },
    alert() {},
    confirm: () => true,
  };

  const mockDocument = {
    readyState: 'complete',
    getElementById: (id: string) => (id === 'gs-ssb-root' ? root : id === 'gs-ssb-storage' ? storage : null),
    querySelector: (sel: string) => (sel.includes('gs-service-sections-json-field') ? acfTextarea : null),
    createElement: (tag: string) => new MockNode(tag),
    createTextNode: (t: string) => t,
    createDocumentFragment: () => new MockNode('#fragment'),
    addEventListener() {},
  };

  vm.runInNewContext(builderCode, { window: mockWindow, document: mockDocument, console });

  const findVisualSelect = () =>
    findNodes(root, (n) => n.tagName === 'SELECT' && findNodes(n, (o) => o.tagName === 'OPTION' && o.value === 'image').length > 0)[0];

  // 1. Switch Visual Type from Built-In Illustration to WordPress Media Image
  const visualSelect = findVisualSelect();
  assert.ok(visualSelect, 'Visual Type select should exist');
  visualSelect.value = 'image';
  visualSelect.dispatch('change');

  // Dropdown must remain on 'image' (regression guard) and render Select Image button
  const afterSwitchSelect = findVisualSelect();
  const selectedOpt = findNodes(afterSwitchSelect, (o) => o.tagName === 'OPTION' && o.selected)[0];
  assert.equal(selectedOpt?.value, 'image');

  const selectBtn = findNodes(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Select Image from Media Library')[0];
  assert.ok(selectBtn, 'Select Image from Media Library button should render');

  // 2. Click Select Image -> opens wp.media -> select image -> preview + Change/Remove + synced JSON
  selectBtn.click();
  assert.equal(mediaOpenCount, 1);
  assert.equal(lastMediaType, 'image');
  assert.ok(mediaHook.onSelect, 'wp.media select handler should be registered');
  mediaHook.onSelect();

  const previewImg = findNodes(root, (n) => n.tagName === 'IMG' && n.attrs.src === mockAttachment.url)[0];
  assert.ok(previewImg, 'Selected image preview should render');
  assert.ok(findNodes(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Change Image').length === 1);
  assert.ok(findNodes(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Remove Image').length === 1);

  const savedFromStorage = JSON.parse(storage.value) as Array<{ visual?: Record<string, unknown> }>;
  const savedFromAcf = JSON.parse(acfTextarea.value) as Array<{ visual?: Record<string, unknown> }>;
  assert.deepEqual(savedFromStorage[0].visual, mockAttachment);
  assert.deepEqual(savedFromAcf[0].visual, mockAttachment);

  // 3. Frontend adapter + ServiceHero render the uploaded WordPress image cleanly
  const adapted = parseServiceSectionsJson(storage.value);
  assert.equal(adapted.issues.length, 0);
  assert.equal(adapted.sections.length, 1);
  assert.equal(adapted.sections[0].layout, 'service_hero');
  if (adapted.sections[0].layout === 'service_hero') {
    const tree = ServiceHero({ section: adapted.sections[0] });
    const visualEls = findElementsByType(tree, Visual);
    assert.equal(visualEls.length, 1);
    assert.deepEqual((visualEls[0].props as { visual?: unknown }).visual, {
      kind: 'image',
      url: mockAttachment.url,
      alt: mockAttachment.alt,
      width: 1200,
      height: 800,
    });
  }

  // 4. Remove Image clears url while keeping image mode; switching to None removes visual cleanly
  const removeBtn = findNodes(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Remove Image')[0];
  removeBtn.click();
  assert.equal(findNodes(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Select Image from Media Library').length, 1);

  const selectForNone = findVisualSelect();
  selectForNone.value = 'none';
  selectForNone.dispatch('change');
  assert.equal((JSON.parse(storage.value) as Array<{ visual?: unknown }>)[0].visual, undefined);

  const selectForIllust = findVisualSelect();
  selectForIllust.value = 'illustration';
  selectForIllust.dispatch('change');
  const illustVisual = (JSON.parse(storage.value) as Array<{ visual?: Record<string, unknown> }>)[0].visual;
  assert.ok(illustVisual && typeof illustVisual.illustration === 'string' && !('url' in illustVisual));
});



test('Production routing: Website Design 17-section flexible payload activates flexible branch and all legacy layout_types stay on legacy templates', () => {
  const importPath = path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json');
  const seventeenSectionJson = fs.readFileSync(importPath, 'utf8');

  // 1. Valid Website Design 17-section flexible service
  const flexibleRes = resolveFlexibleLayoutForService({
    id: 4737,
    slug: 'website-design',
    acf: { layout_type: 'flexible', service_sections_json: seventeenSectionJson },
  });
  assert.equal(flexibleRes.useFlexible, true);
  assert.equal(flexibleRes.sections.length, 17);
  assert.deepEqual(flexibleRes.issues, []);

  // 2. Missing, empty, malformed, empty-array, and invalid-only JSON fall back safely
  for (const badPayload of [
    undefined,
    '',
    '   ',
    '{malformed',
    '[]',
    JSON.stringify([{ acf_fc_layout: 'unknown_layout' }]),
  ]) {
    const res = resolveFlexibleLayoutForService({
      id: 4737,
      slug: 'website-design',
      acf: { layout_type: 'flexible', service_sections_json: badPayload },
    });
    assert.equal(res.useFlexible, false);
    assert.equal(res.sections.length, 0);
  }

  // 3. Every legacy layout_type remains unchanged even if service_sections_json exists
  for (const legacyLayout of ['technology', 'digital-marketing', 'branding', 'main', 'web-design', 'mobile-app', undefined]) {
    const res = resolveFlexibleLayoutForService({
      id: 4737,
      slug: 'website-design',
      acf: { layout_type: legacyLayout, service_sections_json: seventeenSectionJson },
    });
    assert.equal(res.useFlexible, false);
    assert.equal(res.sections.length, 0);
  }
});



test('Production routing: app/[slug]/page.tsx uses layout_type flexible branch without hardcoded slug, preserves SEO/schema, and avoids duplicate FAQ JSON-LD', () => {
  const routeSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/[slug]/page.tsx'), 'utf8');
  assert.ok(routeSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(routeSrc.includes('<ServiceSections sections={flexible.sections} />'));
  assert.ok(!routeSrc.includes('website-design'), 'must not hardcode website-design slug');
  assert.ok(!routeSrc.includes('fetchWordPressServiceSectionsById'), 'must not add direct WP fallback fetch');
  assert.ok(routeSrc.includes('export const revalidate = 300;'));
  assert.ok(routeSrc.includes('export async function generateMetadata'));
  assert.ok(routeSrc.includes('buildPageMetadata'));
  // ACF schema is still rendered, now parsed/validated and with its FAQPage rebuilt from the visible FAQs.
  assert.ok(routeSrc.includes('prepareAcfJsonLd(rewriteServiceUrlAliases(acf.schema_json)'));
  assert.ok(routeSrc.includes('withVisibleFaqs(acfSchema, faqItemsFromSections(flexible.sections), pageUrl'));

  const faqSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/Faq.tsx'), 'utf8');
  assert.ok(!faqSrc.includes('application/ld+json'), 'Faq must not emit duplicate JSON-LD script');
});



test('Website Development Phase B: 15-section JSON parses cleanly with exact counts, CTAs, and builder-supported settings', () => {
  const jsonPath = path.resolve(process.cwd(), 'wordpress/content/website-development-service-sections-import.json');
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 15);
  assert.equal(sections.length, 15);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'proof',
      'card_grid',
      'card_grid',
      'media_features',
      'tech_groups',
      'process_steps',
      'location_band',
      'icon_grid',
      'card_grid',
      'media_features',
      'faq',
      'final_cta',
    ],
  );

  // Content counts
  assert.equal(sections[0].layout === 'service_hero' ? sections[0].h1 : '', 'Website Development Company in Kochi for Business Growth');
  assert.equal(sections[2].layout === 'card_grid' ? sections[2].items.length : 0, 5); // Why Choose Grehasoft
  assert.equal(sections[3].layout === 'proof' ? sections[3].points.length : 0, 4); // Experience at a Glance
  assert.equal(sections[4].layout === 'card_grid' ? sections[4].items.length : 0, 10); // Website Development Services
  assert.equal(sections[5].layout === 'card_grid' ? sections[5].items.length : 0, 6); // Digital Platform Solutions
  assert.equal(sections[6].layout === 'media_features' ? sections[6].items.length : 0, 8); // SEO-Ready Development
  assert.equal(sections[7].layout === 'tech_groups' ? sections[7].groups.length : 0, 5); // Technology Stack
  assert.equal(sections[8].layout === 'process_steps' ? sections[8].steps.length : 0, 7); // Development Process
  assert.equal(sections[10].layout === 'icon_grid' ? sections[10].items.length : 0, 10); // Industries
  assert.equal(sections[11].layout === 'card_grid' ? sections[11].items.length : 0, 4); // Project Experience
  assert.equal(sections[12].layout === 'media_features' ? sections[12].items.length : 0, 4); // Redesign & Support
  assert.equal(sections[13].layout === 'faq' ? sections[13].items.length : 0, 14); // FAQs

  // CTA labels & destinations
  assert.deepEqual(sections[0].settings.cta, { label: 'Discuss Your Website Project', href: '/contact-us' });
  assert.deepEqual(sections[3].settings.cta, { label: 'Explore Our Portfolio', href: '/portfolio' });
  assert.deepEqual(sections[11].settings.cta, { label: 'View Website Development Projects', href: '/portfolio' });
  assert.deepEqual(sections[11].settings.ctaSecondary, { label: 'Explore Our Portfolio', href: '/portfolio' });
  assert.deepEqual(sections[14].settings.cta, { label: 'Discuss Your Website Project', href: '/contact-us' });
  assert.deepEqual(sections[14].settings.ctaSecondary, { label: 'View Our Portfolio', href: '/portfolio' });

  // Verify no unsupported section_settings keys or icons relative to builder.js
  const allowedSettingKeys = new Set([
    'section_id',
    'eyebrow',
    'heading',
    'intro',
    'background',
    'variant',
    'cta',
    'cta_secondary',
  ]);
  const builderJs = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/plugins/grehasoft-service-sections-builder/assets/builder.js'),
    'utf8',
  );
  for (const row of rawRows) {
    const settings = (row.section_settings || {}) as Record<string, unknown>;
    for (const key of Object.keys(settings)) {
      assert.ok(allowedSettingKeys.has(key), `Unsupported section_settings key: ${key}`);
    }
    for (const listKey of ['items', 'steps', 'groups', 'points']) {
      const list = row[listKey];
      if (Array.isArray(list)) {
        for (const entry of list as Array<Record<string, unknown>>) {
          if (typeof entry.icon === 'string' && entry.icon) {
            assert.ok(builderJs.includes(`'${entry.icon}'`), `Unsupported builder icon: ${entry.icon}`);
          }
        }
      }
    }
  }

  // Verify TechGroups handles 5 groups cleanly with md:col-span-2 on the 5th card
  if (sections[7].layout === 'tech_groups') {
    const techTree = TechGroups({ headingId: 'wd-tech', section: sections[7] });
    const liNodes = findElementsByType(techTree, 'li');
    assert.ok(
      liNodes.some((node) => typeof (node.props as { className?: string }).className === 'string' && (node.props as { className: string }).className.includes('md:col-span-2')),
      '5th TechGroups card should span 2 columns on md+ desktop'
    );
  }

  // Verify Phase 2 JSON variant updates (Section 05 -> icon, Section 07 -> panel)
  assert.equal(sections[4].layout === 'card_grid' ? sections[4].variant : '', 'icon');
  assert.equal(sections[6].layout === 'media_features' ? sections[6].variant : '', 'panel');
});



test('Phase 1 adaptive layouts: Proof, CardGrid, and ProcessSteps optimize Website Development while keeping Website Design unchanged', () => {
  const wdJson = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-development-service-sections-import.json'),
    'utf8',
  );
  const wdSections = parseServiceSectionsJson(wdJson).sections;
  const wdesSections = adaptSections(websiteDesignSections).sections;

  // 1. Proof: Website Development (1 para + 4 points -> compact stat + inline CTA without oversized right card & 2x2 bottom) vs Website Design (4 paras + 3 points -> 5+4+3 & 3-col)
  const wdProof = wdSections[3];
  const wdesProof = wdesSections[13];
  if (wdProof.layout === 'proof' && wdesProof.layout === 'proof') {
    const wdProofHtml = renderToStaticMarkup(React.createElement(Proof, { headingId: 'wd-p', section: { ...wdProof, settings: { ...wdProof.settings, eyebrow: undefined } } }));
    assert.ok(wdProofHtml.includes('10+'));
    assert.ok(wdProofHtml.includes('Years of Experience'));
    assert.ok(wdProofHtml.includes('Explore Our Portfolio'));
    assert.ok(!wdProofHtml.includes('lucide-folder'), 'Compact Proof header must not render oversized folder CTA card');
    assert.ok(wdProofHtml.includes('xl:grid-cols-2'));

    const wdesProofHtml = renderToStaticMarkup(React.createElement(Proof, { headingId: 'wdes-p', section: { ...wdesProof, settings: { ...wdesProof.settings, eyebrow: undefined } } }));
    assert.ok(wdesProofHtml.includes('xl:col-span-4'));
    assert.ok(wdesProofHtml.includes('xl:col-span-3'));
    assert.ok(wdesProofHtml.includes('xl:grid-cols-3'));
  }

  // 2. CardGrid DarkGlassCards: dense 5 items (WD -> lg:grid-cols-6 3+2 centered) vs concise 5 items (WDes -> xl:grid-cols-5)
  const wdDark = wdSections[2];
  const wdesDark = wdesSections[12];
  if (wdDark.layout === 'card_grid' && wdesDark.layout === 'card_grid') {
    const wdDarkHtml = renderToStaticMarkup(React.createElement(CardGrid, { headingId: 'wd-d', section: { ...wdDark, settings: { ...wdDark.settings, eyebrow: undefined } } }));
    assert.ok(wdDarkHtml.includes('lg:grid-cols-6'));
    assert.ok(wdDarkHtml.includes('lg:col-start-2'));
    assert.ok(wdDarkHtml.includes('lg:col-start-4'));

    const wdesDarkHtml = renderToStaticMarkup(React.createElement(CardGrid, { headingId: 'wdes-d', section: { ...wdesDark, settings: { ...wdesDark.settings, eyebrow: undefined } } }));
    assert.ok(wdesDarkHtml.includes('xl:grid-cols-5'));
    assert.ok(!wdesDarkHtml.includes('lg:grid-cols-6'));
  }

  // 3. CardGrid icon: 10 dense items (WD Services -> 2-col) and 4 items (WD Projects -> 2x2), 3 concise items -> 3-col
  const wdServices = wdSections[4];
  const wdProjects = wdSections[11];
  if (wdServices.layout === 'card_grid' && wdProjects.layout === 'card_grid') {
    const svcHtml = renderToStaticMarkup(React.createElement(CardGrid, { headingId: 'wd-s', section: { ...wdServices, settings: { ...wdServices.settings, eyebrow: undefined } } }));
    assert.ok(svcHtml.includes('md:grid-cols-2'));
    assert.ok(!svcHtml.includes('lg:grid-cols-3'));
    assert.ok(svcHtml.includes('flex items-center gap-3'));
    assert.ok(svcHtml.includes('text-[#1AB728]'));

    const projHtml = renderToStaticMarkup(React.createElement(CardGrid, { headingId: 'wd-pr', section: { ...wdProjects, settings: { ...wdProjects.settings, eyebrow: undefined, cta: undefined, ctaSecondary: undefined } } }));
    assert.ok(projHtml.includes('text-left'));
    assert.ok(!projHtml.includes('text-center'));
    assert.ok(projHtml.includes('xl:whitespace-nowrap'));
    assert.ok(!projHtml.includes('max-w-2xl'));
    assert.ok(projHtml.includes('md:grid-cols-2'));
    assert.ok(!projHtml.includes('lg:grid-cols-3'));
    assert.ok(projHtml.includes('flex items-center gap-3'));
    assert.ok(projHtml.includes('text-[#1AB728]'));

    const projTree = CardGrid({ headingId: 'wd-pr-cta', section: wdProjects });
    const projCtaRow = (projTree.props as { children: React.ReactElement[] }).children[2];
    assert.ok(String((projCtaRow.props as { className?: string }).className).includes('items-center justify-center'));

    const threeColHtml = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'three-c',
        section: {
          layout: 'card_grid',
          variant: 'icon',
          settings: { background: 'white', heading: 'Three' },
          items: [
            { title: 'A', text: 'Short' },
            { title: 'B', text: 'Short' },
            { title: 'C', text: 'Short' },
          ],
        },
      }),
    );
    assert.ok(threeColHtml.includes('lg:grid-cols-3'));
  }

  // 4. ProcessSteps: 7 steps (WD -> lg:grid-cols-8 centered 4+3) vs 8 steps (WDes -> lg:grid-cols-4 unchanged)
  const wdProc = wdSections[8];
  const wdesProc = wdesSections[10];
  if (wdProc.layout === 'process_steps' && wdesProc.layout === 'process_steps') {
    const wdProcHtml = renderToStaticMarkup(React.createElement(ProcessSteps, { headingId: 'wd-ps', section: { ...wdProc, settings: { ...wdProc.settings, eyebrow: undefined } } }));
    assert.ok(wdProcHtml.includes('lg:grid-cols-8'));
    assert.ok(wdProcHtml.includes('lg:col-start-2'));
    assert.ok(wdProcHtml.includes('lg:col-start-6'));

    const wdesProcHtml = renderToStaticMarkup(React.createElement(ProcessSteps, { headingId: 'wdes-ps', section: { ...wdesProc, settings: { ...wdesProc.settings, eyebrow: undefined } } }));
    assert.ok(wdesProcHtml.includes('lg:grid-cols-4'));
    assert.ok(!wdesProcHtml.includes('lg:grid-cols-8'));
  }
});



test('Website Development Phase B: /website-development-new preview fetches post 4750 and stays noindex/nofollow with canonical /website-development', () => {
  const previewSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/website-development-new/page.tsx'), 'utf8');
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('4750'));
  assert.ok(previewSrc.includes('export const revalidate = 300;'));
  assert.ok(previewSrc.includes('index: false'));
  assert.ok(previewSrc.includes('follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/website-development')"));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('ServiceHero global visual rule: no-image heroes align left across variants, while image/visual heroes remain unchanged', () => {
  const collectClasses = (node: React.ReactNode, acc: string[] = []): string => {
    if (!node || typeof node !== 'object') return acc.join(' ');
    if (Array.isArray(node)) {
      node.forEach((c) => collectClasses(c, acc));
      return acc.join(' ');
    }
    const el = node as React.ReactElement<{ className?: string; children?: React.ReactNode }>;
    if (typeof el.props?.className === 'string') acc.push(el.props.className);
    if (el.props?.children) collectClasses(el.props.children, acc);
    return acc.join(' ');
  };

  const baseBreadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: 'Website Development', href: '/website-development' },
  ];
  const baseSettings = {
    background: 'navy' as const,
    cta: { label: 'Discuss Your Website Project', href: '/contact-us' },
  };

  // 1. No-image hero (split-visual) -> left-aligned, 2-line H1 width, no centered classes, no Visual
  const noImageSplit = ServiceHero({
    section: {
      layout: 'service_hero',
      variant: 'split-visual',
      settings: baseSettings,
      breadcrumb: baseBreadcrumb,
      h1: 'Website Development Company in Kochi for Business Growth',
      subtitle: 'Custom, high-performance websites built around your business goals, customers, and long-term growth.',
    },
  });
  const noImageSplitStr = collectClasses(noImageSplit);
  assert.ok(noImageSplitStr.includes('w-full text-left'));
  assert.ok(noImageSplitStr.includes('text-4xl md:text-5xl lg:text-[3.25rem] font-bold leading-[1.06] lg:leading-[1.05] tracking-[-0.035em]'));
  assert.ok(noImageSplitStr.includes('relative grid items-center container-custom'));
  assert.ok(!noImageSplitStr.includes('max-w-[1380px]'));
  assert.ok(noImageSplitStr.includes('text-balance w-full max-w-none'));
  assert.ok(!noImageSplitStr.includes('whitespace-nowrap'));
  assert.ok(!noImageSplitStr.includes('truncate'));
  assert.ok(noImageSplitStr.includes('text-[#1AB728]'));
  assert.ok(!noImageSplitStr.includes('text-center'));
  assert.ok(!noImageSplitStr.includes('justify-center'));
  assert.equal(findElementsByType(noImageSplit, Visual).length, 0);

  // Verify ONLY the current-page breadcrumb span gets Grehasoft green #1AB728
  const breadcrumbSpans = findElementsByType(noImageSplit, 'span').filter(
    (s) => (s.props as Record<string, unknown>)['aria-current'] === 'page',
  );
  assert.equal(breadcrumbSpans.length, 1);
  assert.equal((breadcrumbSpans[0].props as { className?: string }).className, 'text-[#1AB728]');
  assert.equal((breadcrumbSpans[0].props as { children?: string }).children, 'Website Development');

  // 2. No-image hero (even if variant is centred) -> still left-aligned globally
  const noImageCentred = ServiceHero({
    section: {
      layout: 'service_hero',
      variant: 'centred',
      settings: baseSettings,
      breadcrumb: baseBreadcrumb,
      h1: 'Custom Software Development Company in Kochi',
      subtitle: 'Scalable software engineered for business workflows.',
    },
  });
  const noImageCentredStr = collectClasses(noImageCentred);
  assert.ok(noImageCentredStr.includes('w-full text-left'));
  assert.ok(!noImageCentredStr.includes('text-center'));
  assert.ok(!noImageCentredStr.includes('justify-center'));

  // 3. Website Design hero WITHOUT visual -> single-column left-aligned layout with no right-side visual
  const wdesHero = adaptSections(websiteDesignSections).sections[0];
  assert.equal(wdesHero.layout, 'service_hero');
  if (wdesHero.layout === 'service_hero') {
    assert.equal(wdesHero.visual, undefined);
    const wdesTree = ServiceHero({ section: wdesHero });
    const wdesStr = collectClasses(wdesTree);
    assert.ok(wdesStr.includes('w-full text-left'));
    assert.ok(wdesStr.includes('text-balance w-full max-w-none'));
    assert.ok(!wdesStr.includes('xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)]'));
    assert.equal(findElementsByType(wdesTree, Visual).length, 0);

    // 3b. Split-visual hero WITH visual on other service pages -> unchanged 2-column split layout
    const splitVisualTree = ServiceHero({
      section: {
        ...wdesHero,
        visual: { kind: 'illustration', name: 'website-design-hero', label: 'Hero visual' },
      },
    });
    const splitVisualStr = collectClasses(splitVisualTree);
    assert.ok(splitVisualStr.includes('xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)]'));
    assert.ok(splitVisualStr.includes('xl:max-w-[42rem]'));
    assert.equal(findElementsByType(splitVisualTree, Visual).length, 1);
  }

  // 4. Centred hero WITH image visual -> preserves existing centred layout
  const centredWithImage = ServiceHero({
    section: {
      layout: 'service_hero',
      variant: 'centred',
      settings: baseSettings,
      breadcrumb: baseBreadcrumb,
      h1: 'Digital Marketing Services in Kochi',
      subtitle: 'Performance-focused campaigns.',
      visual: { kind: 'image', url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/hero.webp', alt: 'Hero', width: 1200, height: 800 },
    },
  });
  const centredWithImageStr = collectClasses(centredWithImage);
  assert.ok(centredWithImageStr.includes('mx-auto max-w-3xl text-center'));
  assert.ok(centredWithImageStr.includes('justify-center'));
  assert.equal(findElementsByType(centredWithImage, Visual).length, 1);
});



test('Image & illustration refinement: IntroSplit framed card, MediaFeatures no-visual full-width, FinalCta without illustration, FAQ & LocationBand SVGs retained', () => {
  const collectClasses = (node: React.ReactNode, acc: string[] = []): string => {
    if (!node || typeof node !== 'object') return acc.join(' ');
    if (Array.isArray(node)) {
      node.forEach((c) => collectClasses(c, acc));
      return acc.join(' ');
    }
    const el = node as React.ReactElement<{ className?: string; children?: React.ReactNode }>;
    if (typeof el.props?.className === 'string') acc.push(el.props.className);
    if (el.props?.children) collectClasses(el.props.children, acc);
    return acc.join(' ');
  };

  // 1. IntroSplit with uploaded WP image (visual-left) -> global full-width header + dynamic stretch-height framed card
  const introWithImg = IntroSplit({
    headingId: 'intro-img',
    section: {
      layout: 'intro_split',
      variant: 'visual-left',
      settings: { background: 'white', heading: 'Custom Website Development' },
      body: { kind: 'paragraphs', paragraphs: ['Lead paragraph.', 'Second paragraph.'] },
      visual: { kind: 'image', url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/dev.webp', alt: 'Dev', width: 1200, height: 825 },
    },
  });
  const introImgCls = collectClasses(introWithImg);
  assert.ok(introImgCls.includes('text-balance w-full max-w-none'));
  assert.ok(introImgCls.includes('lg:items-stretch'));
  assert.ok(introImgCls.includes('lg:absolute lg:inset-0'));
  assert.ok(introImgCls.includes('rounded-[24px]'));
  assert.ok(!introImgCls.includes('aspect-[16/11]'));
  assert.ok(introImgCls.includes('lg:order-1'));
  assert.ok(introImgCls.includes('lg:order-2'));
  assert.equal(findElementsByType(introWithImg, Visual).length, 1);

  // 2. IntroSplit with NO visual -> editorial 12-col spread, zero Visual
  const introNoImg = IntroSplit({
    headingId: 'intro-none',
    section: {
      layout: 'intro_split',
      variant: 'visual-right',
      settings: { background: 'white', heading: 'No Visual Intro' },
      body: { kind: 'paragraphs', paragraphs: ['Lead paragraph.'] },
    },
  });
  const introNoImgCls = collectClasses(introNoImg);
  assert.ok(introNoImgCls.includes('lg:col-span-5'));
  assert.ok(introNoImgCls.includes('lg:col-span-7'));
  assert.equal(findElementsByType(introNoImg, Visual).length, 0);

  // 3. MediaFeatures (panel, visual-right, visual-left, annotated) with NO visual -> full-width grid, zero Visual
  const sampleItems = [
    { icon: 'Code2', title: 'Item 1', text: 'Desc 1' },
    { icon: 'Globe', title: 'Item 2', text: 'Desc 2' },
    { icon: 'Gauge', title: 'Item 3', text: 'Desc 3' },
    { icon: 'Zap', title: 'Item 4', text: 'Desc 4' },
  ];
  for (const variant of ['panel', 'visual-right', 'visual-left', 'annotated'] as const) {
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: `mf-${variant}`,
        section: {
          layout: 'media_features',
          variant,
          settings: { background: 'tint', heading: `No Visual ${variant}` },
          body: { kind: 'paragraphs', paragraphs: ['Intro copy.'] },
          items: sampleItems,
        },
      }),
    );
    assert.ok(!html.includes('lg:grid-cols-[minmax(0,30fr)'), `${variant} should not render 3-col visual layout without visual`);
    assert.ok(!html.includes('lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)'), `${variant} should not render annotated visual slot without visual`);
    assert.ok(!html.includes('lg:sticky lg:top-28'), `${variant} should not render sticky visual column without visual`);
  }

  // 4. MediaFeatures panel WITH visual (Website Design) -> preserves 3-col visual composition
  const wdesPanel = adaptSections(websiteDesignSections).sections[6];
  assert.equal(wdesPanel.layout, 'media_features');
  if (wdesPanel.layout === 'media_features') {
    const panelHtml = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'wdes-panel',
        section: { ...wdesPanel, settings: { ...wdesPanel.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(panelHtml.includes('lg:grid-cols-[minmax(0,30fr)_minmax(0,40fr)_minmax(0,30fr)]'));
  }

  // 5. FinalCta -> global wide, compact navy card without FinalCtaVisual illustration across all service pages
  for (const ctaCase of [
    { id: 'website-consultation', heading: 'Ready to Build a Website for Your Business?' },
    { id: 'start-your-website-project', heading: "Let's Build a Website Around Your Business" },
    { id: 'plan-your-online-store', heading: 'Build an eCommerce Website Around the Way Your Business Sells' },
  ]) {
    const ctaTree = FinalCta({
      headingId: `${ctaCase.id}-h`,
      section: {
        layout: 'final_cta',
        settings: {
          id: ctaCase.id,
          background: 'navy',
          eyebrow: 'Start Your Project',
          heading: ctaCase.heading,
          intro: 'A successful website starts with the right structure.',
          cta: { label: 'Discuss Your Project', href: '/contact-us' },
          ctaSecondary: { label: 'View Our Portfolio', href: '/portfolio' },
        },
        body: 'Share your business requirements with Grehasoft.',
      },
    });
    const ctaCls = collectClasses(ctaTree);
    assert.ok(ctaCls.includes('py-10 md:py-14'));
    assert.ok(ctaCls.includes('text-balance mx-auto w-full max-w-none'));
    assert.ok(!ctaCls.includes('xl:whitespace-nowrap'));
    assert.ok(!ctaCls.includes('max-w-3xl'));
    assert.ok(!ctaCls.includes('block text-white'));
    assert.ok(!ctaCls.includes('lg:col-span-5'));
  }
  const finalCtaSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/FinalCta.tsx'), 'utf8');
  assert.ok(!finalCtaSrc.includes('FinalCtaVisual'));
  assert.ok(!finalCtaSrc.includes('start-your-website-project'));

  // 6. FAQ & LocationBand SVGs remain untouched
  const faqSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/Faq.tsx'), 'utf8');
  const locSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/LocationBand.tsx'), 'utf8');
  assert.ok(faqSrc.includes('FaqIllustration'));
  assert.ok(locSrc.includes('KeralaReachMap'));
});



test('Section 07 SEO-Ready Panel redesign: 8-item panel omits center visual, uses balanced 2-col animated grid, 6-item uses 3-col, Website Design 5-item panel unchanged', () => {
  const wdJson = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-development-service-sections-import.json'),
    'utf8',
  );
  const wdSeo = parseServiceSectionsJson(wdJson).sections[6];
  assert.equal(wdSeo.layout, 'media_features');
  if (wdSeo.layout === 'media_features') {
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'wd-seo-h',
        section: { ...wdSeo, settings: { ...wdSeo.settings, eyebrow: undefined } },
      }),
    );
    // Center visual must be completely absent even though JSON still carries visual
    assert.ok(!html.includes('lg:grid-cols-[minmax(0,30fr)'));
    assert.ok(!html.includes('Diagram of a website page hierarchy'));
    // Balanced 2-column grid for 8 items (4x2 desktop/tablet, 1-col mobile)
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(html.includes('lg:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
    // All 8 SEO item titles preserved
    for (const item of wdSeo.items) {
      assert.ok(html.includes(item.title), `Missing SEO card title: ${item.title}`);
    }
  }

  // 6-item image-free panel uses 3-column desktop grid
  const sixHtml = renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      headingId: 'mf-six',
      section: {
        layout: 'media_features',
        variant: 'panel',
        settings: { background: 'tint', heading: 'Six Features' },
        items: Array.from({ length: 6 }, (_, i) => ({ icon: 'Check', title: `Feature ${i + 1}`, text: `Detail ${i + 1}` })),
      },
    }),
  );
  assert.ok(sixHtml.includes('lg:grid-cols-3'));

  // AnimatedFeatureGrid respects prefers-reduced-motion and uses motion/react
  const animSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/service-sections/sections/AnimatedFeatureGrid.tsx'),
    'utf8',
  );
  assert.ok(animSrc.includes('useReducedMotion'));
  assert.ok(animSrc.includes('whileInView'));
});



test('WordPress Development Phase 2: 15-section import JSON parses cleanly with exact order, counts, CTAs, Proof empty-points safety, and no staging/invented URLs', () => {
  const rawText = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/wordpress-development-service-sections-import.json'),
    'utf8',
  );

  // Must be an unwrapped JSON array with no legacy Hostinger staging URLs
  const rawArr = JSON.parse(rawText);
  assert.ok(Array.isArray(rawArr), 'Import JSON must be an unwrapped JSON array');
  assert.ok(!rawText.includes('hostingersite.com'), 'Must not contain legacy Hostinger staging URLs');

  const { sections, issues } = parseServiceSectionsJson(rawText);
  assert.deepEqual(issues, [], `Unexpected parse issues: ${issues.join('; ')}`);
  assert.equal(sections.length, 15, 'WordPress Development must have exactly 15 sections');

  // Exact layout order
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'text_band',
      'text_band',
      'card_grid',
      'text_band',
      'location_band',
      'icon_grid',
      'tech_groups',
      'process_steps',
      'proof',
      'card_grid',
      'text_band',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero (no visual, exact H1 & 3-item breadcrumb)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'WordPress Development Company in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.breadcrumb.length, 3);
    assert.equal(hero.breadcrumb[2].label, 'WordPress Development');
  }

  // Section 02: Intro Split uses only verified WP Media ID 5342 URL (no invented external URLs)
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.settings.heading, 'Custom WordPress Web Development Services in Kochi');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/wordpress_website.webp');
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
    }
  }
  const externalUrls = rawText.match(/https?:\/\/[^"\s]+/g) || [];
  assert.deepEqual(externalUrls, ['https://cms.grehasoft.com/wp-content/uploads/2026/06/wordpress_website.webp']);

  // Sections 03 & 04: rendered side-by-side in a single compact two-column band by ServiceSections
  const pairedTree = ServiceSections({
    sections: [
      { ...sections[2], settings: { ...sections[2].settings, eyebrow: undefined } },
      { ...sections[3], settings: { ...sections[3].settings, eyebrow: undefined } },
    ],
  });
  const pairedHtml = renderToStaticMarkup(pairedTree);
  assert.ok(pairedHtml.includes('lg:grid-cols-2 lg:items-stretch'));
  assert.ok(pairedHtml.includes('lg:flex-1'));
  assert.ok(pairedHtml.includes('Custom WordPress Website Development'));
  assert.ok(pairedHtml.includes('SEO-Friendly WordPress Development'));
  assert.equal((pairedHtml.match(/<section/g) || []).length, 1);

  // Section 05: 8 WordPress Development Service cards (full-width unwrapped heading)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.settings.heading, 'WordPress Development Services');
    assert.equal(services.items.length, 8);
    const svcHtml = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'wp-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(svcHtml.includes('text-balance w-full max-w-none'));
    assert.ok(!svcHtml.includes('lg:col-span-6'));
  }

  // Section 06: Why Businesses Use WordPress -> full-width heading + 2-column paragraphs without card chrome
  const whyWp = sections[5];
  assert.equal(whyWp.layout, 'text_band');
  if (whyWp.layout === 'text_band') {
    const whyWpHtml = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'wp-why-h',
        section: { ...whyWp, settings: { ...whyWp.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(whyWpHtml.includes('text-balance w-full max-w-none'));
    assert.ok(whyWpHtml.includes('md:grid-cols-2'));
    assert.ok(!whyWpHtml.includes('max-w-3xl'));
  }

  // Section 08: 8 Industry cards (4-col, left-aligned full-width heading + horizontal icon/#1AB728 heading cards)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.variant, '4-col');
    assert.equal(industries.settings.heading, 'WordPress Websites for Different Industries');
    assert.equal(industries.items.length, 8);
    const indHtml = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'wp-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(indHtml.includes('text-left'));
    assert.ok(!indHtml.includes('text-center'));
    assert.ok(indHtml.includes('text-balance w-full max-w-none'));
    assert.ok(indHtml.includes('lg:grid-cols-4'));
    assert.ok(indHtml.includes('flex items-center gap-3'));
    assert.ok(indHtml.includes('text-[#1AB728]'));
  }

  // Section 09: 4 Tech Groups & 22 chips total (left-aligned full-width heading & intro)
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.settings.heading, 'WordPress Technologies & Integrations');
    assert.equal(tech.groups.length, 4);
    const totalChips = tech.groups.reduce((sum, g) => sum + g.chips.length, 0);
    assert.equal(totalChips, 22);
    const techHtml = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'wp-tech-h',
        section: { ...tech, settings: { ...tech.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(techHtml.includes('text-left'));
    assert.ok(!techHtml.includes('text-center'));
    assert.ok(techHtml.includes('text-balance w-full max-w-none'));
  }

  // Section 10: 7 Process Steps (stepper, full-width left-aligned header, internal titles only without floating badges)
  const processSection = sections[9];
  assert.equal(processSection.layout, 'process_steps');
  if (processSection.layout === 'process_steps') {
    assert.equal(processSection.variant, 'stepper');
    assert.equal(processSection.settings.heading, 'How WordPress Website Development Works');
    assert.equal(processSection.steps.length, 7);
    const procHtml = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'wp-proc-h',
        section: { ...processSection, settings: { ...processSection.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(procHtml.includes('text-left'));
    assert.ok(procHtml.includes('text-balance w-full max-w-none'));
    assert.ok(!procHtml.includes('-top-3.5'));
    assert.ok(procHtml.includes('01 — Discovery &amp; Planning'));
  }

  // Section 11: Proof with 10+ stat and empty points renders cleanly without bottom grid
  const proof = sections[10];
  assert.equal(proof.layout, 'proof');
  if (proof.layout === 'proof') {
    assert.equal(proof.settings.heading, 'Experienced WordPress Development Team');
    assert.equal(proof.statValue, '10+');
    assert.equal(proof.statLabel, 'Years of Experience');
    assert.deepEqual(proof.points, []);
    const proofHtml = renderToStaticMarkup(
      React.createElement(Proof, {
        headingId: 'wp-proof-h',
        section: { ...proof, settings: { ...proof.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(!proofHtml.includes('Years of Experience'));
    assert.ok(proofHtml.includes('lg:items-stretch'));
    assert.ok(proofHtml.includes('text-balance w-full max-w-none'));
    assert.ok(!proofHtml.includes('<ul'));
  }

  // Section 12: 3 Real Project cards + /portfolio CTA (single-line desktop heading, left intro below, 3-col horizontal icon/#1AB728 cards)
  const projects = sections[11];
  assert.equal(projects.layout, 'card_grid');
  if (projects.layout === 'card_grid') {
    assert.equal(projects.settings.heading, 'WordPress Websites Developed for Different Business Requirements');
    assert.equal(projects.items.length, 3);
    assert.equal(projects.settings.cta?.label, 'View WordPress Projects');
    assert.equal(projects.settings.cta?.href, '/portfolio');
    const wpProjHtml = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'wp-proj-h',
        section: { ...projects, settings: { ...projects.settings, eyebrow: undefined, cta: undefined } },
      }),
    );
    assert.ok(wpProjHtml.includes('text-left'));
    assert.ok(wpProjHtml.includes('text-balance w-full max-w-none'));
    assert.ok(wpProjHtml.includes('xl:!text-[2.1rem]'));
    assert.ok(wpProjHtml.includes('lg:grid-cols-3'));
    assert.ok(wpProjHtml.includes('flex items-center gap-3'));
    assert.ok(wpProjHtml.includes('text-[#1AB728]'));
  }

  // Section 13: What a Well-Structured WordPress Website Should Deliver (full-width single-line heading + 2-col editorial paragraphs, no card wrapper)
  const businessValue = sections[12];
  assert.equal(businessValue.layout, 'text_band');
  if (businessValue.layout === 'text_band') {
    assert.equal(businessValue.settings.id, 'wordpress-business-value');
    assert.equal(businessValue.settings.heading, 'What a Well-Structured WordPress Website Should Deliver');
    assert.equal(businessValue.body.kind, 'paragraphs');
    if (businessValue.body.kind === 'paragraphs') {
      assert.equal(businessValue.body.paragraphs.length, 2);
    }
    const bvHtml = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'wp-bv-h',
        section: { ...businessValue, settings: { ...businessValue.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(bvHtml.includes('text-balance w-full max-w-none'));
    assert.ok(bvHtml.includes('xl:!text-[2.25rem]'));
    assert.ok(bvHtml.includes('md:grid-cols-2'));
    assert.ok(!bvHtml.includes('rounded-[22px]'));
    assert.ok(!bvHtml.includes('lg:col-span-7'));
    assert.ok(bvHtml.includes('A WordPress website should make it easy for visitors'));
    assert.ok(bvHtml.includes('The website should also remain manageable after launch.'));
  }

  // Section 14: 11 FAQs with includeInSchema=false
  const faq = sections[13];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.heading, 'Frequently Asked Questions About WordPress Development');
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 15: Final CTA with Get Started -> /contact-us
  const finalCta = sections[14];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, "Let's Build Your WordPress Website");
    assert.equal(finalCta.settings.cta?.label, 'Get Started');
    assert.equal(finalCta.settings.cta?.href, '/contact-us');
  }
});



test('WordPress Development Phase 2: /wordpress-development-new preview targets post 5333 and stays noindex/nofollow with canonical /wordpress-development', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/wordpress-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('WORDPRESS_DEVELOPMENT_SERVICE_ID = 5333'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("canonical: absoluteUrl('/wordpress-development')"));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('eCommerce Development Phase 3: 12-section import JSON parses cleanly with exact order, counts, HTML lists, 14 verbatim FAQs, CTAs, and no staging/invented URLs', () => {
  const rawText = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/ecommerce-development-service-sections-import.json'),
    'utf8',
  );

  const rawArr = JSON.parse(rawText);
  assert.ok(Array.isArray(rawArr), 'eCommerce import JSON must be an unwrapped JSON array');
  assert.ok(!rawText.includes('hostingersite.com'), 'Must not contain legacy Hostinger staging URLs');

  const { sections, issues } = parseServiceSectionsJson(rawText);
  assert.deepEqual(issues, [], `Unexpected parse issues: ${issues.join('; ')}`);
  assert.equal(sections.length, 12, 'eCommerce Development must have exactly 12 sections');

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'media_features',
      'card_grid',
      'card_grid',
      'icon_grid',
      'media_features',
      'process_steps',
      'tech_groups',
      'media_features',
      'faq',
      'final_cta',
    ],
  );

  // Only verified WP Media ID 5344 URL is allowed as an external URL
  const externalUrls = rawText.match(/https?:\/\/[^"\s]+/g) || [];
  assert.deepEqual(externalUrls, ['https://cms.grehasoft.com/wp-content/uploads/2026/06/ecommerce.webp']);

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'eCommerce Website Development Company in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.breadcrumb.length, 3);
    assert.equal(hero.breadcrumb[2].label, 'eCommerce Development');
  }

  // Section 02: IntroSplit with 10-item HTML list & Media ID 5344 (compact 2-col checklist presentation)
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.settings.heading, 'Custom eCommerce Development in Kochi for Real Business Operations');
    assert.equal(intro.body.kind, 'html');
    if (intro.body.kind === 'html') {
      const liCount = (intro.body.html.match(/<li>/g) || []).length;
      assert.equal(liCount, 10);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/ecommerce.webp');
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
    }
    const introTree = IntroSplit({ headingId: 'ec-intro-h', section: intro });
    const introStr = JSON.stringify(introTree);
    assert.ok(introStr.includes('text-balance w-full max-w-none'));
    assert.ok(introStr.includes('lg:items-stretch'));
    assert.ok(introStr.includes('lg:absolute lg:inset-0'));
    assert.ok(!introStr.includes('aspect-[16/11]'));
    assert.ok(introStr.includes('sm:[&_ul]:grid-cols-2'));
    assert.ok(introStr.includes('[&_li]:before:bg-[#1AB728]'));
  }

  // Section 03: Shopping Experience (6 items, image-free panel -> 3x2 grid)
  const shopping = sections[2];
  assert.equal(shopping.layout, 'media_features');
  if (shopping.layout === 'media_features') {
    assert.equal(shopping.variant, 'panel');
    assert.equal(shopping.visual, undefined);
    assert.equal(shopping.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'ec-shop-h',
        section: { ...shopping, settings: { ...shopping.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 04: eCommerce Solutions (8 items, icon grid -> 4x2)
  const solutions = sections[3];
  assert.equal(solutions.layout, 'card_grid');
  if (solutions.layout === 'card_grid') {
    assert.equal(solutions.variant, 'icon');
    assert.equal(solutions.items.length, 8);
  }

  // Section 05: Performance, Scale & Flexibility (5 items, dark)
  const perf = sections[4];
  assert.equal(perf.layout, 'card_grid');
  if (perf.layout === 'card_grid') {
    assert.equal(perf.variant, 'dark');
    assert.equal(perf.items.length, 5);
  }

  // Section 06: Industry-Specific Commerce (7 items, index)
  const industries = sections[5];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.variant, 'index');
    assert.equal(industries.items.length, 7);
  }

  // Section 07: SEO-Ready Architecture (8 items, image-free panel -> 4x2)
  const seoSec = sections[6];
  assert.equal(seoSec.layout, 'media_features');
  if (seoSec.layout === 'media_features') {
    assert.equal(seoSec.variant, 'panel');
    assert.equal(seoSec.visual, undefined);
    assert.equal(seoSec.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'ec-seo-h',
        section: { ...seoSec, settings: { ...seoSec.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-[minmax(0,30fr)'));
  }

  // Section 08: Development Process (7 steps, stepper)
  const proc = sections[7];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
  }

  // Section 09: Technology Stack (5 groups, 20 chips total)
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    const totalChips = tech.groups.reduce((sum, g) => sum + g.chips.length, 0);
    assert.equal(totalChips, 20);
  }

  // Section 10: Real Project Experience (combined intro + 9 HTML bullets in 3-col grid + H3 + 5 pillars with centered 5th card)
  const realProj = sections[9];
  assert.equal(realProj.layout, 'media_features');
  if (realProj.layout === 'media_features') {
    assert.equal(realProj.variant, 'panel');
    assert.equal(realProj.visual, undefined);
    assert.equal(realProj.items.length, 5);
    assert.equal(realProj.body?.kind, 'html');
    if (realProj.body?.kind === 'html') {
      assert.equal((realProj.body.html.match(/<li>/g) || []).length, 9);
      assert.ok(realProj.body.html.includes('<h3>See How eCommerce Projects Are Built</h3>'));
    }
    const projHtml = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'ec-real-proj-h',
        section: { ...realProj, settings: { ...realProj.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(!projHtml.includes('xl:whitespace-nowrap'));
    assert.ok(projHtml.includes('text-balance w-full max-w-none'));
    assert.ok(projHtml.includes('lg:[&amp;_ul]:grid-cols-3'));
    assert.ok(projHtml.includes('sm:[&amp;_ul]:grid-cols-2'));
    assert.ok(
      projHtml.includes(
        '<p>Where project details can be publicly shared, each case study can highlight. Real project details provide a clearer view of how Grehasoft approaches eCommerce development in practice.</p>',
      ),
    );
    assert.ok(projHtml.includes('md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.625rem)]'));
  }

  // Section 11: 14 verbatim FAQs including both Q10 & Q14, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 14);
    assert.equal(faq.items[9].question, 'Can you redesign or migrate an existing eCommerce website?');
    assert.equal(faq.items[13].question, 'Can you migrate an existing eCommerce website?');
    assert.equal(faq.includeInSchema, false);
  }

  // Section 12: Final CTA with both CTAs
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Build an eCommerce Website Around the Way Your Business Sells');
    assert.equal(finalCta.settings.cta?.label, 'Discuss Your eCommerce Project');
    assert.equal(finalCta.settings.cta?.href, '/contact-us');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'View Our Projects');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/portfolio');
  }
});



test('eCommerce Development Phase 3: /ecommerce-development-new preview targets post 5343 and stays noindex/nofollow with canonical /ecommerce-development', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/ecommerce-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('ECOMMERCE_DEVELOPMENT_SERVICE_ID = 5343'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("canonical: absoluteUrl('/ecommerce-development')"));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('Static HTML Website Development: 10-section import JSON parses cleanly with exact order, counts, SEO disclaimer, vertical 6-step process, 9 FAQs, CTAs, and no staging/invented URLs', () => {
  const rawText = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/static-html-websites-service-sections-import.json'),
    'utf8',
  );

  const rawArr = JSON.parse(rawText);
  assert.ok(Array.isArray(rawArr), 'Static HTML import JSON must be an unwrapped JSON array');
  assert.ok(!rawText.includes('hostingersite.com'), 'Must not contain legacy Hostinger staging URLs');

  const { sections, issues } = parseServiceSectionsJson(rawText);
  assert.deepEqual(issues, [], `Unexpected parse issues: ${issues.join('; ')}`);
  assert.equal(sections.length, 10, 'Static HTML Website Development must have exactly 10 sections');

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'media_features',
      'card_grid',
      'process_steps',
      'card_grid',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Only verified WP Media ID 5341 URL is allowed as an external URL
  const externalUrls = rawText.match(/https?:\/\/[^"\s]+/g) || [];
  assert.deepEqual(externalUrls, ['https://cms.grehasoft.com/wp-content/uploads/2026/06/static_html.webp']);

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Static HTML Website Development in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.breadcrumb.length, 3);
    assert.equal(hero.breadcrumb[2].label, 'Static HTML Website Development');
  }

  // Section 02: IntroSplit with verified Media ID 5341
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/static_html.webp');
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
    }
  }

  // Section 03: 4 items (card_grid, icon)
  const whyStatic = sections[2];
  assert.equal(whyStatic.layout, 'card_grid');
  if (whyStatic.layout === 'card_grid') {
    assert.equal(whyStatic.variant, 'icon');
    assert.equal(whyStatic.items.length, 4);
  }

  // Section 04: 6 services (media_features, panel, no visual)
  const services = sections[3];
  assert.equal(services.layout, 'media_features');
  if (services.layout === 'media_features') {
    assert.equal(services.variant, 'panel');
    assert.equal(services.visual, undefined);
    assert.equal(services.items.length, 6);
  }

  // Section 05: 5 SEO items (card_grid, dark) + closing disclaimer retained verbatim, compact left-aligned header + inline-icon green-heading cards
  const seoSec = sections[4];
  assert.equal(seoSec.layout, 'card_grid');
  if (seoSec.layout === 'card_grid') {
    assert.equal(seoSec.variant, 'dark');
    assert.equal(seoSec.items.length, 5);
    assert.ok(
      seoSec.settings.intro?.includes(
        'These foundations support search engine understanding, but no development approach can guarantee indexing or specific rankings.',
      ),
    );
    const seoHtml = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'static-seo-h',
        section: { ...seoSec, settings: { ...seoSec.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(seoHtml.includes('text-balance w-full max-w-none'));
    assert.ok(!seoHtml.includes('lg:border-l'));
    assert.ok(seoHtml.includes('flex items-center gap-3'));
    assert.ok(seoHtml.includes('text-[#1AB728]'));
    assert.ok(seoHtml.includes('!py-10 md:!py-14'));
  }

  // Section 06: 6 steps (process_steps, vertical -> 2-col x 3-row grid, left-aligned header, no timeline line)
  const proc = sections[5];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'vertical');
    assert.equal(proc.steps.length, 6);
    const procHtml = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'static-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(procHtml.includes('text-balance w-full max-w-none'));
    assert.ok(!procHtml.includes('lg:border-l'));
    assert.ok(procHtml.includes('grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'));
    assert.ok(!procHtml.includes('top-[64px] -bottom-6'));
    assert.ok(procHtml.includes('1. Requirement Analysis'));
    assert.ok(procHtml.includes('6. Deployment and Handover'));
    assert.ok(procHtml.includes('bg-[#EEFCF1]'));
  }

  // Section 07: 3 technology prose cards (card_grid, icon -> left-aligned header + 3-col inline-icon #1AB728 cards)
  const tech = sections[6];
  assert.equal(tech.layout, 'card_grid');
  if (tech.layout === 'card_grid') {
    assert.equal(tech.variant, 'icon');
    assert.equal(tech.items.length, 3);
    const techHtml = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'static-tech-h',
        section: { ...tech, settings: { ...tech.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(techHtml.includes('text-balance w-full max-w-none'));
    assert.ok(techHtml.includes('text-left'));
    assert.ok(techHtml.includes('lg:grid-cols-3'));
    assert.ok(techHtml.includes('flex items-center gap-3'));
    assert.ok(techHtml.includes('text-[#1AB728]'));
    assert.ok(techHtml.includes('HTML5, CSS and JavaScript'));
    assert.ok(techHtml.includes('Front-End Frameworks and Static-Site Generation'));
    assert.ok(techHtml.includes('Hosting, Deployment and Asset Delivery'));
  }

  // Section 08: 6 business categories (icon_grid, index -> left-aligned top header + 3-col x 2-row inline-icon #1AB728 cards)
  const biz = sections[7];
  assert.equal(biz.layout, 'icon_grid');
  if (biz.layout === 'icon_grid') {
    assert.equal(biz.variant, 'index');
    assert.equal(biz.items.length, 6);
    const bizHtml = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'static-biz-h',
        section: { ...biz, settings: { ...biz.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(bizHtml.includes('text-balance w-full max-w-none'));
    assert.ok(bizHtml.includes('text-left'));
    assert.ok(!bizHtml.includes('lg:sticky'));
    assert.ok(bizHtml.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
    assert.ok(bizHtml.includes('flex items-center gap-3'));
    assert.ok(bizHtml.includes('text-[#1AB728]'));
    assert.ok(bizHtml.includes('IT and Professional Services'));
    assert.ok(bizHtml.includes('Hospitality and Local Service Businesses'));
  }

  // Section 09: 9 FAQs, includeInSchema=false
  const faq = sections[8];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 9);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 10: Final CTA with both CTAs -> /contact-us
  const finalCta = sections[9];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Plan Your Static Website with Grehasoft');
    assert.equal(finalCta.settings.cta?.label, 'Request a Website Quote');
    assert.equal(finalCta.settings.cta?.href, '/contact-us');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Contact Grehasoft');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/contact-us');
  }
});



test('Static HTML Website Development: /static-html-websites-new preview targets post 5332 and stays noindex/nofollow with canonical /static-html-websites', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/static-html-websites-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('STATIC_HTML_WEBSITES_SERVICE_ID = 5332'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("canonical: absoluteUrl('/static-html-websites')"));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('SEO Service Page: 14-section import JSON parses cleanly in exact source order with Section 2 bullets+pillars, Section 3 6 bullets+3 paragraphs, Media ID 5702, 10+ Years proof, 1-paragraph Case Studies, 12 FAQs, and WhatsApp CTA', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/seo-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');
  assert.ok(!raw.includes('#1 Google Ranking'), 'must not include unverified #1 ranking claims');
  assert.ok(!raw.includes('rafal.jpg'), 'must not include unverified legacy case study images');
  assert.ok(
    !raw.includes('Show how these three (SEO + AEO + GEO) work together for maximum leads.'),
    'must exclude editorial instruction from visible copy',
  );

  const rawRows = JSON.parse(raw) as Array<Record<string, unknown>>;
  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 14);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'why-choose-grehasoft-seo',
      'seo-services-business-growth',
      'seo-approach-different',
      'seo-experience-results',
      'seo-case-studies',
      'seo-core-services',
      'why-seo-matters-kochi',
      'local-seo-kochi-kerala',
      'seo-strategy',
      'seo-process',
      'seo-industries',
      'seo-faq',
      'start-seo-strategy',
    ],
  );
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'card_grid',
      'intro_split',
      'text_band',
      'proof',
      'text_band',
      'card_grid',
      'text_band',
      'media_features',
      'card_grid',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Professional SEO Company in Kochi, Kerala for Organic Growth');
    assert.equal(
      hero.subtitle,
      'Dominate Google & AI search with Kochi’s top SEO experts – grow your business with professional SEO, AEO & GEO.',
    );
    assert.equal(hero.settings.cta?.label, 'Get a Free SEO Audit');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'Explore Our Services');
    assert.equal(hero.settings.ctaSecondary?.href, '/services');
  }

  // Section 02: Why Choose Grehasoft (3 bullets + 6 titled pillars + closing note)
  const whyChoose = sections[1];
  assert.equal(whyChoose.layout, 'card_grid');
  if (whyChoose.layout === 'card_grid') {
    assert.equal(whyChoose.items.length, 6);
    assert.ok(whyChoose.note?.includes('Whether you\'re a startup, SME, or established enterprise'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'seo-why-h',
        section: { ...whyChoose, settings: { ...whyChoose.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('Full-stack capability'));
    assert.ok(html.includes('Future-ready approach'));
    assert.ok(html.includes('Transparent reporting'));
    assert.ok(html.includes('Whether you&#x27;re a startup, SME, or established enterprise'));
  }

  // Section 03: Intro Split with Media ID 5702, JSON-only alt, 6 service bullets + 3 prose paragraphs
  const intro = sections[2];
  const rawVisual = rawRows[2].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5702);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'html');
    if (intro.body.kind === 'html') {
      assert.equal((intro.body.html.match(/<li>/g) || []).length, 6);
      assert.ok(intro.body.html.includes('Answer Engine Optimisation (AEO)'));
      assert.ok(intro.body.html.includes('Geo-Targeted Marketing (GEO)'));
      assert.ok(intro.body.html.includes('We connect your services, audience, search queries'));
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/seo-services-2.webp');
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 05: Proof with 10+ Years SEO Experience and all 3 paragraphs
  const proof = sections[4];
  assert.equal(proof.layout, 'proof');
  if (proof.layout === 'proof') {
    assert.equal(proof.statValue, '10+ Years');
    assert.equal(proof.statLabel, 'SEO Experience');
    assert.equal(proof.body.kind, 'paragraphs');
    if (proof.body.kind === 'paragraphs') assert.equal(proof.body.paragraphs.length, 3);
  }

  // Section 06: Case Studies (1 approved introductory paragraph only)
  const caseStudies = sections[5];
  assert.equal(caseStudies.layout, 'text_band');
  if (caseStudies.layout === 'text_band') {
    assert.equal(caseStudies.body.kind, 'paragraphs');
    if (caseStudies.body.kind === 'paragraphs') {
      assert.equal(caseStudies.body.paragraphs.length, 1);
      assert.ok(caseStudies.body.paragraphs[0].includes('Where verified data is available'));
    }
  }

  // Section 07: Core SEO Services (9 items -> 3x3 grid)
  const coreServices = sections[6];
  assert.equal(coreServices.layout, 'card_grid');
  if (coreServices.layout === 'card_grid') {
    assert.equal(coreServices.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'seo-core-h',
        section: { ...coreServices, settings: { ...coreServices.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 09: Local SEO (2 paragraphs + 4 feature items)
  const localSeo = sections[8];
  assert.equal(localSeo.layout, 'media_features');
  if (localSeo.layout === 'media_features') {
    assert.equal(localSeo.items.length, 4);
    assert.equal(localSeo.body?.kind, 'paragraphs');
    if (localSeo.body?.kind === 'paragraphs') assert.equal(localSeo.body.paragraphs.length, 2);
  }

  // Section 10: SEO Strategy (7 dark cards -> 4+3)
  const strategy = sections[9];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
  }

  // Section 11: SEO Process (7 numbered steps -> 4+3 stepper, no floating badges)
  const proc = sections[10];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'seo-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 12: Industries (9 items -> 3x3)
  const industries = sections[11];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 9);
  }

  // Section 13: 12 FAQs, includeInSchema=false
  const faq = sections[12];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 14: Final CTA with external WhatsApp link + /services
  const finalCta = sections[13];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.cta?.label, 'Get a Free SEO Audit');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Explore Our Services');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/services');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('SEO Service Page: /seo-new preview targets post 4788, stays noindex/nofollow with canonical /seo, and emits approved WebPage+Service+BreadcrumbList JSON-LD', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/seo-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SEO_SERVICE_ID = 4788'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/seo')"));
  assert.ok(previewSrc.includes('SEO Company in Kochi, Kerala | Professional SEO Services | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'State', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'BusinessAudience'"));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('Facebook Ads Service Page: 12-section import JSON parses cleanly with exact counts, disclaimers, WhatsApp CTA, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/facebook-ads-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');
  assert.ok(!raw.includes('Suggested proof elements'), 'must not publish editorial notes');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 12);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'media_features',
      'card_grid',
      'process_steps',
      'icon_grid',
      'media_features',
      'proof',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Facebook Ads Agency in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.label, 'Start Your Meta Ads Campaign');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'Contact Grehasoft');
    assert.equal(hero.settings.ctaSecondary?.href, '/contact-us');
  }

  // Section 02: IntroSplit with Media ID 5775
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/facebook-marketing.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
    }
  }

  // Section 03: 7 Core Services cards with green headings
  const core = sections[2];
  assert.equal(core.layout, 'card_grid');
  if (core.layout === 'card_grid') {
    assert.equal(core.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'fb-core-h',
        section: { ...core, settings: { ...core.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('flex items-center gap-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 04: 5 Ad Strategy dark cards -> balanced 3+2 centered (lg:grid-cols-6)
  const strategy = sections[3];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'fb-strat-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-balance w-full max-w-none'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 05: 4 Local & Global Reach pillars (panel)
  const reach = sections[4];
  assert.equal(reach.layout, 'media_features');
  if (reach.layout === 'media_features') {
    assert.equal(reach.variant, 'panel');
    assert.equal(reach.items.length, 4);
  }

  // Section 06: 6 Goal-Focused Campaign cards (3x2)
  const goals = sections[5];
  assert.equal(goals.layout, 'card_grid');
  if (goals.layout === 'card_grid') {
    assert.equal(goals.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'fb-goals-h',
        section: { ...goals, settings: { ...goals.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 07: 7 Campaign Workflow steps (4+3 centered, no floating badges)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'fb-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
    assert.ok(html.includes('01 — Business &amp; Audience Analysis'));
    assert.ok(html.includes('07 — Reporting &amp; Insights'));
  }

  // Section 08: 10 Industries (compact horizontal icon cards with green headings)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'fb-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('flex items-center gap-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 09: 5 Performance KPIs (compare) with verbatim disclaimer
  const perf = sections[8];
  assert.equal(perf.layout, 'media_features');
  if (perf.layout === 'media_features') {
    assert.equal(perf.variant, 'compare');
    assert.equal(perf.items.length, 5);
    assert.equal(perf.body?.kind, 'paragraphs');
    if (perf.body?.kind === 'paragraphs') {
      assert.ok(
        perf.body.paragraphs.includes(
          'Lead volume alone does not determine business performance. Lead quality, response time, follow-up and the wider sales journey also influence final outcomes.',
        ),
      );
    }
  }

  // Section 10: 10+ Years Proof section (clean 2 paragraphs, no checklist points)
  const proof = sections[9];
  assert.equal(proof.layout, 'proof');
  if (proof.layout === 'proof') {
    assert.equal(proof.settings.heading, '10+ Years of Digital Marketing Experience');
    assert.deepEqual(proof.points, []);
    const html = renderToStaticMarkup(
      React.createElement(Proof, {
        headingId: 'fb-proof-h',
        section: { ...proof, settings: { ...proof.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:items-stretch'));
    assert.ok(!html.includes('<ul'));
  }

  // Section 11: 11 FAQs, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 12: Final CTA with WhatsApp primary + /contact-us secondary
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.cta?.label, 'Start Your Meta Ads Campaign');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Contact Grehasoft');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/contact-us');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('Facebook Ads Service Page: /facebook-new preview targets post 5016 and stays noindex/nofollow with canonical /facebook', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/facebook-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('FACEBOOK_ADS_SERVICE_ID = 5016'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("canonical: absoluteUrl('/facebook')"));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('Instagram Marketing Service Page: 13-section import JSON parses cleanly with exact order, counts, FAQs before Final CTA, WhatsApp CTA, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/instagram-marketing-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 13);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'media_features',
      'card_grid',
      'media_features',
      'card_grid',
      'process_steps',
      'process_steps',
      'icon_grid',
      'proof',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Instagram Marketing Agency in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.label, 'Start Your Instagram Marketing Plan');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'Talk to Grehasoft');
    assert.equal(hero.settings.ctaSecondary?.href, '/contact-us');
  }

  // Section 02: IntroSplit with Media ID 5480
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/instagram.webp');
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
    }
  }

  // Section 03: Strategy First (5 dark cards -> balanced 3+2 centered lg:grid-cols-6)
  const stratFirst = sections[2];
  assert.equal(stratFirst.layout, 'card_grid');
  if (stratFirst.layout === 'card_grid') {
    assert.equal(stratFirst.variant, 'dark');
    assert.equal(stratFirst.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ig-sf-h',
        section: { ...stratFirst, settings: { ...stratFirst.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 04: Instagram Advertising (6 items, panel)
  const ads = sections[3];
  assert.equal(ads.layout, 'media_features');
  if (ads.layout === 'media_features') {
    assert.equal(ads.variant, 'panel');
    assert.equal(ads.items.length, 6);
  }

  // Section 05: Instagram Solutions (9 items -> 3x3 green-heading cards)
  const solutions = sections[4];
  assert.equal(solutions.layout, 'card_grid');
  if (solutions.layout === 'card_grid') {
    assert.equal(solutions.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ig-sol-h',
        section: { ...solutions, settings: { ...solutions.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 06: Business Objectives (8 items, panel)
  const objectives = sections[5];
  assert.equal(objectives.layout, 'media_features');
  if (objectives.layout === 'media_features') {
    assert.equal(objectives.variant, 'panel');
    assert.equal(objectives.items.length, 8);
  }

  // Section 07: Markets (6 items -> 3x2 green-heading cards)
  const markets = sections[6];
  assert.equal(markets.layout, 'card_grid');
  if (markets.layout === 'card_grid') {
    assert.equal(markets.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ig-mkt-h',
        section: { ...markets, settings: { ...markets.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 08: Instagram Strategy (6 steps -> compact 2x3 grid, no timeline line)
  const stratSteps = sections[7];
  assert.equal(stratSteps.layout, 'process_steps');
  if (stratSteps.layout === 'process_steps') {
    assert.equal(stratSteps.variant, 'vertical');
    assert.equal(stratSteps.steps.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'ig-ss-h',
        section: { ...stratSteps, settings: { ...stratSteps.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'));
    assert.ok(!html.includes('top-[64px] -bottom-6'));
  }

  // Section 09: Our Process (7 stages -> 4+3 stepper, no external floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'ig-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
    assert.ok(html.includes('Stage 01 — Business &amp; Audience Discovery'));
    assert.ok(html.includes('Stage 07 — Reporting &amp; Insights'));
  }

  // Section 10: Industries (10 items -> 2x5 compact horizontal green-heading cards)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'ig-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 11: Why Grehasoft (Proof with 10+ and 5 differentiator points)
  const why = sections[10];
  assert.equal(why.layout, 'proof');
  if (why.layout === 'proof') {
    assert.equal(why.statValue, '10+');
    assert.equal(why.points.length, 5);
  }

  // Section 12: 14 FAQs, includeInSchema=false (before Final CTA)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 14);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 13: Final CTA (last section before footer, WhatsApp primary + /contact-us secondary)
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.cta?.label, 'Start Your Instagram Marketing Plan');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Talk to Grehasoft');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/contact-us');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('Instagram Marketing Service Page: /instagram-new preview targets post 5018, stays noindex/nofollow, canonical /instagram, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/instagram-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('INSTAGRAM_MARKETING_SERVICE_ID = 5018'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/instagram')"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('Business Card Design Service Page: 11-section JSON parses cleanly with verbatim content, Media ID 5780, British English, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/business-card-design-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 11);
  assert.equal(sections.length, 11);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'process_steps',
      'process_steps',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'business-card-design-intro',
      'design-principles',
      'business-stationery-services',
      'service-deliverables',
      'brand-impression',
      'experience-approach',
      'design-workflow',
      'brand-identity',
      'business-card-faq',
      'start-your-project',
    ],
  );

  // Section 01: Hero (no CTA buttons)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.background, 'navy');
    assert.equal(hero.h1, 'Business Card Design Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Custom business cards designed for clear brand presentation, professional networking and print-ready use.',
    );
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 02: IntroSplit with Media ID 5780 + 4 verbatim paragraphs
  const intro = sections[1];
  const rawIntroVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawIntroVisual.id, 5780);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.settings.background, 'white');
    assert.equal(intro.settings.eyebrow, 'BUSINESS CARD DESIGN');
    assert.equal(intro.settings.heading, 'Custom Business Card Design for a Clear, Consistent Brand Identity');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 4);
      assert.ok(intro.body.paragraphs[1].includes('colours'));
      assert.ok(intro.body.paragraphs[2].includes('10+ years of industry experience'));
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/bussiness-card-design.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: 6 Design Principles (3x2 compact AnimatedFeatureGrid)
  const principles = sections[2];
  assert.equal(principles.layout, 'card_grid');
  if (principles.layout === 'card_grid') {
    assert.equal(principles.settings.background, 'tint');
    assert.equal(principles.variant, 'icon');
    assert.equal(principles.items.length, 6);
    assert.deepEqual(
      principles.items.map((it) => it.title),
      [
        'Brand-Aligned Visual Identity',
        'Clear Information Hierarchy',
        'Purposeful Typography',
        'Balanced Layout and Spacing',
        'Print-Ready Preparation',
        'Digital Connectivity',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bcd-dp-h',
        section: { ...principles, settings: { ...principles.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 04: 7 Business Stationery Services (dark compact 4+3)
  const stationery = sections[3];
  assert.equal(stationery.layout, 'card_grid');
  if (stationery.layout === 'card_grid') {
    assert.equal(stationery.settings.background, 'navy');
    assert.equal(stationery.variant, 'dark');
    assert.equal(stationery.items.length, 7);
    assert.deepEqual(
      stationery.items.map((it) => it.title),
      [
        'Custom Business Card Design',
        'Corporate Business Card Design',
        'Professional Visiting Card Design',
        'Letterhead Design',
        'Corporate Stationery Design',
        'QR Code Business Card Design',
        'Digital Business Card Design',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bcd-bs-h',
        section: { ...stationery, settings: { ...stationery.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
    assert.ok(html.includes('organised'));
  }

  // Section 05: 6 Service Deliverables (3x2 compact AnimatedFeatureGrid)
  const deliverables = sections[4];
  assert.equal(deliverables.layout, 'card_grid');
  if (deliverables.layout === 'card_grid') {
    assert.equal(deliverables.settings.background, 'white');
    assert.equal(deliverables.variant, 'icon');
    assert.equal(deliverables.items.length, 6);
    assert.deepEqual(
      deliverables.items.map((it) => it.title),
      [
        'Front & Back Card Layouts',
        'Brand-Matched Typography & Colours',
        'Contact & Social Information',
        'QR Code Integration',
        'Print-Ready Artwork',
        'Digital-Ready Version',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bcd-sd-h',
        section: { ...deliverables, settings: { ...deliverables.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('organise'));
  }

  // Section 06: Brand Impression (text_band split with opening prose, lead-in, 7 verbatim bullets, closing prose)
  const impression = sections[5];
  assert.equal(impression.layout, 'text_band');
  if (impression.layout === 'text_band') {
    assert.equal(impression.settings.background, 'tint');
    assert.equal(impression.variant, 'split');
    assert.equal(
      impression.settings.intro,
      'A business card provides a simple way to exchange professional information after meetings, introductions, events and networking conversations.',
    );
    assert.equal(impression.body.kind, 'html');
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'bcd-bi-h',
        section: { ...impression, settings: { ...impression.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('A thoughtfully designed card can help a business:'));
    for (const bullet of [
      'present its visual identity consistently',
      'make important contact information easier to locate',
      'support face-to-face networking',
      'reinforce recognition of the business and individual',
      'connect physical interactions with digital destinations',
      'maintain consistency across branded stationery',
      'provide a convenient reference after a meeting or introduction',
    ]) {
      assert.ok(html.includes(`<li>${bullet}</li>`), `Missing bullet: ${bullet}`);
    }
    assert.ok(
      html.includes(
        'A business card is therefore more than a collection of contact details. It can also function as a compact extension of the business&#x27;s visual identity.',
      ) ||
        html.includes(
          "A business card is therefore more than a collection of contact details. It can also function as a compact extension of the business's visual identity.",
        ),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc') || html.includes('[&_ul]:list-disc'));
  }

  // Section 07: 6 Experience & Approach stages (compact 2x3 vertical)
  const approach = sections[6];
  assert.equal(approach.layout, 'process_steps');
  if (approach.layout === 'process_steps') {
    assert.equal(approach.settings.background, 'white');
    assert.equal(approach.variant, 'vertical');
    assert.equal(approach.steps.length, 6);
    assert.deepEqual(
      approach.steps.map((st) => st.title),
      [
        'Understand the Business and Brand',
        'Define the Information Hierarchy',
        'Develop the Visual Direction',
        'Structure the Card Layout',
        'Refine the Design',
        'Prepare for the Intended Output',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'bcd-ea-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
  }

  // Section 08: 7 Design Workflow stages (4+3 stepper, no floating badges)
  const workflow = sections[7];
  assert.equal(workflow.layout, 'process_steps');
  if (workflow.layout === 'process_steps') {
    assert.equal(workflow.settings.background, 'tint');
    assert.equal(workflow.variant, 'stepper');
    assert.equal(workflow.steps.length, 7);
    assert.deepEqual(
      workflow.steps.map((st) => st.title),
      [
        'Stage 01 — Brand & Requirement Analysis',
        'Stage 02 — Creative Direction',
        'Stage 03 — Information Structuring',
        'Stage 04 — Card Design Development',
        'Stage 05 — Review & Refinement',
        'Stage 06 — Print & Digital Preparation',
        'Stage 07 — Final File Delivery',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'bcd-dw-h',
        section: { ...workflow, settings: { ...workflow.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 09: 4 Brand Identity cards (compact 2x2)
  const brandIdentity = sections[8];
  assert.equal(brandIdentity.layout, 'card_grid');
  if (brandIdentity.layout === 'card_grid') {
    assert.equal(brandIdentity.settings.background, 'white');
    assert.equal(brandIdentity.variant, 'icon');
    assert.equal(brandIdentity.items.length, 4);
    assert.deepEqual(
      brandIdentity.items.map((it) => it.title),
      ['Logo Design', 'Letterhead Design', 'Corporate Stationery', 'Marketing Collateral'],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bcd-bid-h',
        section: { ...brandIdentity, settings: { ...brandIdentity.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
  }

  // Section 10: 12 FAQs verbatim, includeInSchema=false, placed before Final CTA
  const faq = sections[9];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.background, 'tint');
    assert.equal(faq.variant, 'split');
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.items[0].question, 'What is business card design?');
    assert.equal(faq.items[6].question, 'Can you design Malayalam and English business cards?');
    assert.equal(faq.items[11].question, 'How long does business card design take?');
  }

  // Section 11: Final CTA (both paragraphs + WhatsApp primary + /contact-us secondary)
  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.background, 'navy');
    assert.equal(finalCta.settings.eyebrow, 'START YOUR PROJECT');
    assert.equal(finalCta.settings.heading, 'Need a Business Card Designed for Your Brand?');
    assert.ok(finalCta.settings.intro?.includes('Whether you are launching a new business'));
    assert.ok(finalCta.body?.includes('From custom business cards and visiting cards'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Request Business Card Design',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Discuss Your Design Requirements',
      href: '/contact-us',
    });
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }

  // Production regression: branding layout_type must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5228,
    slug: 'business-card-design',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});



test('Business Card Design Service Page: /business-card-design-new preview fetches post 5228, stays noindex/nofollow, canonical /business-card-design, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/business-card-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('BUSINESS_CARD_SERVICE_ID = 5228'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/business-card-design')"));
  assert.ok(previewSrc.includes('Business Card Design Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Brochure & Flyer Design Service Page: 12-section JSON parses cleanly with verbatim content, Media ID 5779, British English, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/brochure-flyer-design-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'intro_split',
      'card_grid',
      'proof',
      'text_band',
      'process_steps',
      'card_grid',
      'location_band',
      'text_band',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'brochure-design-intro',
      'flyer-design-intro',
      'brochure-types',
      'experience-expertise',
      'print-and-digital',
      'design-process',
      'brochure-industries',
      'local-to-global',
      'design-strategy',
      'brochure-flyer-faq',
      'ready-to-start',
    ],
  );

  // Section 01: Hero (no CTA buttons)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.background, 'navy');
    assert.equal(hero.h1, 'Brochure & Flyer Design in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Turn business information, products, services and promotional messages into clear, purposeful visual communication with brochure and flyer designs created for print and digital use.',
    );
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 02: Brochure Design Intro with Media ID 5779 + 3 verbatim paragraphs
  const brochureIntro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5779);
  assert.equal(brochureIntro.layout, 'intro_split');
  if (brochureIntro.layout === 'intro_split') {
    assert.equal(brochureIntro.variant, 'visual-right');
    assert.equal(brochureIntro.settings.background, 'white');
    assert.equal(brochureIntro.settings.eyebrow, 'BROCHURE DESIGN');
    assert.equal(brochureIntro.body.kind, 'paragraphs');
    if (brochureIntro.body.kind === 'paragraphs') {
      assert.equal(brochureIntro.body.paragraphs.length, 3);
      assert.ok(brochureIntro.body.paragraphs[1].includes('organisations'));
    }
    assert.equal(brochureIntro.visual?.kind, 'image');
    if (brochureIntro.visual?.kind === 'image') {
      assert.equal(
        brochureIntro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/brochure-flyer-design.webp',
      );
      assert.equal(brochureIntro.visual.width, 1024);
      assert.equal(brochureIntro.visual.height, 1536);
      assert.ok(brochureIntro.visual.alt.length > 10);
    }
  }

  // Section 03: Flyer Design Intro (separate section, 3 verbatim paragraphs, no duplicated image)
  const flyerIntro = sections[2];
  assert.equal(flyerIntro.layout, 'intro_split');
  if (flyerIntro.layout === 'intro_split') {
    assert.equal(flyerIntro.settings.background, 'tint');
    assert.equal(flyerIntro.settings.eyebrow, 'FLYER DESIGN');
    assert.equal(flyerIntro.visual, undefined);
    assert.equal(flyerIntro.body.kind, 'paragraphs');
    if (flyerIntro.body.kind === 'paragraphs') {
      assert.equal(flyerIntro.body.paragraphs.length, 3);
    }
    const html = renderToStaticMarkup(
      React.createElement(IntroSplit, {
        headingId: 'bfd-flyer-h',
        section: { ...flyerIntro, settings: { ...flyerIntro.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:col-span-5'));
    assert.ok(html.includes('lg:col-span-7'));
    assert.ok(!html.includes('brochure-flyer-design.webp'));
  }

  // Section 04: 8 Brochure Types (balanced 2x4 grid, no 3-col orphan row)
  const brochureTypes = sections[3];
  assert.equal(brochureTypes.layout, 'card_grid');
  if (brochureTypes.layout === 'card_grid') {
    assert.equal(brochureTypes.settings.background, 'white');
    assert.equal(brochureTypes.variant, 'icon');
    assert.equal(brochureTypes.items.length, 8);
    assert.deepEqual(
      brochureTypes.items.map((it) => it.title),
      [
        'Corporate Brochure Design',
        'Company Profile Brochure Design',
        'Product Brochure Design',
        'Service Brochure Design',
        'Real Estate Brochure Design',
        'Tourism Brochure Design',
        'Institutional Brochure Design',
        'Promotional Brochure Design',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bfd-types-h',
        section: { ...brochureTypes, settings: { ...brochureTypes.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('Organise'));
    assert.ok(html.includes('programmes'));
  }

  // Section 05: Experience & Expertise (Proof with 10+ stat, 2 paragraphs, points=[])
  const experience = sections[4];
  assert.equal(experience.layout, 'proof');
  if (experience.layout === 'proof') {
    assert.equal(experience.settings.background, 'tint');
    assert.equal(experience.statValue, '10+');
    assert.equal(experience.statLabel, 'Years of Experience in Digital Marketing & Creative Services');
    assert.equal(experience.points.length, 0);
    assert.equal(experience.body.kind, 'paragraphs');
    if (experience.body.kind === 'paragraphs') {
      assert.equal(experience.body.paragraphs.length, 2);
    }
    const html = renderToStaticMarkup(
      React.createElement(Proof, {
        headingId: 'bfd-exp-h',
        section: { ...experience, settings: { ...experience.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('10+'));
    assert.ok(html.includes('Years of Experience in Digital Marketing &amp; Creative Services'));
    assert.ok(html.includes('With more than 10 years of experience'));
    assert.ok(html.includes('From corporate and company profile brochures'));
  }

  // Section 06: Print & Digital (text_band split with intro + 2 paragraphs)
  const printDigital = sections[5];
  assert.equal(printDigital.layout, 'text_band');
  if (printDigital.layout === 'text_band') {
    assert.equal(printDigital.settings.background, 'white');
    assert.equal(printDigital.variant, 'split');
    assert.equal(
      printDigital.settings.intro,
      'Brochure and flyer designs need to reflect how the final asset will be used.',
    );
    assert.equal(printDigital.body.kind, 'paragraphs');
    if (printDigital.body.kind === 'paragraphs') {
      assert.equal(printDigital.body.paragraphs.length, 2);
    }
  }

  // Section 07: 5 Design Process stages (vertical timeline, no duplicate 01-05 badges)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.settings.background, 'tint');
    assert.equal(proc.variant, 'vertical');
    assert.equal(proc.steps.length, 5);
    assert.deepEqual(
      proc.steps.map((st) => st.title),
      [
        '1. Understand the Requirement',
        '2. Organise the Information',
        '3. Develop the Design',
        '4. Refine the Layout',
        '5. Prepare for Use',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'bfd-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('1. Understand the Requirement'));
    assert.ok(html.includes('colour'));
    assert.ok(!html.includes('>01<'));
    assert.ok(!html.includes('>05<'));
  }

  // Section 08: 7 Industries (dark compact 4+3)
  const industries = sections[7];
  assert.equal(industries.layout, 'card_grid');
  if (industries.layout === 'card_grid') {
    assert.equal(industries.settings.background, 'navy');
    assert.equal(industries.variant, 'dark');
    assert.equal(industries.items.length, 7);
    assert.deepEqual(
      industries.items.map((it) => it.title),
      [
        'Real Estate',
        'Education',
        'Healthcare',
        'Tourism & Hospitality',
        'Retail & Consumer Businesses',
        'Manufacturing & Industrial Businesses',
        'Technology & Professional Services',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bfd-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 09: Local to Global (location_band with 3 paragraphs + exact 5 areas)
  const localGlobal = sections[8];
  assert.equal(localGlobal.layout, 'location_band');
  if (localGlobal.layout === 'location_band') {
    assert.equal(localGlobal.settings.background, 'white');
    assert.deepEqual(localGlobal.areas, ['Kochi', 'Kerala', 'Calicut', 'India', 'Global Markets']);
    assert.equal(localGlobal.body.kind, 'paragraphs');
    if (localGlobal.body.kind === 'paragraphs') {
      assert.equal(localGlobal.body.paragraphs.length, 3);
    }
  }

  // Section 10: Design Strategy (text_band centred with 4 verbatim paragraphs, no links)
  const strategy = sections[9];
  assert.equal(strategy.layout, 'text_band');
  if (strategy.layout === 'text_band') {
    assert.equal(strategy.settings.background, 'tint');
    assert.equal(strategy.variant, 'centred');
    assert.equal(strategy.body.kind, 'paragraphs');
    if (strategy.body.kind === 'paragraphs') {
      assert.equal(strategy.body.paragraphs.length, 4);
      for (const p of strategy.body.paragraphs) {
        assert.ok(!p.includes('<a '), 'design-strategy prose must stay 100% verbatim without injected links');
      }
    }
  }

  // Section 11: 8 FAQs verbatim, includeInSchema=false, placed before Final CTA
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.background, 'white');
    assert.equal(faq.variant, 'split');
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 8);
    assert.equal(faq.items[0].question, 'What types of brochures can you design?');
    assert.equal(faq.items[5].question, 'Can you create Kerala tourism brochure designs?');
    assert.equal(faq.items[7].question, 'How do I start a brochure or flyer design project?');
  }

  // Section 12: Final CTA (WhatsApp primary + /contact-us secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.background, 'navy');
    assert.equal(finalCta.settings.eyebrow, 'READY TO START?');
    assert.equal(finalCta.settings.heading, 'Have a Brochure or Flyer Project in Mind?');
    assert.ok(finalCta.settings.intro?.includes('Share your business details'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Start Your Design Project',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Talk to Our Design Team',
      href: '/contact-us',
    });
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }

  // Production regression: branding layout_type must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5227,
    slug: 'brochure-flyer-design',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});


test('Brochure & Flyer Design Service Page: /brochure-flyer-design-new preview fetches post 5227, stays noindex/nofollow, non-www canonical, and uses approved schema graph with 9 OfferCatalog items', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/brochure-flyer-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('BROCHURE_FLYER_SERVICE_ID = 5227'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/brochure-flyer-design')"));
  assert.ok(previewSrc.includes('Brochure Design in Kochi, Kerala | Custom Flyer Design'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('OfferCatalog'));
  assert.ok(previewSrc.includes("'Global Markets'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 9);
  assert.ok(!previewSrc.includes('www.grehasoft.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});



test('YouTube Marketing Service Page: 15-section import JSON parses cleanly with exact order, counts, FAQs before Final CTA, WhatsApp CTA, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/youtube-marketing-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 15);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'media_features',
      'card_grid',
      'card_grid',
      'process_steps',
      'icon_grid',
      'card_grid',
      'proof',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'YouTube Marketing Services in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.label, 'Start Your YouTube Marketing Plan');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'Talk to Grehasoft');
    assert.equal(hero.settings.ctaSecondary?.href, '/contact-us');
  }

  // Section 02: IntroSplit with Media ID 5481
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/youtube.webp');
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
    }
  }

  // Section 03: 4 Service Pillars (2x2 grid)
  const pillars = sections[2];
  assert.equal(pillars.layout, 'card_grid');
  if (pillars.layout === 'card_grid') {
    assert.equal(pillars.items.length, 4);
  }

  // Section 04: 6 Audience Strategy cards (3x2 green-heading cards)
  const audience = sections[3];
  assert.equal(audience.layout, 'card_grid');
  if (audience.layout === 'card_grid') {
    assert.equal(audience.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'yt-aud-h',
        section: { ...audience, settings: { ...audience.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 05: 5 Video Growth dark cards -> balanced 3+2 centered (lg:grid-cols-6)
  const growth = sections[4];
  assert.equal(growth.layout, 'card_grid');
  if (growth.layout === 'card_grid') {
    assert.equal(growth.variant, 'dark');
    assert.equal(growth.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'yt-grw-h',
        section: { ...growth, settings: { ...growth.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 06: 8 YouTube Solutions (panel)
  const solutions = sections[5];
  assert.equal(solutions.layout, 'media_features');
  if (solutions.layout === 'media_features') {
    assert.equal(solutions.variant, 'panel');
    assert.equal(solutions.items.length, 8);
  }

  // Section 07 & 08: 6 Local Markets & 3 SEO vs Ads
  const markets = sections[6];
  assert.equal(markets.layout, 'card_grid');
  if (markets.layout === 'card_grid') assert.equal(markets.items.length, 6);
  const seoVsAds = sections[7];
  assert.equal(seoVsAds.layout, 'card_grid');
  if (seoVsAds.layout === 'card_grid') assert.equal(seoVsAds.items.length, 3);

  // Section 09: 7 Campaign Process steps (4+3 stepper, no external floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'yt-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
    assert.ok(html.includes('01 — Business &amp; Audience Analysis'));
    assert.ok(html.includes('07 — Optimization &amp; Reporting'));
  }

  // Section 10: 9 Industries (3x3 compact horizontal green-heading cards)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'yt-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 11: 6 Who We Help cards (3x2)
  const whoWeHelp = sections[10];
  assert.equal(whoWeHelp.layout, 'card_grid');
  if (whoWeHelp.layout === 'card_grid') assert.equal(whoWeHelp.items.length, 6);

  // Section 12: Experience & Expertise Proof (approved 10+, 100+, Google & Meta certified, 6 points)
  const exp = sections[11];
  assert.equal(exp.layout, 'proof');
  if (exp.layout === 'proof') {
    assert.equal(exp.statValue, '10+');
    assert.equal(exp.points.length, 6);
    assert.ok(exp.points.some((p) => p.title.includes('100+')));
    assert.ok(exp.points.some((p) => p.title.includes('Google & Meta Certified')));
  }

  // Section 13: 6 Why YouTube Marketing cards
  const whyGrowth = sections[12];
  assert.equal(whyGrowth.layout, 'card_grid');
  if (whyGrowth.layout === 'card_grid') assert.equal(whyGrowth.items.length, 6);

  // Section 14: 15 FAQs, includeInSchema=false (before Final CTA)
  const faq = sections[13];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 15);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 15: Final CTA (last section before footer, WhatsApp primary + /contact-us secondary)
  const finalCta = sections[14];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Ready to Grow Your Business with YouTube Marketing?');
    assert.equal(finalCta.settings.cta?.label, 'Start Your YouTube Marketing Plan');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Talk to Grehasoft');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/contact-us');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('YouTube Marketing Service Page: /youtube-marketing-new preview targets post 5021, stays noindex/nofollow, canonical /youtube-marketing, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/youtube-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('YOUTUBE_MARKETING_SERVICE_ID = 5021'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/youtube-marketing')"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});


test('Graphic Design Service Page: 12-section import JSON parses cleanly with exact order, counts, Media ID 5776, both CTAs, 9 FAQs, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/graphic-design-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 12);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'media_features',
      'card_grid',
      'media_features',
      'process_steps',
      'icon_grid',
      'proof',
      'text_band',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Graphic Design Company in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.label, 'Start Your Design Project');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'Talk to Grehasoft');
    assert.equal(hero.settings.ctaSecondary?.href, '/contact-us');
  }

  // Section 02: IntroSplit with Media ID 5776 (exact CMS spelling grahic-design.webp)
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.settings.id, 'graphic-design-solutions');
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/grahic-design.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
    }
  }

  // Section 03: 4 Design With Purpose cards (2x2)
  const purpose = sections[2];
  assert.equal(purpose.layout, 'card_grid');
  if (purpose.layout === 'card_grid') {
    assert.equal(purpose.settings.id, 'graphic-design-purpose');
    assert.equal(purpose.items.length, 4);
  }

  // Section 04: 8 Graphic Design Services (panel, 2-col AnimatedFeatureGrid)
  const services = sections[3];
  assert.equal(services.layout, 'media_features');
  if (services.layout === 'media_features') {
    assert.equal(services.settings.id, 'graphic-design-services');
    assert.equal(services.variant, 'panel');
    assert.equal(services.items.length, 8);
  }

  // Section 05: 5 Business Impact dark cards -> balanced 3+2 centered (lg:grid-cols-6)
  const impact = sections[4];
  assert.equal(impact.layout, 'card_grid');
  if (impact.layout === 'card_grid') {
    assert.equal(impact.settings.id, 'graphic-design-business-impact');
    assert.equal(impact.variant, 'dark');
    assert.equal(impact.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'gd-imp-h',
        section: { ...impact, settings: { ...impact.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 06: 5 Creative Strategy stages (compare)
  const strategy = sections[5];
  assert.equal(strategy.layout, 'media_features');
  if (strategy.layout === 'media_features') {
    assert.equal(strategy.settings.id, 'graphic-design-strategy');
    assert.equal(strategy.variant, 'compare');
    assert.equal(strategy.items.length, 5);
  }

  // Section 07: 7 Creative Process stages (4+3 stepper, no external floating badges)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.settings.id, 'graphic-design-process');
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'gd-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
    assert.ok(html.includes('Stage 01 — Discovery &amp; Requirement Analysis'));
    assert.ok(html.includes('Stage 07 — Ongoing Creative Support'));
  }

  // Section 08: 10 Industries (2x5 compact horizontal green-heading cards)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.settings.id, 'graphic-design-industries');
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'gd-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 09: Why Grehasoft Proof (10+, 6 points, /about-us CTA)
  const why = sections[8];
  assert.equal(why.layout, 'proof');
  if (why.layout === 'proof') {
    assert.equal(why.settings.id, 'graphic-design-why-grehasoft');
    assert.equal(why.statValue, '10+');
    assert.equal(why.points.length, 6);
    assert.equal(why.settings.cta?.label, 'Learn More About Grehasoft');
    assert.equal(why.settings.cta?.href, '/about-us');
  }

  // Section 10: Mid-page editorial CTA before FAQ
  const midCta = sections[9];
  assert.equal(midCta.layout, 'text_band');
  if (midCta.layout === 'text_band') {
    assert.equal(midCta.settings.id, 'graphic-design-project-cta');
    assert.equal(midCta.settings.heading, 'Ready to Build a Stronger Visual Identity?');
    assert.equal(midCta.settings.cta?.label, 'Start Your Design Project');
    assert.equal(midCta.settings.cta?.href, 'https://wa.me/918921540183');
  }

  // Section 11: 9 FAQs, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.id, 'graphic-design-faq');
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 9);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 12: Final CTA (WhatsApp primary + /services secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.id, 'start-graphic-design');
    assert.equal(finalCta.settings.heading, 'Give Your Brand a Visual Language That Connects');
    assert.equal(finalCta.settings.cta?.label, 'Get Started');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'Explore Services');
    assert.equal(finalCta.settings.ctaSecondary?.href, '/services');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('Graphic Design Service Page: /graphic-design-new preview targets post 5028, stays noindex/nofollow, canonical /graphic-design, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/graphic-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('GRAPHIC_DESIGN_SERVICE_ID = 5028'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/graphic-design')"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});



test('Logo Design Service Page: 15-section import JSON parses cleanly with Media ID 5777, dynamic portfolio alt text, anchor ID, 12 FAQs, CTAs, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/logo-design-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');

  // Verify dynamic project-specific alt text formatter for source-referenced projects
  assert.equal(formatLogoProjectAlt('ajith'), 'Ajith logo design project by Grehasoft');
  assert.equal(formatLogoProjectAlt('rexoon'), 'Rexoon logo design project by Grehasoft');
  assert.equal(formatLogoProjectAlt('taste lab'), 'Taste Lab logo design project by Grehasoft');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 15);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'media_features',
      'process_steps',
      'icon_grid',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Logo Design Company in Kochi, Kerala');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.label, 'Start Your Logo Design Project');
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(hero.settings.ctaSecondary?.label, 'View Our Logo Portfolio');
    assert.equal(hero.settings.ctaSecondary?.href, '#logo-design-portfolio');
  }

  // Section 02: IntroSplit with Media ID 5777 + contextual links
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.settings.id, 'logo-design-intro');
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/logo-design.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
    }
    assert.equal(intro.body.kind, 'html');
    if (intro.body.kind === 'html') {
      assert.ok(intro.body.html.includes('/graphic-design'));
      assert.ok(intro.body.html.includes('/branding-and-graphic-design'));
    }
  }

  // Section 03 & 04: 4 Highlights & 6 Strategic Principles
  const highlights = sections[2];
  assert.equal(highlights.layout, 'card_grid');
  if (highlights.layout === 'card_grid') assert.equal(highlights.items.length, 4);

  const principles = sections[3];
  assert.equal(principles.layout, 'card_grid');
  if (principles.layout === 'card_grid') {
    assert.equal(principles.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ld-pr-h',
        section: { ...principles, settings: { ...principles.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 05: Selected Logo Design Work (anchor ID logo-design-portfolio, rendered once, safe when logoGallery omitted)
  const portfolio = sections[4];
  assert.equal(portfolio.layout, 'text_band');
  if (portfolio.layout === 'text_band') {
    assert.equal(portfolio.settings.id, 'logo-design-portfolio');
    const renderedNoGallery = renderToStaticMarkup(
      React.createElement(ServiceSections, {
        sections: [{ ...portfolio, settings: { ...portfolio.settings, eyebrow: undefined } }],
      }),
    );
    assert.equal(renderedNoGallery.split('id="logo-design-portfolio"').length - 1, 1);
    assert.ok(renderedNoGallery.includes('Explore the Logo Design Portfolio'));
  }

  // Section 06: 9 Logo Design Services (3-col)
  const services = sections[5];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') assert.equal(services.items.length, 9);

  // Section 07: 5 Why Custom Logo benefits (dark 3+2)
  const whyCustom = sections[6];
  assert.equal(whyCustom.layout, 'card_grid');
  if (whyCustom.layout === 'card_grid') {
    assert.equal(whyCustom.variant, 'dark');
    assert.equal(whyCustom.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ld-wc-h',
        section: { ...whyCustom, settings: { ...whyCustom.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 08 & 09: 6 Pricing factors + Quote CTA, 3 Locations
  const pricing = sections[7];
  assert.equal(pricing.layout, 'card_grid');
  if (pricing.layout === 'card_grid') {
    assert.equal(pricing.items.length, 6);
    assert.equal(pricing.settings.cta?.label, 'Request a Logo Design Quote');
    assert.equal(pricing.settings.cta?.href, 'https://wa.me/918921540183');
  }
  const locations = sections[8];
  assert.equal(locations.layout, 'card_grid');
  if (locations.layout === 'card_grid') assert.equal(locations.items.length, 3);

  // Section 10: 5 Logo Design Strategy stages (compare)
  const strategy = sections[9];
  assert.equal(strategy.layout, 'media_features');
  if (strategy.layout === 'media_features') {
    assert.equal(strategy.variant, 'compare');
    assert.equal(strategy.items.length, 5);
  }

  // Section 11: 7 Creative Process steps (4+3 stepper, no floating badges)
  const proc = sections[10];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'ld-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 12: 10 Industries (2x5 horizontal green-heading cards)
  const industries = sections[11];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'ld-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 13: 5 Logo File Formats (dark 3+2)
  const formats = sections[12];
  assert.equal(formats.layout, 'card_grid');
  if (formats.layout === 'card_grid') {
    assert.equal(formats.variant, 'dark');
    assert.equal(formats.items.length, 5);
    assert.deepEqual(
      formats.items.map((it) => it.title),
      ['SVG', 'AI & EPS', 'PDF', 'PNG', 'JPG'],
    );
  }

  // Section 14: 12 FAQs, includeInSchema=false (before Final CTA)
  const faq = sections[13];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 15: Final CTA (WhatsApp primary + #logo-design-portfolio secondary)
  const finalCta = sections[14];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Ready to Create a Logo That Fits Your Brand?');
    assert.equal(finalCta.settings.cta?.label, 'Start Your Logo Design Project');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
    assert.equal(finalCta.settings.ctaSecondary?.label, 'View Our Logo Portfolio');
    assert.equal(finalCta.settings.ctaSecondary?.href, '#logo-design-portfolio');
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, {
        link: finalCta.settings.cta,
        tone: 'dark',
      }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }
});



test('Logo Design Service Page: /logo-design-new preview fetches post 5226 + getLogoGallery in parallel, stays noindex/nofollow, canonical /logo-design, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/logo-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('getLogoGallery'));
  assert.ok(previewSrc.includes('Promise.all'));
  assert.ok(previewSrc.includes('LOGO_DESIGN_SERVICE_ID = 5226'));
  assert.ok(previewSrc.includes('logoGallery={logoGallery}'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/logo-design')"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('websiteDesignSections'));
});


test('UI/UX Design Service Page: 15-section JSON parses cleanly with Media ID 5781, neutral experience copy, 12 FAQs, CTAs, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/ui-ux-design-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 15);
  assert.equal(sections.length, 15);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'icon_grid',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'ui-ux-intro',
      'ui-ux-highlights',
      'ui-ux-approach',
      'ui-ux-methodology',
      'ui-ux-local-global',
      'ui-ux-solutions',
      'ui-ux-why-ux-matters',
      'ui-ux-kochi-expertise',
      'ui-ux-strategy',
      'ui-ux-process',
      'ui-ux-industries',
      'ui-ux-design-experience',
      'ui-ux-faq',
      'start-ui-ux-project',
    ],
  );

  // Neutral experience check: no unverified 10+ years / global exposure claims anywhere in payload
  assert.ok(!rawStr.includes('10+ Years'));
  assert.ok(!rawStr.includes('global exposure'));
  assert.ok(!rawStr.includes('Middle East'));

  // Section 01: Hero (no CTA buttons)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'UI/UX Design Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 02: IntroSplit with Media ID 5781 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5781);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/ui-ux-design.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: 4 Core UI/UX Design Foundations (2x2)
  const highlights = sections[2];
  assert.equal(highlights.layout, 'card_grid');
  if (highlights.layout === 'card_grid') {
    assert.equal(highlights.settings.heading, 'Core UI/UX Design Foundations');
    assert.equal(highlights.items.length, 4);
  }

  // Section 04: 5 Structured Approach pillars (dark compact 3+2)
  const approach = sections[3];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.variant, 'dark');
    assert.equal(approach.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'uiux-app-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 05: 8 Methodology steps (vertical compact 2x4, duplicate pills hidden)
  const methodology = sections[4];
  assert.equal(methodology.layout, 'process_steps');
  if (methodology.layout === 'process_steps') {
    assert.equal(methodology.variant, 'vertical');
    assert.equal(methodology.steps.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'uiux-meth-h',
        section: { ...methodology, settings: { ...methodology.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(html.includes('01 — User Research'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 06, 08, 09: 6-card compact 3x2 grids
  for (const idx of [5, 7, 8]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 6);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `uiux-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('lg:grid-cols-3'));
    }
  }

  // Section 07: 8 UI/UX Solutions (balanced 2x4 grid)
  const solutions = sections[6];
  assert.equal(solutions.layout, 'card_grid');
  if (solutions.layout === 'card_grid') {
    assert.equal(solutions.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'uiux-sol-h',
        section: { ...solutions, settings: { ...solutions.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 10: 7 UX Strategy pillars (dark compact 4+3)
  const strategy = sections[9];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'uiux-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 11: 7 Product Design Process stages (stepper 4+3, no floating badges)
  const proc = sections[10];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'uiux-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 12: 10 Industries (compact 2x5 horizontal green-heading cards)
  const industries = sections[11];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'uiux-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 13: 4 Design Experience cards (neutral, unique titles)
  const exp = sections[12];
  assert.equal(exp.layout, 'card_grid');
  if (exp.layout === 'card_grid') {
    assert.equal(exp.items.length, 4);
    assert.equal(new Set(exp.items.map((it) => it.title)).size, 4);
    assert.ok(exp.items.some((it) => it.title === 'Design & Development Alignment'));
  }

  // Section 14: 12 FAQs verbatim, includeInSchema=false, before Final CTA
  const faq = sections[13];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is UI/UX design?');
    assert.equal(faq.items[11].question, 'Can UI/UX design be created for an existing brand?');
  }

  // Section 15: Final CTA
  const finalCta = sections[14];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started', href: 'https://wa.me/918921540183' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
    const html = renderToStaticMarkup(
      React.createElement(CtaLink, { link: finalCta.settings.cta, tone: 'dark' }),
    );
    assert.ok(html.includes('<a href="https://wa.me/918921540183"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  }

  // Production regression: branding layout_type must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5229,
    slug: 'ui-ux-design',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});


test('UI/UX Design Service Page: /ui-ux-design-new preview fetches post 5229, stays noindex/nofollow, canonical /ui-ux-design, and uses approved schema graph with 8 OfferCatalog items', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/ui-ux-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('UI_UX_DESIGN_SERVICE_ID = 5229'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/ui-ux-design')"));
  assert.ok(previewSrc.includes('UI/UX Design Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('OfferCatalog'));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});

test('Mobile App Development Service Page: 11-section JSON parses cleanly with Media ID 5772, no stats strip, 7 services, 5 tech groups, 8 industries, 11 FAQs, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/mobile-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 11);
  assert.equal(sections.length, 11);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'tech_groups',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'mobile-app-intro',
      'mobile-app-strategic-value',
      'mobile-app-services',
      'mobile-app-why-grehasoft',
      'mobile-app-planning',
      'mobile-app-process',
      'mobile-app-tech-stack',
      'mobile-app-industries',
      'mobile-app-faq',
      'mobile-app-final-cta',
    ],
  );

  // No unverified stats strip or numeric claims
  assert.ok(!rawStr.includes('10+ Years'));
  assert.ok(!rawStr.includes('100+ Projects'));

  // Section 01: Hero (no CTA buttons)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Mobile App Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 02: IntroSplit with Media ID 5772 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5772);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/mobile-app-development-2.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: 3 Strategic Value cards (3-col compact, push notification qualification preserved)
  const strategic = sections[2];
  assert.equal(strategic.layout, 'card_grid');
  if (strategic.layout === 'card_grid') {
    assert.equal(strategic.items.length, 3);
    assert.ok(strategic.items[1].text.includes('Notification permissions and frequency should respect user preferences.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'mad-sv-h',
        section: { ...strategic, settings: { ...strategic.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 04: 7 Mobile App Services (dark compact 4+3)
  const services = sections[3];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'dark');
    assert.equal(services.items.length, 7);
    assert.deepEqual(
      services.items.map((it) => it.title),
      [
        'Android App Development',
        'iOS App Development',
        'Cross-Platform App Development',
        'Progressive Web App Development',
        'Enterprise and Business App Development',
        'Custom Utility App Development',
        'Existing Mobile App Modernisation',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'mad-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 05 & 06: 6 Why Choose + 6 Planning cards (3x2 compact)
  for (const idx of [4, 5]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 6);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `mad-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('lg:grid-cols-3'));
    }
  }

  // Section 07: 7 Process Steps (stepper 4+3, no floating badges, App Store qualification preserved)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    assert.ok(proc.steps[5].text.includes('subject to platform requirements, approvals and the agreed project scope'));
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'mad-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 08: 5 Tech Groups
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.deepEqual(
      tech.groups.map((g) => g.title),
      [
        'Android Development',
        'iOS Development',
        'Cross-Platform Development',
        'Backend and API Development',
        'Cloud and Database Technologies',
      ],
    );
    assert.ok(tech.groups[0].chips.includes('Kotlin'));
    assert.ok(tech.groups[1].chips.includes('Swift'));
    assert.ok(tech.groups[2].chips.includes('Flutter'));
  }

  // Section 09: 8 Industry cards (balanced 2x4 grid)
  const industries = sections[8];
  assert.equal(industries.layout, 'card_grid');
  if (industries.layout === 'card_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'mad-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 10: 11 FAQs verbatim in order, includeInSchema=false
  const faq = sections[9];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'How much does mobile app development cost in Kerala?');
    assert.equal(faq.items[10].question, 'How can I start a mobile app development project with Grehasoft?');
  }

  // Section 11: Final CTA (/contact-us primary + /services secondary)
  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your App Idea', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
  }

  // Production regression: layout_type 'main' must stay on legacy MainTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5475,
    slug: 'mobile-app-development',
    acf: { layout_type: 'main', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Mobile App Development Service Page: /mobile-app-development-new preview fetches post 5475, stays noindex/nofollow, no-trailing-slash canonical, and uses 7-item OfferCatalog schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/mobile-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('MOBILE_APP_SERVICE_ID = 5475'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/mobile-app-development')"));
  assert.ok(previewSrc.includes('Mobile App Development Company in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('OfferCatalog'));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 7);
  assert.ok(previewSrc.includes('Cross-Platform App Development'));
  assert.ok(previewSrc.includes('Existing Mobile App Modernisation'));
  assert.ok(!previewSrc.includes('Hybrid App Development'));
  assert.ok(!previewSrc.includes('mobile-app-development/'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('MainTemplate'));
});

test('Android App Development Service Page: 12-section JSON parses cleanly with Media ID 5492, 8 services, 8 capabilities, 6 tech groups, 7 process stages, 7 industries, 10 FAQs, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/android-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'card_grid',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'android-app-intro',
      'android-app-highlights',
      'android-app-services',
      'android-app-capabilities',
      'android-app-business-value',
      'android-app-tech-stack',
      'android-app-process',
      'android-app-industries',
      'android-app-experience',
      'android-app-faq',
      'android-app-final-cta',
    ],
  );

  // No empty Section 9 placeholder or Android-specific 10-year claim or duplicate H2: H2:
  assert.ok(!rawStr.includes('Section 9'));
  assert.ok(!rawStr.includes('H2: H2:'));
  assert.ok(!rawStr.includes('10+ years of Android'));

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Android App Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
  }

  // Section 02: IntroSplit with Media ID 5492 + 2 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5492);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 2);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/android-app-development-scaled.webp',
      );
      assert.equal(intro.visual.width, 2062);
      assert.equal(intro.visual.height, 2560);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: 4 supporting cards (2x2)
  const highlights = sections[2];
  assert.equal(highlights.layout, 'card_grid');
  if (highlights.layout === 'card_grid') assert.equal(highlights.items.length, 4);

  // Section 04 & 05: 8 services & 8 capabilities (balanced 2x4)
  for (const idx of [3, 4]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `aad-2col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 06: 6 business-value cards (3x2)
  const value = sections[5];
  assert.equal(value.layout, 'card_grid');
  if (value.layout === 'card_grid') {
    assert.equal(value.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'aad-bv-h',
        section: { ...value, settings: { ...value.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 07: 6 technology groups
  const tech = sections[6];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 6);
    assert.ok(tech.groups[0].chips.includes('Kotlin'));
    assert.ok(tech.groups[0].chips.includes('Jetpack Compose'));
  }

  // Section 08: 7 process stages (stepper 4+3, no floating badges, Google Play qualification)
  const proc = sections[7];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    assert.ok(proc.steps[5].text.includes('Publication is subject to applicable platform requirements and approval.'));
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'aad-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 09: 7 industry cards (dark compact 4+3)
  const industries = sections[8];
  assert.equal(industries.layout, 'card_grid');
  if (industries.layout === 'card_grid') {
    assert.equal(industries.variant, 'dark');
    assert.equal(industries.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'aad-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 10: 4 experience cards (general company IT/software experience since 2007)
  const exp = sections[9];
  assert.equal(exp.layout, 'card_grid');
  if (exp.layout === 'card_grid') {
    assert.equal(exp.items.length, 4);
    assert.ok(exp.items[0].text.includes('general IT and software industry experience'));
  }

  // Section 11: 10 FAQs verbatim in exact order, corrected H2, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.heading, 'Frequently Asked Questions About Android App Development');
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What does an Android app development company do?');
    assert.equal(faq.items[9].question, 'What information is needed for an Android app development estimate?');
  }

  // Section 12: Final CTA (/contact-us primary + /services secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
  }

  // Production regression: layout_type 'branding' must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5384,
    slug: 'android-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Android App Development Service Page: /android-app-development-new preview fetches post 5384, stays noindex/nofollow, no-trailing-slash canonical, and uses 8-item OfferCatalog schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/android-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('ANDROID_APP_SERVICE_ID = 5384'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/android-app-development')"));
  assert.ok(previewSrc.includes('Android App Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('OfferCatalog'));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('android-app-development/'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});

test('Hybrid App Development Service Page: 12-section JSON parses cleanly with Media ID 5494, exact counts (8/5/8/6/9/7/5/7/10), 9-card 3-col industries, and CTAs', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/hybrid-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'hybrid-app-intro',
      'hybrid-cross-platform-approach',
      'hybrid-geographic-coverage',
      'hybrid-app-services',
      'hybrid-choosing-approach',
      'hybrid-app-industries',
      'hybrid-engineering-strategy',
      'hybrid-app-tech-stack',
      'hybrid-app-process',
      'hybrid-app-faq',
      'hybrid-app-final-cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Hybrid App Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
  }

  // Section 02: IntroSplit with Media ID 5494 + 2 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5494);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 2);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/hybrid-app-development.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03 & 05: 8 Cross-Platform Approach & 8 Development Services (balanced 2x4)
  for (const idx of [2, 4]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `had-2col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 04: 5 Geographic Coverage cards (dark compact 3+2)
  const geo = sections[3];
  assert.equal(geo.layout, 'card_grid');
  if (geo.layout === 'card_grid') {
    assert.equal(geo.variant, 'dark');
    assert.equal(geo.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'had-geo-h',
        section: { ...geo, settings: { ...geo.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 06: 6 Choosing the Right Approach cards (3x2)
  const choosing = sections[5];
  assert.equal(choosing.layout, 'card_grid');
  if (choosing.layout === 'card_grid') {
    assert.equal(choosing.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'had-ch-h',
        section: { ...choosing, settings: { ...choosing.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 07: 9 Industries We Support cards (balanced 3-column 3x3 desktop grid)
  const industries = sections[6];
  assert.equal(industries.layout, 'card_grid');
  if (industries.layout === 'card_grid') {
    assert.equal(industries.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'had-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 08: 7 Engineering Strategy cards (dark compact 4+3)
  const strategy = sections[7];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'had-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 09: 5 Technology Stack groups
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(tech.groups[0].chips.includes('Flutter'));
    assert.ok(tech.groups[0].chips.includes('React Native'));
    assert.ok(tech.groups[0].chips.includes('Ionic'));
  }

  // Section 10: 7 Development Process stages (stepper 4+3, no floating badges)
  const proc = sections[9];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    assert.ok(proc.steps[5].text.includes('subject to account access and store review requirements'));
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'had-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 11: 10 FAQs verbatim, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is hybrid app development?');
    assert.equal(faq.items[9].question, 'Why choose Grehasoft for hybrid app development?');
  }

  // Section 12: Final CTA (/contact-us primary + /services secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your App Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
  }

  // Production regression: layout_type 'branding' must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5386,
    slug: 'hybrid-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Hybrid App Development Service Page: /hybrid-app-development-new preview fetches post 5386, stays noindex/nofollow, canonical /hybrid-app-development, and uses 8-item OfferCatalog schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/hybrid-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('HYBRID_APP_SERVICE_ID = 5386'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/hybrid-app-development')"));
  assert.ok(previewSrc.includes('Hybrid App Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('OfferCatalog'));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes('/#/schema/organization/1'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});

test('iOS App Development Service Page: 12-section JSON parses cleanly with Option 1 hero, Media ID 5493, 6 bullets in business value, 9 services 3x3, 11 verbatim FAQs, and CTAs', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/ios-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'tech_groups',
      'process_steps',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'ios-app-intro',
      'ios-app-highlights',
      'ios-app-expertise',
      'ios-app-services',
      'ios-business-value',
      'ios-project-strategy',
      'ios-tech-stack',
      'ios-app-process',
      'ios-app-industries',
      'ios-app-faq',
      'ios-app-final-cta',
    ],
  );

  // Section 01: Hero (Option 1 exact supporting line)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'iOS App Development Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Custom iPhone and iPad app development for businesses across Kerala, India and worldwide.',
    );
    assert.equal(hero.settings.cta, undefined);
  }

  // Section 02: IntroSplit with Media ID 5493 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5493);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/ios-app-development.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: 3 supporting cards (3-col)
  const highlights = sections[2];
  assert.equal(highlights.layout, 'card_grid');
  if (highlights.layout === 'card_grid') {
    assert.equal(highlights.items.length, 3);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ios-hl-h',
        section: { ...highlights, settings: { ...highlights.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 04 & 10: 8 Expertise & 8 Industries cards (balanced 2x4)
  for (const idx of [3, 9]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `ios-2col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 05: 9 iOS Development Services (balanced 3x3 desktop grid, Apple review qualification)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 9);
    assert.ok(services.items[8].text.includes("Final approval remains subject to Apple's review process."));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ios-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 06: Business Value (text_band split with 3 paragraphs + 6 verbatim bullets)
  const value = sections[5];
  assert.equal(value.layout, 'text_band');
  if (value.layout === 'text_band') {
    assert.equal(value.variant, 'split');
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'ios-bv-h',
        section: { ...value, settings: { ...value.settings, eyebrow: undefined } },
      }),
    );
    for (const bullet of [
      'Easier access to products and services',
      'More convenient customer interactions',
      'Support for selected business workflows',
      'Integration with existing business systems',
      'Dedicated experiences for Apple device users',
      'Relevant product usage insights',
    ]) {
      assert.ok(html.includes(`<li>${bullet}</li>`), `Missing bullet: ${bullet}`);
    }
    assert.ok(html.includes('[&amp;_ul]:list-disc') || html.includes('[&_ul]:list-disc'));
  }

  // Section 07: 7 Project Strategy cards (dark compact 4+3)
  const strategy = sections[6];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'ios-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 08: 5 Technology Stack groups
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(tech.groups[0].chips.includes('Swift'));
    assert.ok(tech.groups[0].chips.includes('SwiftUI'));
  }

  // Section 09: 7 Development Process stages (4+3 stepper, no floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'ios-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 11: 11 FAQs verbatim in exact order (including FAQ 7 exact wording), includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is iOS app development?');
    assert.ok(
      faq.items[6].answer.includes(
        'Grehasoft should confirm pricing only after reviewing the project requirements and defining the proposed scope.',
      ),
    );
    assert.equal(faq.items[10].question, 'How can I start an iOS app development project?');
  }

  // Section 12: Final CTA (/contact-us primary + /services secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
  }

  // Production regression: layout_type 'branding' must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5385,
    slug: 'ios-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('iOS App Development Service Page: /ios-app-development-new preview fetches post 5385, stays noindex/nofollow, canonical /ios-app-development, and uses WebPage + Service + BreadcrumbList graph without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/ios-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('IOS_APP_SERVICE_ID = 5385'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/ios-app-development')"));
  assert.ok(previewSrc.includes('iOS App Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('"@type": "OfferCatalog"'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});

test('Progressive Web App Development Service Page: 12-section JSON parses cleanly with Media ID 5495, 10+ general experience proof, 4 feature labels, qualifications, 11 FAQs before CTA, and exact layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/progressive-web-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'proof',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'pwa-intro',
      'pwa-highlights',
      'pwa-approach',
      'pwa-services',
      'pwa-business-advantage',
      'pwa-project-fit',
      'pwa-tech-stack',
      'pwa-process',
      'pwa-industries',
      'pwa-faq',
      'pwa-final-cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Progressive Web App Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
  }

  // Section 02: IntroSplit with Media ID 5495 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5495);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/pwa-app.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03: Proof with 10+ general industry experience stat + 4 feature labels
  const highlights = sections[2];
  assert.equal(highlights.layout, 'proof');
  if (highlights.layout === 'proof') {
    assert.equal(highlights.statValue, '10+');
    assert.equal(highlights.statLabel, 'Years of Industry Experience');
    assert.equal(highlights.points.length, 4);
    assert.deepEqual(
      highlights.points.map((p) => p.title),
      [
        'Mobile-First Design',
        'Installable Web Experiences',
        'Service Worker Implementation',
        'API and Business System Integration',
      ],
    );
  }

  // Section 04, 05, 10: 8-card balanced 2x4 grids
  for (const idx of [3, 4, 9]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `pwa-2col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 06 & 07: 6-card light compact 3x2 grids + SEO qualification preserved
  for (const idx of [5, 6]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.variant, 'icon');
      assert.equal(sec.items.length, 6);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `pwa-3col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('lg:grid-cols-3'));
    }
  }
  const bizAdv = sections[5];
  if (bizAdv.layout === 'card_grid') {
    assert.ok(bizAdv.items[5].text.includes('PWA technology does not automatically improve search rankings.'));
  }

  // Section 08: 6 technology groups
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 6);
    assert.ok(tech.groups[1].chips.includes('Service Workers'));
  }

  // Section 09: 7 development lifecycle stages (4+3 stepper with built-in 01-07 badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'pwa-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('>01<'));
  }

  // Section 11: 11 FAQs verbatim in order, includeInSchema=false, before Final CTA
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is a Progressive Web App (PWA)?');
    assert.equal(faq.items[10].question, 'Why choose Grehasoft for PWA development?');
  }

  // Section 12: Final CTA (/contact-us primary + /services secondary)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, { label: 'Explore Our Services', href: '/services' });
    assert.ok(finalCta.body?.includes('We work with businesses in Kochi'));
  }

  // Production regression: layout_type 'branding' must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5387,
    slug: 'progressive-web-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Progressive Web App Development Service Page: /progressive-web-app-development-new preview fetches post 5387, stays noindex/nofollow, canonical /progressive-web-app-development, and uses WebPage + Service + BreadcrumbList graph without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/progressive-web-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('PWA_SERVICE_ID = 5387'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/progressive-web-app-development')"));
  assert.ok(previewSrc.includes('Progressive Web App Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BusinessAudience'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('"@type": "OfferCatalog"'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});

test('Utility App Development Service Page: 13-section JSON parses cleanly with Media ID 5497, exact counts, 10 label-only industries, 7 process stages, 10 FAQs, and CTAs', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/utility-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'utility-app-intro',
      'utility-app-approach',
      'utility-app-local-global',
      'utility-app-services',
      'utility-app-benefits',
      'utility-app-local-solutions',
      'utility-app-planning',
      'utility-app-tech-stack',
      'utility-app-process',
      'utility-app-industries',
      'utility-app-faq',
      'utility-app-final-cta',
    ],
  );

  // Section 01: Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Utility App Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
  }

  // Section 02: IntroSplit with Media ID 5497 + 4 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5497);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 4);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/utility-app.webp');
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 03 & 05: 8-card balanced 2x4 grids + real-time tracking qualification
  for (const idx of [2, 4]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `uad-2col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }
  const services = sections[4];
  if (services.layout === 'card_grid') {
    assert.ok(
      services.items[3].text.includes('Real-time tracking depends on appropriate devices, permissions and integrations.'),
    );
  }

  // Section 04: 4-card 2x2 local-global grid
  const localGlobal = sections[3];
  assert.equal(localGlobal.layout, 'card_grid');
  if (localGlobal.layout === 'card_grid') assert.equal(localGlobal.items.length, 4);

  // Section 06, 07, 08: 6-card compact 3x2 grids
  for (const idx of [5, 6, 7]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 6);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `uad-3col-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('lg:grid-cols-3'));
    }
  }

  // Section 09: 5 technology groups with conditional wording
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(tech.groups[0].text.includes('may be considered'));
  }

  // Section 10: 7 process stages (4+3 stepper, no floating badges)
  const proc = sections[9];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'uad-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 11: 10 industry labels in 5x2 icon_grid, zero invented descriptions
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.variant, '5-col');
    assert.equal(industries.items.length, 10);
    for (const item of industries.items) {
      assert.equal(item.text, '', `Industry item "${item.title}" must be label-only without invented description`);
    }
  }

  // Section 12: 10 FAQs verbatim in order, includeInSchema=false, before Final CTA
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is a utility app?');
    assert.equal(faq.items[9].question, 'How do you decide which features an app needs?');
  }

  // Section 13: Final CTA (/contact-us primary + /mobile-app-development secondary)
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Mobile App Services',
      href: '/mobile-app-development',
    });
  }

  // Production regression: post 5390 layout_type 'branding' stays on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5390,
    slug: 'utility-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Utility App Development Service Page: /utility-app-development-new preview fetches post 5390, stays noindex/nofollow, canonical /utility-app-development, and uses WebPage + Service + BreadcrumbList graph without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/utility-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('UTILITY_APP_SERVICE_ID = 5390'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/utility-app-development')"));
  assert.ok(previewSrc.includes('Utility App Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BusinessAudience'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('"@type": "OfferCatalog"'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes('/#/schema/organization/1'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Business Application Development Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5496, omitted 10+ Years stat, closing benefits note, 7 industries, 9 FAQs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/business-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);
  assert.ok(!rawStr.includes('10+ Years'), '10+ Years statistic must be omitted');

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'business-app-intro',
      'business-app-highlights',
      'business-app-planning-ops',
      'business-app-services',
      'business-app-benefits',
      'business-app-local',
      'business-app-predev',
      'business-app-technologies',
      'business-app-process',
      'business-app-industries',
      'business-app-faq',
      'business-app-final-cta',
    ],
  );

  // Section 1: Hero (exact H1, approved short supporting line, no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Business Application Development Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Custom business applications that simplify workflows and support business growth.',
    );
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5496 & 2 verbatim paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5496);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 2);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/bussiness-and-service.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 3 Highlights
  const highlights = sections[2];
  assert.equal(highlights.layout, 'card_grid');
  if (highlights.layout === 'card_grid') {
    assert.equal(highlights.items.length, 3);
    assert.deepEqual(
      highlights.items.map((it) => it.title),
      ['Custom Business Solutions', 'Web and Mobile Platforms', 'Kochi to Global Markets'],
    );
  }

  // Section 4: 6 Operations Planning cards
  const planningOps = sections[3];
  assert.equal(planningOps.layout, 'card_grid');
  if (planningOps.layout === 'card_grid') {
    assert.equal(planningOps.items.length, 6);
  }

  // Section 5: 9 Business App Services cards
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 9);
  }

  // Section 6: 7 Benefits + exact closing qualification rendered as a compact note
  const benefits = sections[5];
  assert.equal(benefits.layout, 'card_grid');
  if (benefits.layout === 'card_grid') {
    assert.equal(benefits.variant, 'dark');
    assert.equal(benefits.items.length, 7);
    assert.equal(
      benefits.note,
      'The actual benefits depend on the project scope, technical implementation, existing processes and user adoption. We recommend defining suitable success measures before development begins rather than assuming particular results.',
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'biz-benefits-h',
        section: { ...benefits, settings: { ...benefits.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('defining suitable success measures before development begins'));
  }

  // Section 7: 5 Local Business cards
  const local = sections[6];
  assert.equal(local.layout, 'card_grid');
  if (local.layout === 'card_grid') {
    assert.equal(local.items.length, 5);
  }

  // Section 8: 7 Pre-Development Planning stages
  const predev = sections[7];
  assert.equal(predev.layout, 'card_grid');
  if (predev.layout === 'card_grid') {
    assert.equal(predev.variant, 'dark');
    assert.equal(predev.items.length, 7);
  }

  // Section 9: 5 Technology groups
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
  }

  // Section 10: 7 Process stages in 4+3 SEO stepper layout without duplicate badges
  const proc = sections[9];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'biz-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('1. Discovery and Consultation'));
    assert.ok(html.includes('7. Maintenance and Enhancements'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 11: 7 Industry cards with descriptions via ID-scoped IconGrid
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 7);
    for (const item of industries.items) {
      assert.ok(item.text.length > 10, `industry "${item.title}" must retain its description`);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'biz-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('Healthcare and Service Providers'));
    assert.ok(html.includes('Startups, SMEs and Enterprises'));
  }

  // Section 12: 9 FAQs verbatim, includeInSchema=false, placed before Final CTA
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 9);
    assert.equal(faq.items[0].question, 'What Is Business Application Development?');
    assert.equal(faq.items[8].question, 'Does Grehasoft Serve Businesses Outside Kochi?');
  }

  // Section 13: Final CTA with both approved destinations
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, "Let's Plan Your Next Business Application");
    assert.deepEqual(finalCta.settings.cta, { label: 'Get Started', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5388 branding layout_type must stay on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5388,
    slug: 'business-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Business Application Development Service Page: /business-app-development-new preview fetches post 5388, stays noindex/nofollow, canonicalises to /business-app-development, and uses #localbusiness without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/business-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('BUSINESS_APP_SERVICE_ID = 5388'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/business-app-development')"));
  assert.ok(
    previewSrc.includes('Business Application Development Company in Kochi, Kerala | Grehasoft'),
  );
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes("'International markets'"));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('"@type": "OfferCatalog"'));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Technology Services Page: 9-section JSON parses cleanly with verbatim content, Media ID 5771, 4/7/6/5/8/9 counts, no invented tech chips, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/technology-services-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 9);
  assert.equal(sections.length, 9);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'technology-services-intro',
      'technology-business-engineering',
      'technology-capabilities',
      'technology-delivery-process',
      'technology-expertise',
      'technology-industries',
      'technology-services-faq',
      'technology-services-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.background, 'navy');
    assert.equal(hero.h1, 'Technology Services Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Custom software, connected applications and scalable digital solutions for businesses across Kerala, India and international markets.',
    );
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5771 & 3 verbatim paragraphs (retaining 10+ years general industry experience)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5771);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 3);
      assert.ok(intro.body.paragraphs[0].includes('With 10+ years of industry experience'));
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/technology-services-2.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 4 Business-Focused Engineering cards (2x2 grid)
  const bizEng = sections[2];
  assert.equal(bizEng.layout, 'card_grid');
  if (bizEng.layout === 'card_grid') {
    assert.equal(bizEng.settings.background, 'tint');
    assert.equal(bizEng.variant, 'icon');
    assert.equal(bizEng.items.length, 4);
  }

  // Section 4: 7 Engineering Capabilities (4+3 dark glass layout)
  const capabilities = sections[3];
  assert.equal(capabilities.layout, 'card_grid');
  if (capabilities.layout === 'card_grid') {
    assert.equal(capabilities.settings.background, 'navy');
    assert.equal(capabilities.variant, 'dark');
    assert.equal(capabilities.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'tech-cap-h',
        section: { ...capabilities, settings: { ...capabilities.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('Application Modernisation and Maintenance'));
  }

  // Section 5: 6 Numbered Delivery Process stages (isSeoProcess stepper, no duplicate badges)
  const proc = sections[4];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.settings.background, 'white');
    assert.equal(proc.steps.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'tech-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('1. Discovery and Requirements Analysis'));
    assert.ok(html.includes('6. Maintenance and Continuous Improvement'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 6: 5 Technology Expertise groups (prose only, zero invented chip pills)
  const tech = sections[5];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.settings.background, 'tint');
    assert.equal(tech.groups.length, 5);
    for (const g of tech.groups) {
      assert.equal(g.chips.length, 0, `group "${g.title}" must not invent chip pills`);
      assert.ok(g.text.length > 20);
    }
  }

  // Section 7: 8 Industry cards (2-col balanced grid via isFacebookAdsIndustries)
  const industries = sections[6];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.settings.background, 'white');
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'tech-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('SaaS Products and Technology Startups'));
  }

  // Section 8: 9 FAQs verbatim, includeInSchema=false
  const faq = sections[7];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.background, 'tint');
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 9);
    assert.equal(faq.items[0].question, 'What technology services does Grehasoft provide?');
    assert.equal(faq.items[8].question, 'Does Grehasoft provide post-launch support?');
  }

  // Section 9: Final CTA
  const finalCta = sections[8];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.background, 'navy');
    assert.equal(finalCta.settings.heading, "Let's Discuss Your Technology Requirements");
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5477 layout_type "main" must stay on legacy MainTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5477,
    slug: 'technology-services',
    acf: { layout_type: 'main', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Technology Services Page: /technology-services-new preview fetches post 5477, uses Pair A metadata, noindex/nofollow, canonical /technology-services, #localbusiness, and original 5-item OfferCatalog without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/technology-services-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('TECHNOLOGY_SERVICES_ID = 5477'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/technology-services')"));
  assert.ok(previewSrc.includes('Technology Services Company in Kochi, Kerala | Grehasoft'));
  assert.ok(
    previewSrc.includes(
      'Grehasoft, a technology services company in Kochi, Kerala, offers backend, frontend, database, server, cloud and workflow automation services. Discuss your project.',
    ),
  );
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 5);
  assert.ok(previewSrc.includes("name: 'Backend Development'"));
  assert.ok(previewSrc.includes("name: 'Frontend Development'"));
  assert.ok(previewSrc.includes("name: 'Databases'"));
  assert.ok(previewSrc.includes("name: 'Server & Cloud'"));
  assert.ok(previewSrc.includes("name: 'Workflow Automation'"));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('MainTemplate'));
});


test('Backend Development Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5327, 4/4/4/8/5/6/5/6/5/8/11 counts, closing notes, internal links, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/backend-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'proof',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'backend-intro',
      'backend-focus',
      'backend-local-global',
      'backend-expertise',
      'backend-business-value',
      'backend-integrations',
      'backend-strategy',
      'backend-process',
      'backend-technologies',
      'backend-industries',
      'backend-faq',
      'backend-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Backend Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5327, 2 paragraphs, 4 feature labels
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5327);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 4);
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 2);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/ChatGPT-Image-Jun-9-2026-10_11_48-AM.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 4 Focus cards
  const focus = sections[2];
  assert.equal(focus.layout, 'card_grid');
  if (focus.layout === 'card_grid') {
    assert.equal(focus.items.length, 4);
  }

  // Section 4: Local Expertise (3 paras preserving editorial clause verbatim, 4 labels, /about-us CTA, no stat)
  const localGlobal = sections[3];
  assert.equal(localGlobal.layout, 'proof');
  if (localGlobal.layout === 'proof') {
    assert.equal(localGlobal.statValue, undefined);
    assert.equal(localGlobal.statLabel, undefined);
    assert.equal(localGlobal.points.length, 4);
    assert.deepEqual(localGlobal.settings.cta, {
      label: 'Learn About Grehasoft',
      href: '/about-us',
    });
    assert.equal(localGlobal.body.kind, 'paragraphs');
    if (localGlobal.body.kind === 'paragraphs') {
      assert.equal(localGlobal.body.paragraphs.length, 3);
      assert.ok(
        localGlobal.body.paragraphs[2].includes(
          "where supported by the company's documented history",
        ),
      );
    }
  }

  // Section 5: 8 Backend Expertise cards (2-col balanced 4x2)
  const expertise = sections[4];
  assert.equal(expertise.layout, 'card_grid');
  if (expertise.layout === 'card_grid') {
    assert.equal(expertise.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'be-exp-h',
        section: { ...expertise, settings: { ...expertise.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 6: 5 Business Value cards + closing qualification note
  const bizValue = sections[5];
  assert.equal(bizValue.layout, 'card_grid');
  if (bizValue.layout === 'card_grid') {
    assert.equal(bizValue.variant, 'dark');
    assert.equal(bizValue.items.length, 5);
    assert.equal(
      bizValue.note,
      "The actual results depend on the application's design, implementation, infrastructure, workload and ongoing maintenance.",
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'be-val-h',
        section: { ...bizValue, settings: { ...bizValue.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('actual results depend on the application'));
  }

  // Section 7: Integrations (6 list items + closing qualification + /api-development-integration CTA + bullet styling)
  const integrations = sections[6];
  assert.equal(integrations.layout, 'text_band');
  if (integrations.layout === 'text_band') {
    assert.deepEqual(integrations.settings.cta, {
      label: 'API Integration Services',
      href: '/api-development-integration',
    });
    assert.equal(integrations.body.kind, 'html');
    if (integrations.body.kind === 'html') {
      assert.equal((integrations.body.html.match(/<li>/g) || []).length, 6);
      assert.ok(
        integrations.body.html.includes(
          'The scope and feasibility of each integration depend on the systems involved and their available interfaces.',
        ),
      );
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'be-int-h',
        section: { ...integrations, settings: { ...integrations.settings, eyebrow: undefined } },
      }),
    );
    // The six points render as white cards (alternating green / blue text) instead of a bullet list.
    assert.ok(!html.includes('[&amp;_ul]:list-disc'));
    assert.equal((html.match(/<li class="flex items-center rounded-2xl border border-dark\/\[0\.08\] bg-white/g) || []).length, 6);
  }

  // Section 8: 5 Backend Strategy cards + closing qualification note
  const strategy = sections[7];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 5);
    assert.equal(
      strategy.note,
      'No architecture can guarantee the complete absence of vulnerabilities or performance bottlenecks. Our objective is to address technical risks through suitable design, testing and maintenance practices.',
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'be-strat-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('No architecture can guarantee the complete absence'));
  }

  // Section 9: 6 Process steps (Step 01 - Step 06, no duplicate badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'be-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Step 01 — Business and Technical Analysis'));
    assert.ok(html.includes('Step 06 — Documentation, Support and Maintenance'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 10: 5 Technology groups with exact source-listed chips
  const tech = sections[9];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.deepEqual(tech.groups[0].chips, ['JavaScript', 'TypeScript', 'Python', 'PHP', 'Go']);
    assert.deepEqual(tech.groups[1].chips, [
      'Node.js',
      'Express.js',
      'Django',
      'Laravel',
      'FastAPI',
    ]);
    assert.deepEqual(tech.groups[2].chips, [
      'PostgreSQL',
      'MySQL',
      'MongoDB',
      'Redis',
      'DynamoDB',
    ]);
    assert.deepEqual(tech.groups[3].chips, [
      'REST APIs',
      'GraphQL',
      'OAuth 2.0',
      'JSON Web Tokens (JWT)',
      'webhooks',
    ]);
    assert.deepEqual(tech.groups[4].chips, [
      'AWS',
      'Google Cloud',
      'DigitalOcean',
      'Docker',
      'CI/CD workflows',
    ]);
  }

  // Section 11: 8 Industry cards (2-col balanced 4x2 via isFacebookAdsIndustries)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'be-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 12: 11 FAQs verbatim, includeInSchema=false
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 11);
    assert.equal(faq.items[0].question, 'What does backend development include?');
    assert.equal(faq.items[10].question, 'Does Grehasoft serve businesses outside Kochi?');
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Discuss Your Backend Development Project');
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5242 layout_type "technology" must stay on legacy TechnologyTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5242,
    slug: 'backend-development',
    acf: { layout_type: 'technology', service_sections_json: '' },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Backend Development Service Page: /backend-development-new preview fetches post 5242, stays noindex/nofollow, canonicalises to /backend-development, and uses #localbusiness + BusinessAudience without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/backend-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('BACKEND_DEVELOPMENT_SERVICE_ID = 5242'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/backend-development')"));
  assert.ok(previewSrc.includes('Backend Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BusinessAudience'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});


test('Frontend Development Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5782, 3/6/6/9/5/4/5/7/4/8/13 counts, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/frontend-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'proof',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'frontend-intro',
      'frontend-engineering',
      'frontend-local-global',
      'frontend-capabilities',
      'frontend-business-value',
      'frontend-business-solutions',
      'frontend-strategy',
      'frontend-process',
      'frontend-technologies',
      'frontend-industries',
      'frontend-faq',
      'frontend-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Frontend Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5782, 3 paragraphs, 3 metric cards
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5782);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 3);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      ['10+ Years', 'Responsive by Design', 'Modern Frontend Stack'],
    );
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 3);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/frontend-development1.webp',
      );
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 6 Engineering cards (3x2 grid)
  const engineering = sections[2];
  assert.equal(engineering.layout, 'card_grid');
  if (engineering.layout === 'card_grid') {
    assert.equal(engineering.items.length, 6);
  }

  // Section 4: Local Expertise (2 paragraphs, 6 feature items, no stat block)
  const localGlobal = sections[3];
  assert.equal(localGlobal.layout, 'proof');
  if (localGlobal.layout === 'proof') {
    assert.equal(localGlobal.statValue, undefined);
    assert.equal(localGlobal.statLabel, undefined);
    assert.equal(localGlobal.points.length, 6);
    assert.equal(localGlobal.body.kind, 'paragraphs');
    if (localGlobal.body.kind === 'paragraphs') {
      assert.equal(localGlobal.body.paragraphs.length, 2);
    }
  }

  // Section 5: 9 Capabilities + CTA
  const capabilities = sections[4];
  assert.equal(capabilities.layout, 'card_grid');
  if (capabilities.layout === 'card_grid') {
    assert.equal(capabilities.items.length, 9);
    assert.deepEqual(capabilities.settings.cta, {
      label: 'Discuss Your Frontend Requirements',
      href: '/contact-us',
    });
  }

  // Section 6: 5 Business Value cards (3+2 dark glass)
  const bizValue = sections[5];
  assert.equal(bizValue.layout, 'card_grid');
  if (bizValue.layout === 'card_grid') {
    assert.equal(bizValue.variant, 'dark');
    assert.equal(bizValue.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'fe-val-h',
        section: { ...bizValue, settings: { ...bizValue.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // Section 7: 4 Business Solutions cards (native 2x2 grid)
  const bizSolutions = sections[6];
  assert.equal(bizSolutions.layout, 'card_grid');
  if (bizSolutions.layout === 'card_grid') {
    assert.equal(bizSolutions.items.length, 4);
  }

  // Section 8: Strategy (5 bold-lead bullets + closing sentence + scoped bullet styling)
  const strategy = sections[7];
  assert.equal(strategy.layout, 'text_band');
  if (strategy.layout === 'text_band') {
    assert.equal(strategy.body.kind, 'html');
    if (strategy.body.kind === 'html') {
      assert.equal((strategy.body.html.match(/<li>/g) || []).length, 5);
      assert.ok(
        strategy.body.html.includes(
          'This approach helps align the implementation with the agreed requirements while supporting future maintenance.',
        ),
      );
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'fe-strat-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc'));
  }

  // Section 9: 7 Process stages (Stage 01 - Stage 07, 4+3 stepper, no duplicate badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'fe-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Stage 01 — Requirement Analysis'));
    assert.ok(html.includes('Stage 07 — Launch and Support'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 10: 4 Technology groups with exact source-listed chips
  const tech = sections[9];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 4);
    assert.deepEqual(tech.groups[0].chips, ['React.js', 'Next.js', 'JavaScript', 'TypeScript']);
    assert.deepEqual(tech.groups[1].chips, ['HTML5', 'CSS3', 'SCSS', 'Bootstrap', 'Tailwind CSS']);
    assert.deepEqual(tech.groups[2].chips, ['Redux', 'Context API', 'Vite', 'Webpack', 'Git']);
    assert.deepEqual(tech.groups[3].chips, [
      'Figma-to-HTML',
      'Figma-to-React',
      'design-system integration',
      'component-based development',
    ]);
  }

  // Section 11: 8 Industry cards (4x2 balanced grid)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'fe-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 12: 13 FAQs verbatim, includeInSchema=false
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 13);
    assert.equal(faq.items[0].question, 'What is frontend development?');
    assert.equal(faq.items[12].question, 'How do I choose a frontend development agency in Kochi?');
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, "Let's Plan Your Frontend Development Project");
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5300 layout_type "technology" stays on legacy TechnologyTemplate even when JSON exists
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5300,
    slug: 'frontend-development',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Frontend Development Service Page: /frontend-development-new preview fetches post 5300, stays noindex/nofollow, canonicalises to /frontend-development, and uses #localbusiness + Worldwide without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/frontend-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('FRONTEND_DEVELOPMENT_SERVICE_ID = 5300'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/frontend-development')"));
  assert.ok(previewSrc.includes('Frontend Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes("'Worldwide'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});


test('Database Development Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5329, omitted editor note, 4/5/6/8/5/4/7/4/10/10 counts, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/database-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);
  assert.ok(
    !rawStr.includes('Use these four cards in place of the generic differentiator cards'),
    'internal editor instruction must be excluded from published content',
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'database-intro',
      'database-approach',
      'database-business-solutions',
      'database-engineering',
      'database-services',
      'database-benefits',
      'database-architecture-decisions',
      'database-process',
      'database-technologies',
      'database-industries',
      'database-faq',
      'database-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Database Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5329 & 2 verbatim paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5329);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 2);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/database.webp',
      );
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 4 Approach cards (native 2x2 grid)
  const approach = sections[2];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.items.length, 4);
  }

  // Section 4: 5 Business Solutions cards (3+2 dark glass)
  const bizSolutions = sections[3];
  assert.equal(bizSolutions.layout, 'card_grid');
  if (bizSolutions.layout === 'card_grid') {
    assert.equal(bizSolutions.variant, 'dark');
    assert.equal(bizSolutions.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'db-sol-h',
        section: { ...bizSolutions, settings: { ...bizSolutions.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // Section 5: 6 Engineering cards (3x2 grid)
  const engineering = sections[4];
  assert.equal(engineering.layout, 'card_grid');
  if (engineering.layout === 'card_grid') {
    assert.equal(engineering.items.length, 6);
  }

  // Section 6: 8 Services cards (2-col balanced 4x2 grid)
  const services = sections[5];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'db-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 7: 5 Benefit cards (3+2 dark glass)
  const benefits = sections[6];
  assert.equal(benefits.layout, 'card_grid');
  if (benefits.layout === 'card_grid') {
    assert.equal(benefits.variant, 'dark');
    assert.equal(benefits.items.length, 5);
  }

  // Section 8: 4 Architecture Decision cards (native 2x2 grid)
  const decisions = sections[7];
  assert.equal(decisions.layout, 'card_grid');
  if (decisions.layout === 'card_grid') {
    assert.equal(decisions.items.length, 4);
  }

  // Section 9: 7 Process stages (Step 1 - Step 7, 4+3 stepper, no duplicate badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'db-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Step 1 — Requirements Analysis'));
    assert.ok(html.includes('Step 7 — Deployment and Support'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 10: 4 Technology groups with exact chips (Group 4 has 5 capability chips and empty prose)
  const tech = sections[9];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 4);
    assert.deepEqual(tech.groups[0].chips, [
      'MySQL',
      'PostgreSQL',
      'MariaDB',
      'Microsoft SQL Server',
    ]);
    assert.deepEqual(tech.groups[1].chips, [
      'MongoDB',
      'Redis',
      'Firebase Realtime Database',
      'Amazon DynamoDB',
    ]);
    assert.deepEqual(tech.groups[2].chips, ['AWS RDS', 'Google Cloud SQL', 'Azure database services']);
    assert.equal(tech.groups[3].text, '');
    assert.deepEqual(tech.groups[3].chips, [
      'Schema design and data modelling',
      'Query optimization and indexing',
      'Database migration and validation',
      'Backup and recovery planning',
      'Database integration and maintenance',
    ]);
  }

  // Section 11: 10 Industry cards with descriptions (balanced 5x2 grid)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    for (const item of industries.items) {
      assert.ok(item.text.length > 10, `industry "${item.title}" must retain its description`);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'db-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 12: 10 FAQs verbatim, includeInSchema=false
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 10);
    assert.equal(faq.items[0].question, 'What is database development?');
    assert.equal(faq.items[9].question, 'Does Grehasoft provide database development outside Kochi?');
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(
      finalCta.settings.heading,
      'Need a Database Built Around Your Business Requirements?',
    );
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Database Project',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5324 layout_type "technology" stays on legacy TechnologyTemplate even when JSON exists
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5324,
    slug: 'database-development',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Database Development Service Page: /database-development-new preview fetches post 5324, stays noindex/nofollow, canonicalises to /database-development, and uses #localbusiness + 7 serviceTypes + Worldwide without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/database-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('DATABASE_DEVELOPMENT_SERVICE_ID = 5324'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/database-development')"));
  assert.ok(previewSrc.includes('Database Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes("'Custom Database Development'"));
  assert.ok(previewSrc.includes("'Database Management and Maintenance'"));
  assert.ok(previewSrc.includes("'Worldwide'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});


test('Server & Cloud Solutions Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5330, 3 badges, Section 3 titled note, 6/6/8/6/6/6/7/4/8/10 counts, cleaned FAQ 3, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/server-cloud-solutions-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);
  assert.ok(
    !rawStr.includes(
      'The final list should include only platforms for which Grehasoft currently provides relevant implementation or management services.',
    ),
    'FAQ 3 internal editorial instruction must not be published',
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'text_band',
      'text_band',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'cloud-intro',
      'cloud-engineering',
      'cloud-planning',
      'cloud-services',
      'cloud-business-value',
      'cloud-local-expertise',
      'cloud-consulting',
      'cloud-process',
      'cloud-technologies',
      'cloud-industries',
      'cloud-faq',
      'cloud-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Server & Cloud Solutions Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5330, 2 paragraphs, 3 proof-point badges
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5330);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 3);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      [
        '10+ Years of Technology Experience',
        'Cloud Infrastructure & Migration',
        'Kochi-Based Service Delivery',
      ],
    );
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 2);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/server.webp',
      );
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 6 Engineering cards + Planning Beyond Deployment titled note
  const engineering = sections[2];
  assert.equal(engineering.layout, 'card_grid');
  if (engineering.layout === 'card_grid') {
    assert.equal(engineering.items.length, 6);
    assert.ok(engineering.note?.startsWith('Planning Beyond Deployment\n'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'sc-eng-h',
        section: { ...engineering, settings: { ...engineering.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('>Planning Beyond Deployment<'));
    assert.ok(html.includes('A cloud environment needs appropriate operational arrangements'));
  }

  // Section 4: 6 Planning cards
  const planning = sections[3];
  assert.equal(planning.layout, 'card_grid');
  if (planning.layout === 'card_grid') {
    assert.equal(planning.items.length, 6);
  }

  // Section 5: 8 Service cards (2-col balanced 4x2 grid)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'sc-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Sections 6, 7, 8: TextBands each with 6 bullet points and scoped bullet styling
  for (const idx of [5, 6, 7]) {
    const band = sections[idx];
    assert.equal(band.layout, 'text_band');
    if (band.layout === 'text_band') {
      assert.equal(band.body.kind, 'html');
      if (band.body.kind === 'html') {
        assert.equal((band.body.html.match(/<li>/g) || []).length, 6);
      }
      const html = renderToStaticMarkup(
        React.createElement(TextBand, {
          headingId: `sc-tb-${idx}`,
          section: { ...band, settings: { ...band.settings, eyebrow: undefined } },
        }),
      );
      if (idx === 5) {
        // Section 6 (cloud-business-value, navy) shows its six "Title: description" points as feature cards.
        assert.ok(!html.includes('[&amp;_ul]:list-disc'));
        assert.equal((html.match(/<li class="flex h-full flex-col rounded-2xl border bg-\[#0B0A5C\]/g) || []).length, 6);
      } else {
        // Sections 7 and 8 (cloud-local-expertise, cloud-consulting) show their six points as a card grid.
        assert.ok(!html.includes('[&amp;_ul]:list-disc'));
        assert.ok(html.includes('grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3'));
        assert.equal((html.match(/<li class="flex items-center gap-3 rounded-2xl border/g) || []).length, 6);
      }
    }
  }

  // Section 9: 7 Process stages (Stage 01 - Stage 07, 4+3 stepper, no duplicate badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'sc-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Stage 01 — Infrastructure Assessment'));
    assert.ok(html.includes('Stage 07 — Ongoing Management and Optimization'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 10: 4 Technology groups preserving where supported qualifications and empty prose
  const tech = sections[9];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 4);
    for (const g of tech.groups) {
      assert.equal(g.text, '');
    }
    assert.deepEqual(tech.groups[0].chips, [
      'Amazon Web Services (AWS)',
      'Microsoft Azure',
      'Google Cloud Platform (GCP)',
      'DigitalOcean (where supported)',
    ]);
    assert.deepEqual(tech.groups[1].chips, [
      'Cloud hosting',
      'VPS hosting',
      'Dedicated servers',
      'Managed cloud hosting',
      'Hybrid cloud environments (where supported)',
      'Multi-cloud deployments (where supported)',
    ]);
    assert.deepEqual(tech.groups[2].chips, [
      'Docker',
      'Kubernetes',
      'Jenkins',
      'GitHub Actions',
      'CI/CD pipelines',
      'Infrastructure automation',
    ]);
    assert.deepEqual(tech.groups[3].chips, [
      'Server monitoring',
      'Cloud security management',
      'Backup and recovery processes',
      'Performance optimization',
      'Infrastructure configuration reviews',
    ]);
  }

  // Section 11: 8 Label-only Industry items (no empty <p> tags rendered)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    for (const item of industries.items) {
      assert.equal(item.text, '');
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'sc-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('mt-2.5 text-sm leading-relaxed'));
  }

  // Section 12: 10 FAQs in original order, FAQ 3 cleaned, includeInSchema=false
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 10);
    assert.equal(faq.items[0].question, 'What server and cloud solutions does Grehasoft provide?');
    assert.equal(faq.items[2].question, 'Which cloud platforms does Grehasoft support?');
    assert.equal(
      faq.items[2].answer,
      'The page lists AWS, Microsoft Azure, Google Cloud Platform and DigitalOcean.',
    );
    assert.equal(faq.items[9].question, 'How much do server and cloud solutions cost?');
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(
      finalCta.settings.heading,
      'Plan Your Server & Cloud Infrastructure with Grehasoft',
    );
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Cloud Requirements',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5325 layout_type "technology" stays on legacy TechnologyTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5325,
    slug: 'server-cloud-solutions',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Server & Cloud Solutions Service Page: /server-cloud-solutions-new preview fetches post 5325, stays noindex/nofollow, canonicalises to /server-cloud-solutions, and uses #localbusiness + BusinessAudience without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/server-cloud-solutions-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SERVER_CLOUD_SERVICE_ID = 5325'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/server-cloud-solutions')"));
  assert.ok(previewSrc.includes('Server & Cloud Solutions Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BusinessAudience'));
  assert.ok(previewSrc.includes("'International markets'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});


test('Workflow Automation Service Page: 11-section JSON parses cleanly with verbatim content, Media ID 5331, 2/6/8/6/4/7/5/8/12 counts, prose-only tech groups, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/workflow-automation-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 11);
  assert.equal(sections.length, 11);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'process_steps',
      'tech_groups',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'workflow-intro',
      'workflow-approach',
      'workflow-services',
      'workflow-efficiency',
      'workflow-local-global',
      'workflow-process',
      'workflow-technologies',
      'workflow-industries',
      'workflow-faq',
      'workflow-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Workflow Automation Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5331, 3 paragraphs, 2 intro items
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5331);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 2);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      ['Custom Workflows', 'Connected Systems'],
    );
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 3);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/workflow.webp',
      );
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: 6 Approach cards
  const approach = sections[2];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.items.length, 6);
  }

  // Section 4: 8 Service cards (2-col balanced 4x2 grid)
  const services = sections[3];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'wf-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 5: 6 Efficiency cards
  const efficiency = sections[4];
  assert.equal(efficiency.layout, 'card_grid');
  if (efficiency.layout === 'card_grid') {
    assert.equal(efficiency.items.length, 6);
  }

  // Section 6: 4 Local-to-Global paragraphs
  const localGlobal = sections[5];
  assert.equal(localGlobal.layout, 'text_band');
  if (localGlobal.layout === 'text_band') {
    assert.equal(localGlobal.body.kind, 'paragraphs');
    if (localGlobal.body.kind === 'paragraphs') {
      assert.equal(localGlobal.body.paragraphs.length, 4);
    }
  }

  // Section 7: 7 Process stages (01 - 07, 4+3 stepper, no duplicate badges)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'wf-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('01 — Business Process Assessment'));
    assert.ok(html.includes('07 — Monitoring and Improvement'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 8: 5 Technology groups (prose-only, zero invented chips)
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    for (const g of tech.groups) {
      assert.equal(g.chips.length, 0, `group "${g.title}" must not invent chip pills`);
      assert.ok(g.text.length > 20);
    }
  }

  // Section 9: 8 Industry cards with descriptions (balanced 4x2 grid)
  const industries = sections[8];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    for (const item of industries.items) {
      assert.ok(item.text.length > 20, `industry "${item.title}" must retain its description`);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'wf-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 10: 12 FAQs verbatim, includeInSchema=false
  const faq = sections[9];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.items[0].question, 'What is workflow automation?');
    assert.equal(faq.items[11].question, 'Do you provide ongoing workflow automation support?');
  }

  // Section 11: Final CTA
  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(
      finalCta.settings.heading,
      'Ready to Turn Manual Tasks Into Automated Workflows?',
    );
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Workflow',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5326 layout_type "technology" stays on legacy TechnologyTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5326,
    slug: 'workflow-automation',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Workflow Automation Service Page: /workflow-automation-new preview fetches post 5326, stays noindex/nofollow, canonicalises to /workflow-automation, and uses #localbusiness + 6 serviceTypes + 8-item OfferCatalog without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/workflow-automation-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('WORKFLOW_AUTOMATION_SERVICE_ID = 5326'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/workflow-automation')"));
  assert.ok(previewSrc.includes('Workflow Automation Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(previewSrc.includes("'Workflow Automation Software Development'"));
  assert.ok(previewSrc.includes("'International markets'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});


test('Web Application Development Service Page: 12-section JSON parses cleanly with verbatim content, Media ID 5759, excluded editorial note, 8/8/6/6/6/5/7/10/10 counts, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/custom-web-app-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);
  assert.ok(
    !rawStr.includes('Publish only technologies that Grehasoft genuinely supports and can deliver.'),
    'internal editorial instruction must not be published',
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'webapp-intro',
      'webapp-approach',
      'webapp-expertise',
      'webapp-business-impact',
      'webapp-use-cases',
      'webapp-planning',
      'webapp-technologies',
      'webapp-process',
      'webapp-industries',
      'webapp-faq',
      'webapp-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Web Application Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5759 & 2 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5759);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 2);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/custom-web-app.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Sections 3 & 4: 8 cards each in 2-col balanced 4x2 grid
  for (const idx of [2, 3]) {
    const grid = sections[idx];
    assert.equal(grid.layout, 'card_grid');
    if (grid.layout === 'card_grid') {
      assert.equal(grid.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `wa-grid-${idx}`,
          section: { ...grid, settings: { ...grid.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Sections 5, 6, 7: 6 cards each in 3x2 grid
  for (const idx of [4, 5, 6]) {
    const grid = sections[idx];
    assert.equal(grid.layout, 'card_grid');
    if (grid.layout === 'card_grid') {
      assert.equal(grid.items.length, 6);
    }
  }

  // Section 8: 5 Technology groups + customer-facing closing sentence; groups 4 & 5 have zero chips
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.ok(
      tech.settings.intro?.includes(
        'Technology selection should be confirmed during project planning.',
      ),
    );
    assert.equal(tech.groups.length, 5);
    assert.deepEqual(tech.groups[0].chips, [
      'React.js',
      'Next.js',
      'JavaScript',
      'TypeScript',
      'HTML5',
      'CSS3',
    ]);
    assert.deepEqual(tech.groups[1].chips, [
      'Node.js',
      'Express.js',
      'Python',
      'Django',
      'PHP',
      'Laravel',
    ]);
    assert.deepEqual(tech.groups[2].chips, ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis']);
    assert.equal(tech.groups[3].chips.length, 0);
    assert.equal(tech.groups[4].chips.length, 0);
  }

  // Section 9: 7 Process stages (Stage 01 - Stage 07, 4+3 stepper, no duplicate badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'wa-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Stage 01 — Discovery and Consultation'));
    assert.ok(html.includes('Stage 07 — Maintenance and Enhancements'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 10: 10 Industry cards with descriptions (balanced 5x2 grid)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    for (const item of industries.items) {
      assert.ok(item.text.length > 20, `industry "${item.title}" must retain its description`);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'wa-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 11: 10 FAQs verbatim, includeInSchema=false
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 10);
    assert.equal(faq.items[0].question, 'What is custom web application development?');
    assert.equal(faq.items[9].question, 'Does Grehasoft provide maintenance after launch?');
  }

  // Section 12: Final CTA
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(
      finalCta.settings.heading,
      "Let's Turn Your Business Requirements Into a Web Application",
    );
    assert.deepEqual(finalCta.settings.cta, { label: 'Discuss Your Project', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5375 layout_type "branding" stays on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5375,
    slug: 'custom-web-app-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Web Application Development Service Page: /custom-web-app-development-new preview fetches post 5375, stays noindex/nofollow, canonicalises to /custom-web-app-development, and uses #localbusiness + 8-item OfferCatalog without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/custom-web-app-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('CUSTOM_WEB_APP_SERVICE_ID = 5375'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/custom-web-app-development')"));
  assert.ok(previewSrc.includes('Web Application Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(previewSrc.includes("'Learning Management System (LMS) Development'"));
  assert.ok(previewSrc.includes("'International markets'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('ERP Software Development Service Page: 13-section JSON parses cleanly with verbatim content, Media ID 5745, 6/6/5/8/6/8/9/6/5/7/12 counts, Group 5 zero chips, CTAs, and scoped layouts', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/erp-software-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'icon_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'faq',
      'final_cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'erp-intro',
      'erp-approach',
      'erp-local-global',
      'erp-services',
      'erp-when-to-consider',
      'erp-modules',
      'erp-industries',
      'erp-scope-strategy',
      'erp-technologies',
      'erp-process',
      'erp-faq',
      'erp-final-cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'ERP Software Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5745, 3 paragraphs, 6 capability cards
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5745);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 6);
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 3);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/erp-solutions.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3, 6, 9: 6 cards each in 3x2 grid
  for (const idx of [2, 5, 8]) {
    const grid = sections[idx];
    assert.equal(grid.layout, 'card_grid');
    if (grid.layout === 'card_grid') {
      assert.equal(grid.items.length, 6);
    }
  }

  // Section 4: 5 Local/Global cards in 3+2 dark glass layout
  const localGlobal = sections[3];
  assert.equal(localGlobal.layout, 'card_grid');
  if (localGlobal.layout === 'card_grid') {
    assert.equal(localGlobal.variant, 'dark');
    assert.equal(localGlobal.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'erp-lg-h',
        section: { ...localGlobal, settings: { ...localGlobal.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // Sections 5 & 7: 8 cards each in 2-col balanced 4x2 grid
  for (const idx of [4, 6]) {
    const grid = sections[idx];
    assert.equal(grid.layout, 'card_grid');
    if (grid.layout === 'card_grid') {
      assert.equal(grid.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `erp-grid-${idx}`,
          section: { ...grid, settings: { ...grid.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 8: 9 Industry cards in balanced 3x3 grid (isStaticHtmlBusinessTypes)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 9);
    for (const item of industries.items) {
      assert.ok(item.text.length > 20, `industry "${item.title}" must retain its description`);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'erp-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 10: 5 Technology groups; Groups 1-4 exact chips, Group 5 zero chips
  const tech = sections[9];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.deepEqual(tech.groups[0].chips, [
      'React.js',
      'Next.js',
      'JavaScript',
      'TypeScript',
      'HTML5',
      'CSS3',
    ]);
    assert.deepEqual(tech.groups[1].chips, [
      'Node.js',
      'Express.js',
      'Python',
      'Django',
      'PHP',
      'Laravel',
    ]);
    assert.deepEqual(tech.groups[2].chips, ['MySQL', 'PostgreSQL', 'MongoDB']);
    assert.deepEqual(tech.groups[3].chips, [
      'AWS',
      'Microsoft Azure',
      'Google Cloud Platform',
      'Docker',
      'Kubernetes',
    ]);
    assert.ok(tech.groups[3].text.includes('where appropriate'));
    assert.equal(tech.groups[4].chips.length, 0);
    assert.ok(tech.groups[4].text.includes('where supported'));
  }

  // Section 11: 7 Process stages (Stage 01 - Stage 07, 4+3 stepper, no duplicate badges)
  const proc = sections[10];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'erp-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Stage 01 — Business Consultation'));
    assert.ok(html.includes('Stage 07 — Maintenance and Support'));
    assert.ok(!html.includes('>01<'));
  }

  // Section 12: 12 FAQs verbatim, includeInSchema=false
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.items[0].question, 'What is ERP software?');
    assert.equal(faq.items[11].question, 'Does Grehasoft provide ERP development outside Kerala?');
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.heading, 'Discuss Your ERP Development Requirements');
    assert.deepEqual(finalCta.settings.cta, { label: 'Get in Touch', href: '/contact-us' });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5376 layout_type "branding" stays on legacy BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5376,
    slug: 'erp-software-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('ERP Software Development Service Page: /erp-software-development-new preview fetches post 5376, stays noindex/nofollow, canonicalises to /erp-software-development, and uses #localbusiness + 3 serviceTypes without OfferCatalog or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/erp-software-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('ERP_SOFTWARE_SERVICE_ID = 5376'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/erp-software-development')"));
  assert.ok(previewSrc.includes('ERP Software Development Company in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes("'Custom ERP Software Development'"));
  assert.ok(previewSrc.includes("'ERP Implementation Services'"));
  assert.ok(previewSrc.includes("'ERP Software Integration'"));
  assert.ok(previewSrc.includes("'International markets'"));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('service.acf'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('CRM Software Development Service Page: 12-section JSON parses cleanly with Media ID 5760, exact item counts, scoped component layouts, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/crm-software-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'crm-intro',
      'crm-capabilities',
      'crm-workflows',
      'crm-services',
      'crm-suitability',
      'crm-planning',
      'crm-technologies',
      'crm-process',
      'crm-industries',
      'crm-faq',
      'crm-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'CRM Software Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: Intro MediaFeatures (Media ID 5760, 2 paragraphs, 4 label-only capability items)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5760);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 4);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      [
        'Workflow-Based Customization',
        'Centralized Customer Data',
        'Business System Integration',
        'Flexible CRM Modules',
      ],
    );
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/crm-system.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: Core CRM Capabilities (8 cards, scoped 2-col 4x2 layout)
  const capabilities = sections[2];
  assert.equal(capabilities.layout, 'card_grid');
  if (capabilities.layout === 'card_grid') {
    assert.equal(capabilities.items.length, 8);
    assert.ok(
      capabilities.items[6].text.includes('where those capabilities fit the project'),
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'crm-cap-h',
        section: { ...capabilities, settings: { ...capabilities.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Built Around Business Requirements (5 cards, dark 3+2)
  const workflows = sections[3];
  assert.equal(workflows.layout, 'card_grid');
  if (workflows.layout === 'card_grid') {
    assert.equal(workflows.variant, 'dark');
    assert.equal(workflows.items.length, 5);
  }

  // Section 5: CRM Development Services (8 cards, scoped 2-col 4x2 layout)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'crm-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 6: When Custom CRM Makes Sense (text_band split, 2 paragraphs + 6 bullets, scoped list styling)
  const suitability = sections[5];
  assert.equal(suitability.layout, 'text_band');
  if (suitability.layout === 'text_band') {
    assert.equal(suitability.variant, 'split');
    assert.equal(suitability.body.kind, 'html');
    if (suitability.body.kind === 'html') {
      assert.equal((suitability.body.html.match(/<p>/g) || []).length, 2);
      assert.equal((suitability.body.html.match(/<li>/g) || []).length, 6);
      assert.ok(
        suitability.body.html.includes(
          'Ready-made CRM software may be the more practical choice when its existing features already meet your requirements.',
        ),
      );
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'crm-suit-h',
        section: { ...suitability, settings: { ...suitability.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc'));
  }

  // Section 7: Planning Methodology (6 cards, default 3x2)
  const planning = sections[6];
  assert.equal(planning.layout, 'card_grid');
  if (planning.layout === 'card_grid') {
    assert.equal(planning.items.length, 6);
  }

  // Section 8: CRM Technologies (5 groups, Group 5 prose-only)
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(tech.groups[0].chips.length > 0);
    assert.ok(tech.groups[1].chips.length > 0);
    assert.ok(tech.groups[2].chips.length > 0);
    assert.ok(tech.groups[3].chips.length > 0);
    assert.equal(tech.groups[4].title, 'CRM Functionality and Integrations');
    assert.deepEqual(tech.groups[4].chips, []);
  }

  // Section 9: Development Process (7 stages, 4+3 stepper, no duplicate floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'crm-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 10: Industries (10 cards, 2-col 5x2 layout)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    assert.ok(
      industries.items[2].text.includes('clearly defined data-access and handling requirements'),
    );
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'crm-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // Section 11: FAQ (11 Q&As, no duplicate eyebrow, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items[0].question, 'What is custom CRM software?');
    assert.equal(faq.items[10].question, 'Can a CRM application be accessed on mobile devices?');
  }

  // Section 12: Final CTA (2 paragraphs, approved CTA links)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, "LET'S PLAN YOUR CRM PROJECT");
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your CRM Project',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5377 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5377,
    slug: 'crm-software-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('CRM Software Development Service Page: /crm-software-development-new preview fetches post 5377, stays noindex/nofollow, canonical /crm-software-development, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/crm-software-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('CRM_SOFTWARE_SERVICE_ID = 5377'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/crm-software-development')"));
  assert.ok(previewSrc.includes('CRM Software Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('Custom CRM Software Development Services'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes('BusinessAudience'));
  assert.ok(previewSrc.includes("'@type': 'State', name: 'Kerala'"));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('LMS Development Service Page: 12-section JSON parses cleanly with Media ID 5761, exact counts, scoped layouts, label-only industries, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/lms-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'lms-intro',
      'lms-approach',
      'lms-learning-models',
      'lms-services',
      'lms-benefits',
      'lms-planning',
      'lms-technologies',
      'lms-process',
      'lms-industries',
      'lms-faq',
      'lms-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Editorial notes excluded from visible page content
  assert.ok(!rawStr.includes('Section 6: Benefits'));
  assert.ok(!rawStr.includes('Use the existing industry grid'));
  assert.ok(!rawStr.includes('Keep each question as an H3'));

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'LMS Development Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5761 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5761);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/lms-platform.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: LMS Approach (8 cards, scoped 2-col 4x2)
  const approach = sections[2];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lms-app-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Learning Models (5 cards, dark 3+2)
  const models = sections[3];
  assert.equal(models.layout, 'card_grid');
  if (models.layout === 'card_grid') {
    assert.equal(models.variant, 'dark');
    assert.equal(models.items.length, 5);
  }

  // Section 5: LMS Services (8 cards, scoped 2-col 4x2)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lms-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 6: Benefits (6 cards, automatic 3x2)
  const benefits = sections[5];
  assert.equal(benefits.layout, 'card_grid');
  if (benefits.layout === 'card_grid') {
    assert.equal(benefits.items.length, 6);
    assert.equal(benefits.settings.eyebrow, 'Built Around Your Requirements');
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lms-ben-h',
        section: { ...benefits, settings: { ...benefits.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 7: Planning (6 cards, automatic 3x2)
  const planning = sections[6];
  assert.equal(planning.layout, 'card_grid');
  if (planning.layout === 'card_grid') {
    assert.equal(planning.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lms-plan-h',
        section: { ...planning, settings: { ...planning.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 8: Tech Groups (5 groups, verbatim wording, Group 5 prose-only)
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(
      tech.settings.intro?.includes(
        'Grehasoft should select the technology stack according to the approved project requirements',
      ),
    );
    assert.ok(tech.groups[0].chips.length > 0);
    assert.ok(tech.groups[1].chips.length > 0);
    assert.ok(tech.groups[2].chips.length > 0);
    assert.ok(tech.groups[3].chips.length > 0);
    assert.equal(tech.groups[4].title, 'Third-Party Integrations');
    assert.deepEqual(tech.groups[4].chips, []);
    assert.ok(tech.groups[4].text.includes('subject to API availability and project scope'));
  }

  // Section 9: Process (7 stages, 4+3 stepper, no duplicate floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'lms-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 10: Industries (10 label-only items, 2-col 5x2, no empty description <p>)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    assert.ok(industries.items.every((it) => it.text === ''));
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'lms-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    // Only the section intro <p> should exist, no empty card description <p> tags
    assert.equal((html.match(/<p /g) || []).length, 1);
  }

  // Section 11: FAQ (13 Q&As, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 13);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is a Learning Management System (LMS)?');
    assert.equal(
      faq.items[12].question,
      'Can Grehasoft develop LMS platforms for international clients?',
    );
  }

  // Section 12: Final CTA (2 paragraphs, approved CTA labels and destinations)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, "Let's Build Your Learning Platform");
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Start Your LMS Project',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5378 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5378,
    slug: 'lms-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('LMS Development Service Page: /lms-development-new preview fetches post 5378, stays noindex/nofollow, canonical /lms-development, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/lms-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('LMS_DEVELOPMENT_SERVICE_ID = 5378'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/lms-development')"));
  assert.ok(previewSrc.includes('LMS Development Company in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes('Custom LMS Development Services'));
  assert.ok(previewSrc.includes('Learning Management System Development'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Booking System Development Service Page: 12-section JSON parses cleanly with Media ID 5763, exact counts, prose-only tech groups 4 & 5, scoped layouts, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/booking-system-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'booking-intro',
      'booking-features',
      'booking-experience',
      'booking-services',
      'booking-business-value',
      'booking-architecture',
      'booking-technologies',
      'booking-process',
      'booking-industries',
      'booking-faq',
      'booking-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Booking System Development Company in Kochi');
    assert.equal(
      hero.subtitle,
      'Custom booking and reservation software built around your business workflow.',
    );
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5763 + 3 paragraphs + JSON-only alt text
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5763);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/booking-system.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: Core Booking Features (8 cards, 2-col 4x2, qualifications preserved)
  const features = sections[2];
  assert.equal(features.layout, 'card_grid');
  if (features.layout === 'card_grid') {
    assert.equal(features.items.length, 8);
    assert.ok(features.items[0].text.includes('according to the agreed rules'));
    assert.ok(features.items[2].text.includes("subject to the selected provider's capabilities"));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bk-feat-h',
        section: { ...features, settings: { ...features.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Customer Booking Experience (4 cards, 2-col 2x2)
  const experience = sections[3];
  assert.equal(experience.layout, 'card_grid');
  if (experience.layout === 'card_grid') {
    assert.equal(experience.items.length, 4);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bk-exp-h',
        section: { ...experience, settings: { ...experience.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 5: Booking Development Services (8 cards, 2-col 4x2)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bk-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 6: Business Value (5 cards, dark 3+2)
  const value = sections[5];
  assert.equal(value.layout, 'card_grid');
  if (value.layout === 'card_grid') {
    assert.equal(value.variant, 'dark');
    assert.equal(value.items.length, 5);
    assert.ok(value.items[4].text.includes('within the capabilities of the agreed architecture'));
  }

  // Section 7: Solution Architecture (5 cards, white icon 2-col with centered 5th card)
  const arch = sections[6];
  assert.equal(arch.layout, 'card_grid');
  if (arch.layout === 'card_grid') {
    assert.equal(arch.variant, 'icon');
    assert.equal(arch.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'bk-arch-h',
        section: { ...arch, settings: { ...arch.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(html.includes('md:col-span-2'));
  }

  // Section 8: Technology and Integrations (5 groups; Groups 4 & 5 prose-only, no invented vendors)
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.ok(tech.groups[0].chips.length > 0);
    assert.ok(tech.groups[1].chips.length > 0);
    assert.ok(tech.groups[2].chips.length > 0);
    assert.equal(tech.groups[3].title, 'Cloud and Deployment Infrastructure');
    assert.deepEqual(tech.groups[3].chips, []);
    assert.equal(tech.groups[4].title, 'Third-Party Integrations');
    assert.deepEqual(tech.groups[4].chips, []);
    assert.ok(tech.groups[4].text.includes('where required and technically supported'));
  }

  // Section 9: Process (7 stages, 4+3 stepper without floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'bk-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 10: Industries (8 cards with descriptions, 2-col 4x2)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    assert.ok(industries.items.every((it) => it.text.length > 10));
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'bk-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // Section 11: FAQ (10 exact Q&As, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is a booking management system?');
    assert.equal(faq.items[9].question, 'Does Grehasoft provide maintenance after launch?');
  }

  // Section 12: Final CTA (1 paragraph, approved CTA targets)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, 'PLAN YOUR BOOKING PLATFORM');
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Contact Grehasoft',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5379 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5379,
    slug: 'booking-system-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Booking System Development Service Page: /booking-system-development-new preview fetches post 5379, stays noindex/nofollow, canonical /booking-system-development, and uses approved schema graph with 6-item OfferCatalog', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/booking-system-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('BOOKING_SYSTEM_SERVICE_ID = 5379'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/booking-system-development')"));
  assert.ok(previewSrc.includes('Booking System Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("alternateName: 'Custom Booking Software Development'"));
  assert.ok(previewSrc.includes("serviceType: 'Custom Booking System Development'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 6);
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Inventory Management Software Service Page: 10-section JSON parses cleanly with Media ID 5764, exact counts, FAQ eyebrow/H3 semantics, scoped layouts, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/inventory-management-software-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 10);
  assert.equal(sections.length, 10);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'inventory-intro',
      'inventory-challenges',
      'inventory-features',
      'inventory-integrations',
      'inventory-industries',
      'inventory-process',
      'inventory-why-grehasoft',
      'inventory-faq',
      'inventory-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'icon_grid',
      'process_steps',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.eyebrow, 'Inventory Management');
    assert.equal(hero.h1, 'Inventory Management Software Development Company in Kochi');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5764, 2 intro paragraphs + 2 H3 feature subsections
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5764);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.settings.eyebrow, 'CUSTOM SOFTWARE SOLUTIONS');
    assert.equal(intro.items.length, 2);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      [
        'Inventory Software Designed Around Your Business Processes',
        'Custom Inventory Systems for Changing Business Needs',
      ],
    );
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/inventory-management.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: Challenges (4 cards, 2-col 2x2)
  const challenges = sections[2];
  assert.equal(challenges.layout, 'card_grid');
  if (challenges.layout === 'card_grid') {
    assert.equal(challenges.items.length, 4);
    assert.ok(challenges.items[0].text.includes("according to the system's configuration"));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'inv-chal-h',
        section: { ...challenges, settings: { ...challenges.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Features (8 cards, 2-col 4x2)
  const features = sections[3];
  assert.equal(features.layout, 'card_grid');
  if (features.layout === 'card_grid') {
    assert.equal(features.items.length, 8);
    assert.ok(
      features.items[4].text.includes('using compatible scanning hardware and software'),
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'inv-feat-h',
        section: { ...features, settings: { ...features.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 5: Integrations (3 cards, native dark 3-col)
  const integrations = sections[4];
  assert.equal(integrations.layout, 'card_grid');
  if (integrations.layout === 'card_grid') {
    assert.equal(integrations.variant, 'dark');
    assert.equal(integrations.items.length, 3);
    assert.ok(
      integrations.items[0].text.includes(
        'depends on the connected platform, available APIs and required data flows',
      ),
    );
  }

  // Section 6: Industries (4 cards with descriptions, 2-col 2x2)
  const industries = sections[5];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 4);
    assert.ok(industries.items.every((it) => it.text.length > 10));
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'inv-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // Section 7: Process (5 numbered stages, stepper without floating badges)
  const proc = sections[6];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 5);
    assert.equal(proc.steps[0].title, '1. Requirements Analysis and Workflow Mapping');
    assert.equal(proc.steps[4].title, '5. Deployment and Ongoing Maintenance');
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'inv-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 8: Why Grehasoft (4 cards, 2-col 2x2, exact experience wording preserved)
  const why = sections[7];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.items.length, 4);
    assert.equal(why.items[0].title, 'Over a Decade of Software Development Experience');
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'inv-why-h',
        section: { ...why, settings: { ...why.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 9: FAQ (9 Q&As, eyebrow preserved, includeInSchema=false, H3 question semantics)
  const faq = sections[8];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.eyebrow, 'INVENTORY SOFTWARE FAQS');
    assert.equal(faq.items.length, 9);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is custom inventory management software?');
    assert.equal(
      faq.items[8].question,
      'How can I start an inventory software development project with Grehasoft?',
    );
    const faqHtml = renderToStaticMarkup(
      React.createElement(Faq, {
        headingId: 'inv-faq-h',
        section: { ...faq, settings: { ...faq.settings, eyebrow: undefined } },
      }),
    );
    assert.equal((faqHtml.match(/<h3[\s>]/g) || []).length, 9);
  }

  // Section 10: Final CTA
  const finalCta = sections[9];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, 'LET’S BUILD YOUR INVENTORY SOLUTION');
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Project',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5380 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5380,
    slug: 'inventory-management-software',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Inventory Management Software Service Page: /inventory-management-software-new preview fetches post 5380, stays noindex/nofollow, canonical /inventory-management-software, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/inventory-management-software-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('INVENTORY_MANAGEMENT_SERVICE_ID = 5380'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/inventory-management-software')"));
  assert.ok(
    previewSrc.includes('Inventory Management Software Development Company in Kochi | Grehasoft'),
  );
  assert.ok(previewSrc.includes("alternateName: 'Inventory Management System Development'"));
  assert.ok(previewSrc.includes("category: 'Custom Software Development'"));
  assert.ok(previewSrc.includes("'@type': 'State', name: 'Kerala'"));
  assert.ok(previewSrc.includes("audienceType: 'Businesses seeking custom inventory management software'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('API Integration Services Page: 13-section JSON parses cleanly with Media ID 5766, exact counts, Group 5 chips + prose, scoped layouts, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/api-development-integration-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'api-intro',
      'api-capabilities',
      'api-environments',
      'api-services',
      'api-efficiency',
      'api-service-coverage',
      'api-requirements',
      'api-technologies',
      'api-process',
      'api-industries',
      'api-faq',
      'api-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'text_band',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.eyebrow, 'API Integration Services');
    assert.equal(hero.h1, 'API Integration Services Company in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: IntroSplit with Media ID 5766 + 3 paragraphs
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5766);
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/api-integration.webp',
      );
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: Capabilities (8 cards, 2-col 4x2)
  const capabilities = sections[2];
  assert.equal(capabilities.layout, 'card_grid');
  if (capabilities.layout === 'card_grid') {
    assert.equal(capabilities.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'api-cap-h',
        section: { ...capabilities, settings: { ...capabilities.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Environments (4 cards, 2-col 2x2)
  const environments = sections[3];
  assert.equal(environments.layout, 'card_grid');
  if (environments.layout === 'card_grid') {
    assert.equal(environments.items.length, 4);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'api-env-h',
        section: { ...environments, settings: { ...environments.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 5: Services (9 cards, 3-col 3x3)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'api-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 6: Business Efficiency (text_band split, 2 intro + 6 bullets + 1 concluding paragraph)
  const efficiency = sections[5];
  assert.equal(efficiency.layout, 'text_band');
  if (efficiency.layout === 'text_band') {
    assert.equal(efficiency.variant, 'split');
    assert.equal(efficiency.body.kind, 'html');
    if (efficiency.body.kind === 'html') {
      assert.equal((efficiency.body.html.match(/<p>/g) || []).length, 3);
      assert.equal((efficiency.body.html.match(/<li>/g) || []).length, 6);
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'api-eff-h',
        section: { ...efficiency, settings: { ...efficiency.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc'));
  }

  // Section 7: Service Coverage (6 cards, 3-col 3x2)
  const coverage = sections[6];
  assert.equal(coverage.layout, 'card_grid');
  if (coverage.layout === 'card_grid') {
    assert.equal(coverage.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'api-cov-h',
        section: { ...coverage, settings: { ...coverage.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 8: Requirements & Architecture (text_band split, intro + lead-in + 6 bullets + concluding)
  const requirements = sections[7];
  assert.equal(requirements.layout, 'text_band');
  if (requirements.layout === 'text_band') {
    assert.equal(requirements.variant, 'split');
    assert.equal(requirements.body.kind, 'html');
    if (requirements.body.kind === 'html') {
      assert.equal((requirements.body.html.match(/<p>/g) || []).length, 3);
      assert.equal((requirements.body.html.match(/<li>/g) || []).length, 6);
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'api-req-h',
        section: { ...requirements, settings: { ...requirements.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc'));
  }

  // Section 9: Technologies (5 groups; Group 5 keeps exact 3 chips AND full verbatim prose sentence)
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.equal(tech.groups[4].title, 'API Authentication and Security');
    assert.deepEqual(tech.groups[4].chips, ['OAuth 2.0', 'JWT', 'API key authentication']);
    assert.equal(
      tech.groups[4].text,
      'OAuth 2.0, JWT, API key authentication, appropriate authorization controls and encrypted connections where supported and suitable.',
    );
  }

  // Section 10: Process (7 stages, 4+3 stepper without floating badges)
  const proc = sections[9];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'api-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 11: Industries (10 cards with descriptions, 2-col 5x2)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    assert.ok(industries.items.every((it) => it.text.length > 10));
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'api-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // Section 12: FAQ (11 Q&As, exact heading, no eyebrow, H3 semantics, includeInSchema=false)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(
      faq.settings.heading,
      'Frequently Asked Questions about API Development and Integration',
    );
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    const faqHtml = renderToStaticMarkup(
      React.createElement(Faq, {
        headingId: 'api-faq-h',
        section: { ...faq, settings: { ...faq.settings, eyebrow: undefined } },
      }),
    );
    assert.equal((faqHtml.match(/<h3[\s>]/g) || []).length, 11);
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, 'START YOUR INTEGRATION PROJECT');
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your API Requirements',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Grehasoft Services',
      href: '/services',
    });
  }

  // Production regression: post 5383 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5383,
    slug: 'api-development-integration',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('API Integration Services Page: /api-development-integration-new preview fetches post 5383, stays noindex/nofollow, canonical /api-development-integration, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/api-development-integration-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('API_INTEGRATION_SERVICE_ID = 5383'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/api-development-integration')"));
  assert.ok(previewSrc.includes('API Integration Services Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes('API Development & Integration Services'));
  assert.ok(previewSrc.includes('Payment Gateway API Integration'));
  assert.ok(previewSrc.includes('Cloud API Integration'));
  assert.ok(previewSrc.includes('containedInPlace'));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('Custom Business Software Development Service Page: 13-section JSON parses cleanly with Media ID 5765, exact counts, 6 Section 6 cards, Group 5 prose-only, scoped layouts, and branding production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/custom-business-software-development-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'cbs-intro',
      'cbs-approach',
      'cbs-market-reach',
      'cbs-services',
      'cbs-when-to-choose',
      'cbs-use-cases',
      'cbs-planning',
      'cbs-technologies',
      'cbs-process',
      'cbs-functions',
      'cbs-faq',
      'cbs-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'tech_groups',
      'process_steps',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.settings.eyebrow, 'Custom Business Software');
    assert.equal(hero.h1, 'Custom Business Software Development in Kochi');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: MediaFeatures with Media ID 5765, 3 paragraphs + 4 highlights
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5765);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.items.length, 4);
    assert.deepEqual(
      intro.items.map((it) => it.title),
      [
        '10+ Years of IT Industry Experience',
        'Workflow-Focused Planning',
        'Purpose-Built Functionality',
        'Integration-Aware Development',
      ],
    );
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/bussiness-tools.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 3: Approach (8 cards, 2-col 4x2)
  const approach = sections[2];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'cbs-app-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 4: Market Reach (5 cards, native dark 3+2)
  const reach = sections[3];
  assert.equal(reach.layout, 'card_grid');
  if (reach.layout === 'card_grid') {
    assert.equal(reach.variant, 'dark');
    assert.equal(reach.items.length, 5);
  }

  // Section 5: Services (8 cards, 2-col 4x2)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'cbs-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // Section 6: When to Choose (all 6 cards preserved, 3-col 3x2)
  const when = sections[5];
  assert.equal(when.layout, 'card_grid');
  if (when.layout === 'card_grid') {
    assert.equal(when.items.length, 6);
    assert.deepEqual(
      when.items.map((it) => it.title),
      [
        'Repetitive Manual Processes',
        'Complex Approval Processes',
        'Fragmented Business Information',
        'Limited Visibility Into Work in Progress',
        'Limitations in Existing Software',
        'Changing Operational Requirements',
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'cbs-when-h',
        section: { ...when, settings: { ...when.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 7: Use Cases (6 cards, 3-col 3x2)
  const useCases = sections[6];
  assert.equal(useCases.layout, 'card_grid');
  if (useCases.layout === 'card_grid') {
    assert.equal(useCases.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'cbs-uc-h',
        section: { ...useCases, settings: { ...useCases.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 8: Planning (6 cards, 3-col 3x2)
  const planning = sections[7];
  assert.equal(planning.layout, 'card_grid');
  if (planning.layout === 'card_grid') {
    assert.equal(planning.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'cbs-plan-h',
        section: { ...planning, settings: { ...planning.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
  }

  // Section 9: Technologies (5 groups; Group 5 prose-only with exact source sentence)
  const tech = sections[8];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 5);
    assert.equal(tech.groups[4].title, 'Business System Integrations and APIs');
    assert.deepEqual(tech.groups[4].chips, []);
    assert.equal(
      tech.groups[4].text,
      'Integrations with existing ERP, CRM, accounting, HR management and third-party applications through supported APIs and other suitable interfaces, subject to compatibility and access requirements.',
    );
  }

  // Section 10: Process (7 stages, clean Stage 01 title without editorial H3:, 4+3 stepper)
  const proc = sections[9];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.steps.length, 7);
    assert.equal(proc.steps[0].title, 'Stage 01 — Discovery and Consultation');
    assert.ok(!proc.steps.some((st) => st.title.includes('H3:')));
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'cbs-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 11: Business Functions (6 cards, 3-col 3x2 via isStaticHtmlBusinessTypes)
  const functions = sections[10];
  assert.equal(functions.layout, 'icon_grid');
  if (functions.layout === 'icon_grid') {
    assert.equal(functions.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'cbs-fn-h',
        section: { ...functions, settings: { ...functions.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
  }

  // Section 12: FAQ (10 exact Q&As, no invented eyebrow, includeInSchema=false, H3 semantics)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(
      faq.settings.heading,
      'Frequently Asked Questions About Custom Business Software Development',
    );
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    const faqHtml = renderToStaticMarkup(
      React.createElement(Faq, {
        headingId: 'cbs-faq-h',
        section: { ...faq, settings: { ...faq.settings, eyebrow: undefined } },
      }),
    );
    assert.equal((faqHtml.match(/<h3[\s>]/g) || []).length, 10);
  }

  // Section 13: Final CTA
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.eyebrow, 'READY TO GET STARTED?');
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Start Your Project',
      href: '/contact-us',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  // Production regression: post 5381 retains layout_type 'branding' and stays on BrandingTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5381,
    slug: 'custom-business-software-development',
    acf: { layout_type: 'branding', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Custom Business Software Development Service Page: /custom-business-software-development-new preview fetches post 5381, stays noindex/nofollow, canonical /custom-business-software-development, and uses approved schema graph', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/custom-business-software-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('CUSTOM_BUSINESS_SOFTWARE_SERVICE_ID = 5381'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/custom-business-software-development')"));
  assert.ok(previewSrc.includes('Custom Business Software Development in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes("serviceType: 'Custom business software development'"));
  assert.ok(previewSrc.includes("'@type': 'State', name: 'Kerala'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('WebPage'));
  assert.ok(previewSrc.includes('Service'));
  assert.ok(previewSrc.includes('BreadcrumbList'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.ok(!previewSrc.includes('hasOfferCatalog'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('BrandingTemplate'));
});


test('SEM / Google Ads & PPC Service Page: 17-section JSON parses cleanly in exact source order with Media ID 5773, core relationship callouts, /seo link, 3 CTAs, 10 cost bullets, 8 process stages, 16 FAQs, and digital-marketing production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/search-engine-marketing-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 17);
  assert.equal(sections.length, 17);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'hero',
      'sem-intro',
      'sem-why-grehasoft',
      'sem-paid-search-strategy',
      'sem-services',
      'sem-ppc-performance',
      'sem-local-ppc',
      'sem-google-ads-strategy',
      'sem-process',
      'sem-industries',
      'sem-experience-proof',
      'sem-ppc-vs-seo',
      'sem-cost',
      'sem-results-expectations',
      'sem-measurement',
      'sem-final-cta',
      'sem-faq',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'text_band',
      'card_grid',
      'process_steps',
      'icon_grid',
      'card_grid',
      'text_band',
      'text_band',
      'text_band',
      'card_grid',
      'final_cta',
      'faq',
    ],
  );

  // Section 1: Hero (no CTAs)
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Google Ads Agency in Kochi, Kerala');
    assert.equal(hero.settings.cta, undefined);
    assert.equal(hero.settings.ctaSecondary, undefined);
  }

  // Section 2: SEM Intro (Media ID 5773, 3 paragraphs, 4 feature items)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5773);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.items.length, 4);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/sem.webp');
      assert.equal(intro.visual.width, 1024);
      assert.equal(intro.visual.height, 1536);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // Section 4: Paid Search Strategy core relationship callout
  const paidStrat = sections[3];
  assert.equal(paidStrat.layout, 'text_band');
  if (paidStrat.layout === 'text_band' && paidStrat.body.kind === 'html') {
    assert.ok(
      paidStrat.body.html.includes('Search Intent → Advertisement → Landing Page → Conversion'),
    );
  }

  // Section 5 & 8: 10-card Services & Strategy (2-col 5x2)
  for (const idx of [4, 7]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 10);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `sem-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // Section 9: Process (8 stages, no floating badges)
  const proc = sections[8];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'sem-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(!html.includes('-top-3.5'));
  }

  // Section 10: Industries (8 cards with descriptions, 2-col 4x2)
  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'sem-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // Section 11: Experience & Proof (6 cards + /portfolio CTA)
  const exp = sections[10];
  assert.equal(exp.layout, 'card_grid');
  if (exp.layout === 'card_grid') {
    assert.equal(exp.items.length, 6);
    assert.deepEqual(exp.settings.cta, {
      label: 'View Google Ads Case Studies',
      href: '/portfolio',
    });
  }

  // Section 12: PPC vs SEO (core relationship callout + /seo internal link)
  const ppcVsSeo = sections[11];
  assert.equal(ppcVsSeo.layout, 'text_band');
  if (ppcVsSeo.layout === 'text_band' && ppcVsSeo.body.kind === 'html') {
    assert.ok(
      ppcVsSeo.body.html.includes(
        'Search Intent → Paid Advertisement → Relevant Landing Page → Conversion',
      ),
    );
    assert.ok(
      ppcVsSeo.body.html.includes('<a href="/seo">Grehasoft’s separate SEO service</a>'),
    );
  }

  // Section 13: Cost (10 bullets + scoped bullet list styling)
  const cost = sections[12];
  assert.equal(cost.layout, 'text_band');
  if (cost.layout === 'text_band') {
    assert.equal(cost.body.kind, 'html');
    if (cost.body.kind === 'html') {
      assert.equal((cost.body.html.match(/<li>/g) || []).length, 10);
    }
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'sem-cost-h',
        section: { ...cost, settings: { ...cost.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('[&amp;_ul]:list-disc'));
  }

  // Section 14: Results & Expectations (4 paragraphs + no-guarantee disclaimer)
  const results = sections[13];
  assert.equal(results.layout, 'text_band');
  if (results.layout === 'text_band' && results.body.kind === 'paragraphs') {
    assert.equal(results.body.paragraphs.length, 4);
    assert.ok(
      results.body.paragraphs[3].includes(
        'No responsible campaign strategy should promise a fixed number of leads, guaranteed ROI or a specific ranking position.',
      ),
    );
  }

  // Section 15: Measurement (8 cards, 2-col 4x2, closing note rendered)
  const measurement = sections[14];
  assert.equal(measurement.layout, 'card_grid');
  if (measurement.layout === 'card_grid') {
    assert.equal(measurement.items.length, 8);
    assert.equal(
      measurement.note,
      'The appropriate metrics depend on the business model and campaign objective.',
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'sem-meas-h',
        section: { ...measurement, settings: { ...measurement.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(
      html.includes('The appropriate metrics depend on the business model and campaign objective.'),
    );
  }

  // Section 16: Final CTA (before FAQ in exact source order)
  const finalCta = sections[15];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Get Your Google Ads Strategy',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Talk to Our PPC Team',
      href: 'https://wa.me/918921540183',
    });
  }

  // Section 17: FAQ (16 exact Q&As, includeInSchema=false)
  const faq = sections[16];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 16);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What does a Google Ads agency do?');
    assert.equal(faq.items[15].question, 'Do you provide ongoing Google Ads management?');
  }

  // Production regression: post 5001 retains layout_type 'digital-marketing'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5001,
    slug: 'search-engine-marketing',
    acf: { layout_type: 'digital-marketing', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('SEM / Google Ads & PPC Service Page: /search-engine-marketing-new preview fetches post 5001, stays noindex/nofollow, canonical /search-engine-marketing, and uses clean schema without staging Hostinger URL', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/search-engine-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SEM_SERVICE_ID = 5001'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/search-engine-marketing')"));
  assert.ok(previewSrc.includes('Google Ads Agency in Kochi, Kerala | PPC Management | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('Western Kochi'));
  assert.ok(previewSrc.includes('Selected international markets'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 10);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('DigitalMarketingTemplate'));
});

test('Digital Marketing Pillar Page: 12-section JSON parses cleanly with exact copy, Media ID 5686, 7 service CTAs, 8 process steps, 3 pricing packages, 12 industries, 5 measurement groups, 12 FAQs, and main production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/digital-marketing-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'dm-hero',
      'dm-strategy',
      'dm-why-grehasoft',
      'dm-local-seo',
      'dm-services',
      'dm-process',
      'dm-results-timelines',
      'dm-pricing',
      'dm-industries',
      'dm-measurement',
      'dm-faq',
      'dm-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'tech_groups',
      'tech_groups',
      'tech_groups',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Digital Marketing Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Grow online visibility, attract qualified leads and turn more visitors into customers with SEO, Google Ads, social media and performance-focused digital marketing.',
    );
  }

  // 2. Digital Marketing Strategy (Media ID 5686, 2 paragraphs, 5 cards)
  const strategy = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5686);
  assert.equal(strategy.layout, 'media_features');
  if (strategy.layout === 'media_features') {
    assert.equal(strategy.items.length, 5);
    assert.equal(strategy.body?.kind, 'paragraphs');
    if (strategy.body?.kind === 'paragraphs') {
      assert.equal(strategy.body.paragraphs.length, 2);
    }
    assert.equal(strategy.visual?.kind, 'image');
    if (strategy.visual?.kind === 'image') {
      assert.equal(
        strategy.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/digital-marketing-2.webp',
      );
      assert.equal(strategy.visual.width, 1122);
      assert.equal(strategy.visual.height, 1402);
      assert.ok(strategy.visual.alt.length > 10);
    }
  }

  // 3. Why Choose Grehasoft (7 cards + View Case Studies -> /portfolio)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.items.length, 7);
    assert.deepEqual(why.settings.cta, { label: 'View Case Studies', href: '/portfolio' });
  }

  // 4. Local SEO (2 intro paragraphs + 5 dark cards in balanced 3+2 + closing note)
  const localSeo = sections[3];
  assert.equal(localSeo.layout, 'card_grid');
  if (localSeo.layout === 'card_grid') {
    assert.equal(localSeo.variant, 'dark');
    assert.equal(localSeo.items.length, 5);
    assert.equal((localSeo.settings.intro || '').split('\n\n').length, 2);
    assert.ok((localSeo.note || '').includes('Local SEO is one component of a wider digital marketing strategy.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-local-h',
        section: { ...localSeo, settings: { ...localSeo.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('Local SEO is one component of a wider digital marketing strategy.'));
  }

  // 5. Digital Marketing Services (7 cards with exact approved CTA destinations)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 7);
    assert.deepEqual(
      services.items.map((it) => it.cta),
      [
        { label: 'Explore SEO Services', href: '/seo' },
        { label: 'Explore Google Ads Services', href: '/search-engine-marketing' },
        { label: 'Explore Social Media Marketing', href: '/social-media-marketing' },
        { label: 'Explore Local SEO Services', href: '/google-business-profile' },
        { label: 'Explore Content Marketing', href: 'https://wa.me/918921540183' },
        { label: 'Explore Performance Marketing', href: '/lead-generation-services' },
        { label: 'Explore CRO Services', href: '/contact-us' },
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('href="/seo"'));
    assert.ok(html.includes('href="/search-engine-marketing"'));
    assert.ok(html.includes('href="/social-media-marketing"'));
    assert.ok(html.includes('href="/google-business-profile"'));
    assert.ok(html.includes('href="https://wa.me/918921540183"'));
    assert.ok(html.includes('href="/lead-generation-services"'));
    assert.ok(html.includes('href="/contact-us"'));
  }

  // 6. Structured Process (8 steps, separate number fields 01-08, no duplicated prefixes in title)
  const proc = sections[5];
  const rawSteps = rawRows[5].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07', '08'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 8);
    for (const step of proc.steps) {
      assert.ok(!/^(Step\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'dm-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('01'));
    assert.ok(html.includes('08'));
  }

  // 7. Results & Timelines (6 cards + closing note)
  const results = sections[6];
  assert.equal(results.layout, 'card_grid');
  if (results.layout === 'card_grid') {
    assert.equal(results.items.length, 6);
    assert.ok((results.note || '').includes('rather than a fixed promise of rankings, traffic or revenue.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-res-h',
        section: { ...results, settings: { ...results.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('rather than a fixed promise of rankings, traffic or revenue.'));
  }

  // 8. Digital Marketing Cost (3 pricing packages with exact prices, bullets, closing note, and CTA)
  const pricing = sections[7];
  assert.equal(pricing.layout, 'tech_groups');
  if (pricing.layout === 'tech_groups') {
    assert.equal(pricing.groups.length, 3);
    assert.deepEqual(
      pricing.groups.map((g) => ({ title: g.title, subtitle: g.subtitle, count: g.chips.length })),
      [
        { title: 'Starter — Local Visibility', subtitle: '₹15,000 – ₹30,000 per month', count: 5 },
        { title: 'Growth — Lead Generation', subtitle: '₹35,000 – ₹75,000 per month', count: 6 },
        { title: 'Performance — Multi-Channel Growth', subtitle: '₹80,000 – ₹1,50,000 per month', count: 5 },
      ],
    );
    assert.deepEqual(pricing.settings.cta, {
      label: 'Request a Digital Marketing Proposal',
      href: 'https://wa.me/918921540183',
    });
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-prc-h',
        section: { ...pricing, settings: { ...pricing.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('₹15,000 – ₹30,000 per month'));
    assert.ok(html.includes('₹35,000 – ₹75,000 per month'));
    assert.ok(html.includes('₹80,000 – ₹1,50,000 per month'));
    assert.ok(html.includes('Typical services may include:'));
    assert.ok(html.includes('Request a Digital Marketing Proposal'));
  }

  // 9. Industry-Specific Strategy (12 industries with Relevant services chips)
  const industries = sections[8];
  assert.equal(industries.layout, 'tech_groups');
  if (industries.layout === 'tech_groups') {
    assert.equal(industries.groups.length, 12);
    for (const g of industries.groups) {
      assert.ok(g.text.length > 10);
      assert.ok(g.chips.length >= 3);
    }
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Relevant services:'));
    assert.ok(html.includes('Healthcare and Hospitals'));
    assert.ok(html.includes('Startups and Growing Businesses'));
  }

  // 10. Performance Measurement (5 metric groups x 5 metrics + closing note)
  const measurement = sections[9];
  assert.equal(measurement.layout, 'tech_groups');
  if (measurement.layout === 'tech_groups') {
    assert.equal(measurement.groups.length, 5);
    assert.deepEqual(
      measurement.groups.map((g) => ({ title: g.title, count: g.chips.length })),
      [
        { title: 'Lead Generation', count: 5 },
        { title: 'E-Commerce', count: 5 },
        { title: 'SEO', count: 5 },
        { title: 'Local Search', count: 5 },
        { title: 'Paid Advertising', count: 5 },
      ],
    );
    assert.ok((measurement.note || '').includes('rather than reporting activity without context.'));
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-meas-h',
        section: { ...measurement, settings: { ...measurement.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Return on advertising spend'));
    assert.ok(html.includes('rather than reporting activity without context.'));
  }

  // 11. FAQ (12 exact Q&As, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is digital marketing?');
    assert.equal(faq.items[11].question, 'How do I choose a digital marketing company in Kochi?');
  }

  // 12. Final CTA (1 paragraph + both approved CTAs)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok((finalCta.body || '').includes('Grow your business with a digital marketing strategy aligned with your audience'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Talk to Grehasoft',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Digital Marketing Services',
      href: '#dm-services',
    });
  }

  // Production regression: post 5411 retains layout_type 'main' -> MainTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5411,
    slug: 'digital-marketing',
    acf: { layout_type: 'main', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Digital Marketing Pillar Page: /digital-marketing-new preview fetches post 5411, stays noindex/nofollow, canonical /digital-marketing, and uses approved schema graph with 3 pricing offers', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/digital-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('DM_SERVICE_ID = 5411'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/digital-marketing')"));
  assert.ok(previewSrc.includes('Digital Marketing Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 3);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('MainTemplate'));
});


test('SEO Case Studies restoration (Option A): wordpress helper extracts acf.digital_marketing.seo_case_studies, production and /seo-new routes pass it to ServiceSections, and seo-case-studies renders gracefully without duplicate heading or CTA', () => {
  const sampleCaseStudies = {
    section_tag: 'Proven Success',
    section_title: 'Our SEO Case Studies',
    case_study_1_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/rafal.jpg',
    case_study_1_title: '#1 Google Ranking for "Embroidery Service in Ajman"',
    case_study_1_description: 'Local SEO case study 1.',
    case_study_6_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/gastroliver-clinic.jpg',
    case_study_6_title: 'Ranked #1 for "Hepatologist in Kochi"',
    case_study_6_description: 'Local SEO case study 6.',
  };

  const sampleJson = JSON.stringify([
    {
      acf_fc_layout: 'text_band',
      section_settings: {
        section_id: 'seo-case-studies',
        eyebrow: 'PROVEN APPLICATION',
        heading: 'Our SEO Case Studies',
        background: 'white',
        variant: 'centred',
        cta: { title: 'View Our Portfolio', url: '/portfolio' },
      },
      body: ['Our SEO case studies show how search optimization can be applied across different industries.'],
    },
  ]);

  const resolved = resolveServiceSectionsFromRecord({
    id: 4788,
    slug: 'seo',
    acf: {
      layout_type: 'flexible',
      service_sections_json: sampleJson,
      digital_marketing: { seo_case_studies: sampleCaseStudies },
    },
  });
  assert.equal(resolved.source, 'wordpress');
  assert.equal(resolved.sections.length, 1);
  assert.deepEqual(resolved.seoCaseStudies, sampleCaseStudies);

  // When seoCaseStudies is omitted, ServiceSections renders the heading, intro, and CTA once with no error
  const renderedWithoutData = renderToStaticMarkup(
    React.createElement(ServiceSections, {
      sections: resolved.sections.map((s) => ({
        ...s,
        settings: { ...s.settings, eyebrow: undefined },
      })),
    }),
  );
  assert.equal(renderedWithoutData.split('Our SEO Case Studies').length - 1, 1);
  assert.equal(renderedWithoutData.split('View Our Portfolio').length - 1, 1);
  assert.ok(renderedWithoutData.includes('href="/portfolio"'));
  assert.ok(!renderedWithoutData.includes('No SEO Case Studies Available.'));

  // Verify both production app/[slug]/page.tsx and preview app/seo-new/page.tsx wire seoCaseStudies
  const prodRouteSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/[slug]/page.tsx'), 'utf8');
  assert.ok(prodRouteSrc.includes('acf.digital_marketing?.seo_case_studies'));
  assert.ok(prodRouteSrc.includes('seoCaseStudies'));

  const seoPreviewSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/seo-new/page.tsx'), 'utf8');
  assert.ok(seoPreviewSrc.includes('result.seoCaseStudies'));

  const carouselSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/service/digital-marketing/SeoCaseStudiesSection.tsx'),
    'utf8',
  );
  assert.ok(carouselSrc.includes('embedded = false'));
  assert.ok(carouselSrc.includes('caseStudiesData'));
});



test('Website Redesign Services Page: 13-section JSON parses cleanly with exact order, Media ID 5528, 8 services, 7 process stages, 7 industries, 12 FAQs, approved CTAs, layout guards, and technology production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/website-redesign-services-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  const ids = sections.map((s) => s.settings.id);
  assert.equal(new Set(ids).size, 13);
  assert.deepEqual(ids, [
    'redesign-hero',
    'redesign-intro',
    'redesign-why-grehasoft',
    'redesign-performance',
    'redesign-services',
    'redesign-improvements',
    'redesign-signs',
    'redesign-seo-protection',
    'redesign-process',
    'redesign-platforms',
    'redesign-industries',
    'redesign-faq',
    'redesign-final-cta',
  ]);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Website Redesign Services in Kochi for Growing Businesses');
    assert.equal(
      hero.subtitle,
      'Modernise your existing website with better usability, responsive design and an SEO-aware structure.',
    );
  }

  // 2. Intro (Media ID 5528, 3 paragraphs, 4 highlights)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5528);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.items.length, 4);
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/website-redesign.webp',
      );
      assert.equal(intro.visual.width, 1147);
      assert.equal(intro.visual.height, 1372);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // 5 & 7. Services (8 cards) & Signs (8 cards) -> 2-column layout
  for (const idx of [4, 6]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `red-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // 6. Business Improvement (5 dark cards -> balanced 3+2)
  const improvements = sections[5];
  assert.equal(improvements.layout, 'card_grid');
  if (improvements.layout === 'card_grid') {
    assert.equal(improvements.variant, 'dark');
    assert.equal(improvements.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'red-imp-h',
        section: { ...improvements, settings: { ...improvements.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 9. Process (7 stages numbered 01-07, no duplicated Stage 01 — prefix, 4+3 layout)
  const proc = sections[8];
  const rawSteps = rawRows[8].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    for (const step of proc.steps) {
      assert.ok(!/^(Stage\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'red-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 11. Industries (7 cards with descriptions in 2-col layout)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 7);
    for (const item of industries.items) {
      assert.ok(item.text.length > 10);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'red-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // 12. FAQ (12 exact Q&As, blank eyebrow, includeInSchema=false)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is website redesign?');
    assert.equal(faq.items[11].question, 'Can website redesign help improve conversions?');
  }

  // 13. Final CTA (approved destinations)
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Request a Website Redesign Consultation',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Grehasoft Services',
      href: '/services',
    });
  }

  // Production regression: post 5352 retains layout_type 'technology'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5352,
    slug: 'website-redesign-services',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Website Redesign Services Page: /website-redesign-services-new preview fetches post 5352, stays noindex/nofollow, canonical /website-redesign-services, and uses approved 8-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/website-redesign-services-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('REDESIGN_SERVICE_ID = 5352'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/website-redesign-services')"));
  assert.ok(previewSrc.includes('Website Redesign Services in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});



test('Digital Marketing Pillar Page: 12-section JSON parses cleanly with exact copy, Media ID 5686, 7 service CTAs, 8 process steps, 3 pricing packages, 12 industries, 5 measurement groups, 12 FAQs, and main production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/digital-marketing-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'dm-hero',
      'dm-strategy',
      'dm-why-grehasoft',
      'dm-local-seo',
      'dm-services',
      'dm-process',
      'dm-results-timelines',
      'dm-pricing',
      'dm-industries',
      'dm-measurement',
      'dm-faq',
      'dm-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'tech_groups',
      'tech_groups',
      'tech_groups',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Digital Marketing Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Grow online visibility, attract qualified leads and turn more visitors into customers with SEO, Google Ads, social media and performance-focused digital marketing.',
    );
  }

  // 2. Digital Marketing Strategy (Media ID 5686, 2 paragraphs, 5 cards)
  const strategy = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5686);
  assert.equal(strategy.layout, 'media_features');
  if (strategy.layout === 'media_features') {
    assert.equal(strategy.items.length, 5);
    assert.equal(strategy.body?.kind, 'paragraphs');
    if (strategy.body?.kind === 'paragraphs') {
      assert.equal(strategy.body.paragraphs.length, 2);
    }
    assert.equal(strategy.visual?.kind, 'image');
    if (strategy.visual?.kind === 'image') {
      assert.equal(
        strategy.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/digital-marketing-2.webp',
      );
      assert.equal(strategy.visual.width, 1122);
      assert.equal(strategy.visual.height, 1402);
      assert.ok(strategy.visual.alt.length > 10);
    }
  }

  // 3. Why Choose Grehasoft (7 cards + View Case Studies -> /portfolio)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.items.length, 7);
    assert.deepEqual(why.settings.cta, { label: 'View Case Studies', href: '/portfolio' });
  }

  // 4. Local SEO (2 intro paragraphs + 5 dark cards in balanced 3+2 + closing note)
  const localSeo = sections[3];
  assert.equal(localSeo.layout, 'card_grid');
  if (localSeo.layout === 'card_grid') {
    assert.equal(localSeo.variant, 'dark');
    assert.equal(localSeo.items.length, 5);
    assert.equal((localSeo.settings.intro || '').split('\n\n').length, 2);
    assert.ok((localSeo.note || '').includes('Local SEO is one component of a wider digital marketing strategy.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-local-h',
        section: { ...localSeo, settings: { ...localSeo.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('Local SEO is one component of a wider digital marketing strategy.'));
  }

  // 5. Digital Marketing Services (7 cards with exact approved CTA destinations)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 7);
    assert.deepEqual(
      services.items.map((it) => it.cta),
      [
        { label: 'Explore SEO Services', href: '/seo' },
        { label: 'Explore Google Ads Services', href: '/search-engine-marketing' },
        { label: 'Explore Social Media Marketing', href: '/social-media-marketing' },
        { label: 'Explore Local SEO Services', href: '/google-business-profile' },
        { label: 'Explore Content Marketing', href: 'https://wa.me/918921540183' },
        { label: 'Explore Performance Marketing', href: '/lead-generation-services' },
        { label: 'Explore CRO Services', href: '/contact-us' },
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('href="/seo"'));
    assert.ok(html.includes('href="/search-engine-marketing"'));
    assert.ok(html.includes('href="/social-media-marketing"'));
    assert.ok(html.includes('href="/google-business-profile"'));
    assert.ok(html.includes('href="https://wa.me/918921540183"'));
    assert.ok(html.includes('href="/lead-generation-services"'));
    assert.ok(html.includes('href="/contact-us"'));
  }

  // 6. Structured Process (8 steps, separate number fields 01-08, no duplicated prefixes in title)
  const proc = sections[5];
  const rawSteps = rawRows[5].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07', '08'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 8);
    for (const step of proc.steps) {
      assert.ok(!/^(Step\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'dm-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('01'));
    assert.ok(html.includes('08'));
  }

  // 7. Results & Timelines (6 cards + closing note)
  const results = sections[6];
  assert.equal(results.layout, 'card_grid');
  if (results.layout === 'card_grid') {
    assert.equal(results.items.length, 6);
    assert.ok((results.note || '').includes('rather than a fixed promise of rankings, traffic or revenue.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-res-h',
        section: { ...results, settings: { ...results.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('rather than a fixed promise of rankings, traffic or revenue.'));
  }

  // 8. Digital Marketing Cost (3 pricing packages with exact prices, bullets, closing note, and CTA)
  const pricing = sections[7];
  assert.equal(pricing.layout, 'tech_groups');
  if (pricing.layout === 'tech_groups') {
    assert.equal(pricing.groups.length, 3);
    assert.deepEqual(
      pricing.groups.map((g) => ({ title: g.title, subtitle: g.subtitle, count: g.chips.length })),
      [
        { title: 'Starter — Local Visibility', subtitle: '₹15,000 – ₹30,000 per month', count: 5 },
        { title: 'Growth — Lead Generation', subtitle: '₹35,000 – ₹75,000 per month', count: 6 },
        { title: 'Performance — Multi-Channel Growth', subtitle: '₹80,000 – ₹1,50,000 per month', count: 5 },
      ],
    );
    assert.deepEqual(pricing.settings.cta, {
      label: 'Request a Digital Marketing Proposal',
      href: 'https://wa.me/918921540183',
    });
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-prc-h',
        section: { ...pricing, settings: { ...pricing.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('₹15,000 – ₹30,000 per month'));
    assert.ok(html.includes('₹35,000 – ₹75,000 per month'));
    assert.ok(html.includes('₹80,000 – ₹1,50,000 per month'));
    assert.ok(html.includes('Typical services may include:'));
    assert.ok(html.includes('Request a Digital Marketing Proposal'));
  }

  // 9. Industry-Specific Strategy (12 industries with Relevant services chips)
  const industries = sections[8];
  assert.equal(industries.layout, 'tech_groups');
  if (industries.layout === 'tech_groups') {
    assert.equal(industries.groups.length, 12);
    for (const g of industries.groups) {
      assert.ok(g.text.length > 10);
      assert.ok(g.chips.length >= 3);
    }
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Relevant services:'));
    assert.ok(html.includes('Healthcare and Hospitals'));
    assert.ok(html.includes('Startups and Growing Businesses'));
  }

  // 10. Performance Measurement (5 metric groups x 5 metrics + closing note)
  const measurement = sections[9];
  assert.equal(measurement.layout, 'tech_groups');
  if (measurement.layout === 'tech_groups') {
    assert.equal(measurement.groups.length, 5);
    assert.deepEqual(
      measurement.groups.map((g) => ({ title: g.title, count: g.chips.length })),
      [
        { title: 'Lead Generation', count: 5 },
        { title: 'E-Commerce', count: 5 },
        { title: 'SEO', count: 5 },
        { title: 'Local Search', count: 5 },
        { title: 'Paid Advertising', count: 5 },
      ],
    );
    assert.ok((measurement.note || '').includes('rather than reporting activity without context.'));
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-meas-h',
        section: { ...measurement, settings: { ...measurement.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Return on advertising spend'));
    assert.ok(html.includes('rather than reporting activity without context.'));
  }

  // 11. FAQ (12 exact Q&As, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is digital marketing?');
    assert.equal(faq.items[11].question, 'How do I choose a digital marketing company in Kochi?');
  }

  // 12. Final CTA (1 paragraph + both approved CTAs)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok((finalCta.body || '').includes('Grow your business with a digital marketing strategy aligned with your audience'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Talk to Grehasoft',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Digital Marketing Services',
      href: '#dm-services',
    });
  }

  // Production regression: post 5411 retains layout_type 'main' -> MainTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5411,
    slug: 'digital-marketing',
    acf: { layout_type: 'main', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Digital Marketing Pillar Page: /digital-marketing-new preview fetches post 5411, stays noindex/nofollow, canonical /digital-marketing, and uses approved schema graph with 3 pricing offers', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/digital-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('DM_SERVICE_ID = 5411'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/digital-marketing')"));
  assert.ok(previewSrc.includes('Digital Marketing Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 3);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('MainTemplate'));
});


test('SEO Case Studies restoration (Option A): wordpress helper extracts acf.digital_marketing.seo_case_studies, production and /seo-new routes pass it to ServiceSections, and seo-case-studies renders gracefully without duplicate heading or CTA', () => {
  const sampleCaseStudies = {
    section_tag: 'Proven Success',
    section_title: 'Our SEO Case Studies',
    case_study_1_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/rafal.jpg',
    case_study_1_title: '#1 Google Ranking for "Embroidery Service in Ajman"',
    case_study_1_description: 'Local SEO case study 1.',
    case_study_6_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/gastroliver-clinic.jpg',
    case_study_6_title: 'Ranked #1 for "Hepatologist in Kochi"',
    case_study_6_description: 'Local SEO case study 6.',
  };

  const sampleJson = JSON.stringify([
    {
      acf_fc_layout: 'text_band',
      section_settings: {
        section_id: 'seo-case-studies',
        eyebrow: 'PROVEN APPLICATION',
        heading: 'Our SEO Case Studies',
        background: 'white',
        variant: 'centred',
        cta: { title: 'View Our Portfolio', url: '/portfolio' },
      },
      body: ['Our SEO case studies show how search optimization can be applied across different industries.'],
    },
  ]);

  const resolved = resolveServiceSectionsFromRecord({
    id: 4788,
    slug: 'seo',
    acf: {
      layout_type: 'flexible',
      service_sections_json: sampleJson,
      digital_marketing: { seo_case_studies: sampleCaseStudies },
    },
  });
  assert.equal(resolved.source, 'wordpress');
  assert.equal(resolved.sections.length, 1);
  assert.deepEqual(resolved.seoCaseStudies, sampleCaseStudies);

  // When seoCaseStudies is omitted, ServiceSections renders the heading, intro, and CTA once with no error
  const renderedWithoutData = renderToStaticMarkup(
    React.createElement(ServiceSections, {
      sections: resolved.sections.map((s) => ({
        ...s,
        settings: { ...s.settings, eyebrow: undefined },
      })),
    }),
  );
  assert.equal(renderedWithoutData.split('Our SEO Case Studies').length - 1, 1);
  assert.equal(renderedWithoutData.split('View Our Portfolio').length - 1, 1);
  assert.ok(renderedWithoutData.includes('href="/portfolio"'));
  assert.ok(!renderedWithoutData.includes('No SEO Case Studies Available.'));

  // Verify both production app/[slug]/page.tsx and preview app/seo-new/page.tsx wire seoCaseStudies
  const prodRouteSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/[slug]/page.tsx'), 'utf8');
  assert.ok(prodRouteSrc.includes('acf.digital_marketing?.seo_case_studies'));
  assert.ok(prodRouteSrc.includes('seoCaseStudies'));

  const seoPreviewSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/seo-new/page.tsx'), 'utf8');
  assert.ok(seoPreviewSrc.includes('result.seoCaseStudies'));

  const carouselSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/service/digital-marketing/SeoCaseStudiesSection.tsx'),
    'utf8',
  );
  assert.ok(carouselSrc.includes('embedded = false'));
  assert.ok(carouselSrc.includes('caseStudiesData'));
});



test('Website Redesign Services Page: 13-section JSON parses cleanly with exact order, Media ID 5528, 8 services, 7 process stages, 7 industries, 12 FAQs, approved CTAs, layout guards, and technology production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/website-redesign-services-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  const ids = sections.map((s) => s.settings.id);
  assert.equal(new Set(ids).size, 13);
  assert.deepEqual(ids, [
    'redesign-hero',
    'redesign-intro',
    'redesign-why-grehasoft',
    'redesign-performance',
    'redesign-services',
    'redesign-improvements',
    'redesign-signs',
    'redesign-seo-protection',
    'redesign-process',
    'redesign-platforms',
    'redesign-industries',
    'redesign-faq',
    'redesign-final-cta',
  ]);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Website Redesign Services in Kochi for Growing Businesses');
    assert.equal(
      hero.subtitle,
      'Modernise your existing website with better usability, responsive design and an SEO-aware structure.',
    );
  }

  // 2. Intro (Media ID 5528, 3 paragraphs, 4 highlights)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5528);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.items.length, 4);
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/website-redesign.webp',
      );
      assert.equal(intro.visual.width, 1147);
      assert.equal(intro.visual.height, 1372);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // 5 & 7. Services (8 cards) & Signs (8 cards) -> 2-column layout
  for (const idx of [4, 6]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `red-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // 6. Business Improvement (5 dark cards -> balanced 3+2)
  const improvements = sections[5];
  assert.equal(improvements.layout, 'card_grid');
  if (improvements.layout === 'card_grid') {
    assert.equal(improvements.variant, 'dark');
    assert.equal(improvements.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'red-imp-h',
        section: { ...improvements, settings: { ...improvements.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 9. Process (7 stages numbered 01-07, no duplicated Stage 01 — prefix, 4+3 layout)
  const proc = sections[8];
  const rawSteps = rawRows[8].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    for (const step of proc.steps) {
      assert.ok(!/^(Stage\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'red-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 11. Industries (7 cards with descriptions in 2-col layout)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 7);
    for (const item of industries.items) {
      assert.ok(item.text.length > 10);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'red-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // 12. FAQ (12 exact Q&As, blank eyebrow, includeInSchema=false)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is website redesign?');
    assert.equal(faq.items[11].question, 'Can website redesign help improve conversions?');
  }

  // 13. Final CTA (approved destinations)
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Request a Website Redesign Consultation',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Grehasoft Services',
      href: '/services',
    });
  }

  // Production regression: post 5352 retains layout_type 'technology'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5352,
    slug: 'website-redesign-services',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Website Redesign Services Page: /website-redesign-services-new preview fetches post 5352, stays noindex/nofollow, canonical /website-redesign-services, and uses approved 8-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/website-redesign-services-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('REDESIGN_SERVICE_ID = 5352'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/website-redesign-services')"));
  assert.ok(previewSrc.includes('Website Redesign Services in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});



test('Social Media Marketing Service Page: 13-section JSON parses cleanly with exact copy, Media ID 5774, 4 image-backed case studies, 10 services, 7 process steps, 10 industries, 10 FAQs, and digital-marketing production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/social-media-marketing-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'smm-hero',
      'smm-growth-partner',
      'smm-approach',
      'smm-campaign-strategy',
      'smm-case-studies',
      'smm-services',
      'smm-why-matters',
      'smm-local-reach',
      'smm-strategy',
      'smm-process',
      'smm-industries',
      'smm-final-cta',
      'smm-faq',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'icon_grid',
      'final_cta',
      'faq',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Social Media Marketing Agency in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Build visibility, engage the right audience and turn social media activity into business opportunities.',
    );
  }

  // 2. Social Media Growth Partner (Media ID 5774, 3 paragraphs incl. 10+ years, 4 feature items)
  const growth = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5774);
  assert.equal(growth.layout, 'media_features');
  if (growth.layout === 'media_features') {
    assert.equal(growth.items.length, 4);
    assert.equal(growth.body?.kind, 'paragraphs');
    if (growth.body?.kind === 'paragraphs') {
      assert.equal(growth.body.paragraphs.length, 3);
      assert.ok(growth.body.paragraphs[0].includes('10+ years of digital experience'));
    }
    assert.equal(growth.visual?.kind, 'image');
    if (growth.visual?.kind === 'image') {
      assert.equal(growth.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/smm.webp');
      assert.equal(growth.visual.width, 1024);
      assert.equal(growth.visual.height, 1536);
      assert.ok(growth.visual.alt.length > 10);
    }
  }

  // 3. Our Approach (3 intro paragraphs + 4 cards in 2x2 grid)
  const approach = sections[2];
  assert.equal(approach.layout, 'card_grid');
  if (approach.layout === 'card_grid') {
    assert.equal(approach.items.length, 4);
    assert.equal((approach.settings.intro || '').split('\n\n').length, 3);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'smm-app-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('<img '));
  }

  // 4. Campaign Strategy (4 paragraphs)
  const campaign = sections[3];
  assert.equal(campaign.layout, 'text_band');
  if (campaign.layout === 'text_band' && campaign.body.kind === 'paragraphs') {
    assert.equal(campaign.body.paragraphs.length, 4);
  }

  // 5. Case Studies (4 image-backed 2x2 cards with exact existing WordPress CMS images)
  const caseStudies = sections[4];
  assert.equal(caseStudies.layout, 'card_grid');
  if (caseStudies.layout === 'card_grid') {
    assert.equal(caseStudies.items.length, 4);
    assert.deepEqual(
      caseStudies.items.map((it) => it.image?.url),
      [
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/ksfe.png',
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/global-bussiness-1.png',
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/holibaba.jpg',
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/ammypot.jpg',
      ],
    );
    for (const item of caseStudies.items) {
      assert.ok((item.image?.alt || '').length > 10);
    }
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'smm-cs-h',
        section: { ...caseStudies, settings: { ...caseStudies.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(html.includes('ksfe.png'));
    assert.ok(html.includes('global-bussiness-1.png'));
    assert.ok(html.includes('holibaba.jpg'));
    assert.ok(html.includes('ammypot.jpg'));
  }

  // 6. Services (10 cards in 5x2 grid)
  const services = sections[5];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'smm-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(!html.includes('lg:grid-cols-3'));
  }

  // 7. Why Social Media Matters (2 intro paragraphs + 5 dark cards in balanced 3+2)
  const why = sections[6];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.variant, 'dark');
    assert.equal(why.items.length, 5);
    assert.equal((why.settings.intro || '').split('\n\n').length, 2);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'smm-why-h',
        section: { ...why, settings: { ...why.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 8. Local Expertise (2 intro paragraphs + 3 audience groups)
  const local = sections[7];
  assert.equal(local.layout, 'card_grid');
  if (local.layout === 'card_grid') {
    assert.equal(local.items.length, 3);
    assert.equal((local.settings.intro || '').split('\n\n').length, 2);
  }

  // 9. Strategy (8 cards in 4x2 + closing note)
  const strategy = sections[8];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.items.length, 8);
    assert.equal(
      strategy.note,
      'This structured approach connects social media activity with business objectives while providing clear performance indicators for ongoing improvement.',
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'smm-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
    assert.ok(html.includes('clear performance indicators for ongoing improvement.'));
  }

  // 10. Process (7 steps, separate number fields 01-07, no duplicated prefixes in title, 4+3 layout)
  const proc = sections[9];
  const rawSteps = rawRows[9].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    for (const step of proc.steps) {
      assert.ok(!/^\d{2}\s*[—-]/.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'smm-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 11. Industries (10 label-only items + closing note)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    for (const item of industries.items) {
      assert.equal(item.text, '');
    }
    assert.equal(
      industries.note,
      'From technology and professional services to healthcare, education, hospitality and e-commerce, social media campaigns can be structured around the audience, buying journey and objectives of each business.',
    );
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'smm-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-5'));
    assert.ok(html.includes('buying journey and objectives of each business.'));
  }

  // 12. Final CTA (2 paragraphs + both approved CTA destinations)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok((finalCta.settings.intro || '').includes('Looking to build a stronger social media presence'));
    assert.ok((finalCta.body || '').includes('From strategy and content creation to paid advertising'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Get Your Social Media Strategy',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Digital Marketing Services',
      href: '/digital-marketing',
    });
  }

  // 13. FAQ (10 exact Q&As, includeInSchema=false)
  const faq = sections[12];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What does a social media marketing agency do?');
    assert.equal(faq.items[9].question, 'Do you provide customized social media marketing plans?');
  }

  // Production regression: post 5010 retains layout_type 'digital-marketing'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5010,
    slug: 'social-media-marketing',
    acf: { layout_type: 'digital-marketing', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Social Media Marketing Service Page: /social-media-marketing-new preview fetches post 5010, stays noindex/nofollow, canonical /social-media-marketing, and uses complete 10-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/social-media-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SMM_SERVICE_ID = 5010'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/social-media-marketing')"));
  assert.ok(previewSrc.includes('Social Media Marketing Agency in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes('International Markets'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 10);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('DigitalMarketingTemplate'));
});

test('Digital Marketing Pillar Page: 12-section JSON parses cleanly with exact copy, Media ID 5686, 7 service CTAs, 8 process steps, 3 pricing packages, 12 industries, 5 measurement groups, 12 FAQs, and main production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/digital-marketing-service-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 12);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'dm-hero',
      'dm-strategy',
      'dm-why-grehasoft',
      'dm-local-seo',
      'dm-services',
      'dm-process',
      'dm-results-timelines',
      'dm-pricing',
      'dm-industries',
      'dm-measurement',
      'dm-faq',
      'dm-final-cta',
    ],
  );

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'tech_groups',
      'tech_groups',
      'tech_groups',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Digital Marketing Company in Kochi, Kerala');
    assert.equal(
      hero.subtitle,
      'Grow online visibility, attract qualified leads and turn more visitors into customers with SEO, Google Ads, social media and performance-focused digital marketing.',
    );
  }

  // 2. Digital Marketing Strategy (Media ID 5686, 2 paragraphs, 5 cards)
  const strategy = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5686);
  assert.equal(strategy.layout, 'media_features');
  if (strategy.layout === 'media_features') {
    assert.equal(strategy.items.length, 5);
    assert.equal(strategy.body?.kind, 'paragraphs');
    if (strategy.body?.kind === 'paragraphs') {
      assert.equal(strategy.body.paragraphs.length, 2);
    }
    assert.equal(strategy.visual?.kind, 'image');
    if (strategy.visual?.kind === 'image') {
      assert.equal(
        strategy.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/digital-marketing-2.webp',
      );
      assert.equal(strategy.visual.width, 1122);
      assert.equal(strategy.visual.height, 1402);
      assert.ok(strategy.visual.alt.length > 10);
    }
  }

  // 3. Why Choose Grehasoft (7 cards + View Case Studies -> /portfolio)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.items.length, 7);
    assert.deepEqual(why.settings.cta, { label: 'View Case Studies', href: '/portfolio' });
  }

  // 4. Local SEO (2 intro paragraphs + 5 dark cards in balanced 3+2 + closing note)
  const localSeo = sections[3];
  assert.equal(localSeo.layout, 'card_grid');
  if (localSeo.layout === 'card_grid') {
    assert.equal(localSeo.variant, 'dark');
    assert.equal(localSeo.items.length, 5);
    assert.equal((localSeo.settings.intro || '').split('\n\n').length, 2);
    assert.ok((localSeo.note || '').includes('Local SEO is one component of a wider digital marketing strategy.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-local-h',
        section: { ...localSeo, settings: { ...localSeo.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('Local SEO is one component of a wider digital marketing strategy.'));
  }

  // 5. Digital Marketing Services (7 cards with exact approved CTA destinations)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 7);
    assert.deepEqual(
      services.items.map((it) => it.cta),
      [
        { label: 'Explore SEO Services', href: '/seo' },
        { label: 'Explore Google Ads Services', href: '/search-engine-marketing' },
        { label: 'Explore Social Media Marketing', href: '/social-media-marketing' },
        { label: 'Explore Local SEO Services', href: '/google-business-profile' },
        { label: 'Explore Content Marketing', href: 'https://wa.me/918921540183' },
        { label: 'Explore Performance Marketing', href: '/lead-generation-services' },
        { label: 'Explore CRO Services', href: '/contact-us' },
      ],
    );
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-srv-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('href="/seo"'));
    assert.ok(html.includes('href="/search-engine-marketing"'));
    assert.ok(html.includes('href="/social-media-marketing"'));
    assert.ok(html.includes('href="/google-business-profile"'));
    assert.ok(html.includes('href="https://wa.me/918921540183"'));
    assert.ok(html.includes('href="/lead-generation-services"'));
    assert.ok(html.includes('href="/contact-us"'));
  }

  // 6. Structured Process (8 steps, separate number fields 01-08, no duplicated prefixes in title)
  const proc = sections[5];
  const rawSteps = rawRows[5].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07', '08'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 8);
    for (const step of proc.steps) {
      assert.ok(!/^(Step\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'dm-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('01'));
    assert.ok(html.includes('08'));
  }

  // 7. Results & Timelines (6 cards + closing note)
  const results = sections[6];
  assert.equal(results.layout, 'card_grid');
  if (results.layout === 'card_grid') {
    assert.equal(results.items.length, 6);
    assert.ok((results.note || '').includes('rather than a fixed promise of rankings, traffic or revenue.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'dm-res-h',
        section: { ...results, settings: { ...results.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('rather than a fixed promise of rankings, traffic or revenue.'));
  }

  // 8. Digital Marketing Cost (3 pricing packages with exact prices, bullets, closing note, and CTA)
  const pricing = sections[7];
  assert.equal(pricing.layout, 'tech_groups');
  if (pricing.layout === 'tech_groups') {
    assert.equal(pricing.groups.length, 3);
    assert.deepEqual(
      pricing.groups.map((g) => ({ title: g.title, subtitle: g.subtitle, count: g.chips.length })),
      [
        { title: 'Starter — Local Visibility', subtitle: '₹15,000 – ₹30,000 per month', count: 5 },
        { title: 'Growth — Lead Generation', subtitle: '₹35,000 – ₹75,000 per month', count: 6 },
        { title: 'Performance — Multi-Channel Growth', subtitle: '₹80,000 – ₹1,50,000 per month', count: 5 },
      ],
    );
    assert.deepEqual(pricing.settings.cta, {
      label: 'Request a Digital Marketing Proposal',
      href: 'https://wa.me/918921540183',
    });
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-prc-h',
        section: { ...pricing, settings: { ...pricing.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('₹15,000 – ₹30,000 per month'));
    assert.ok(html.includes('₹35,000 – ₹75,000 per month'));
    assert.ok(html.includes('₹80,000 – ₹1,50,000 per month'));
    assert.ok(html.includes('Typical services may include:'));
    assert.ok(html.includes('Request a Digital Marketing Proposal'));
  }

  // 9. Industry-Specific Strategy (12 industries with Relevant services chips)
  const industries = sections[8];
  assert.equal(industries.layout, 'tech_groups');
  if (industries.layout === 'tech_groups') {
    assert.equal(industries.groups.length, 12);
    for (const g of industries.groups) {
      assert.ok(g.text.length > 10);
      assert.ok(g.chips.length >= 3);
    }
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Relevant services:'));
    assert.ok(html.includes('Healthcare and Hospitals'));
    assert.ok(html.includes('Startups and Growing Businesses'));
  }

  // 10. Performance Measurement (5 metric groups x 5 metrics + closing note)
  const measurement = sections[9];
  assert.equal(measurement.layout, 'tech_groups');
  if (measurement.layout === 'tech_groups') {
    assert.equal(measurement.groups.length, 5);
    assert.deepEqual(
      measurement.groups.map((g) => ({ title: g.title, count: g.chips.length })),
      [
        { title: 'Lead Generation', count: 5 },
        { title: 'E-Commerce', count: 5 },
        { title: 'SEO', count: 5 },
        { title: 'Local Search', count: 5 },
        { title: 'Paid Advertising', count: 5 },
      ],
    );
    assert.ok((measurement.note || '').includes('rather than reporting activity without context.'));
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'dm-meas-h',
        section: { ...measurement, settings: { ...measurement.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('Return on advertising spend'));
    assert.ok(html.includes('rather than reporting activity without context.'));
  }

  // 11. FAQ (12 exact Q&As, includeInSchema=false)
  const faq = sections[10];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is digital marketing?');
    assert.equal(faq.items[11].question, 'How do I choose a digital marketing company in Kochi?');
  }

  // 12. Final CTA (1 paragraph + both approved CTAs)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok((finalCta.body || '').includes('Grow your business with a digital marketing strategy aligned with your audience'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Talk to Grehasoft',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Digital Marketing Services',
      href: '#dm-services',
    });
  }

  // Production regression: post 5411 retains layout_type 'main' -> MainTemplate
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5411,
    slug: 'digital-marketing',
    acf: { layout_type: 'main', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Digital Marketing Pillar Page: /digital-marketing-new preview fetches post 5411, stays noindex/nofollow, canonical /digital-marketing, and uses approved schema graph with 3 pricing offers', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/digital-marketing-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('DM_SERVICE_ID = 5411'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/digital-marketing')"));
  assert.ok(previewSrc.includes('Digital Marketing Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 3);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('MainTemplate'));
});

test('SEO Case Studies restoration (Option A): wordpress helper extracts acf.digital_marketing.seo_case_studies, production and /seo-new routes pass it to ServiceSections, and seo-case-studies renders gracefully without duplicate heading or CTA', () => {
  const sampleCaseStudies = {
    section_tag: 'Proven Success',
    section_title: 'Our SEO Case Studies',
    case_study_1_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/rafal.jpg',
    case_study_1_title: '#1 Google Ranking for "Embroidery Service in Ajman"',
    case_study_1_description: 'Local SEO case study 1.',
    case_study_6_image: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/gastroliver-clinic.jpg',
    case_study_6_title: 'Ranked #1 for "Hepatologist in Kochi"',
    case_study_6_description: 'Local SEO case study 6.',
  };

  const sampleJson = JSON.stringify([
    {
      acf_fc_layout: 'text_band',
      section_settings: {
        section_id: 'seo-case-studies',
        eyebrow: 'PROVEN APPLICATION',
        heading: 'Our SEO Case Studies',
        background: 'white',
        variant: 'centred',
        cta: { title: 'View Our Portfolio', url: '/portfolio' },
      },
      body: ['Our SEO case studies show how search optimization can be applied across different industries.'],
    },
  ]);

  const resolved = resolveServiceSectionsFromRecord({
    id: 4788,
    slug: 'seo',
    acf: {
      layout_type: 'flexible',
      service_sections_json: sampleJson,
      digital_marketing: { seo_case_studies: sampleCaseStudies },
    },
  });
  assert.equal(resolved.source, 'wordpress');
  assert.equal(resolved.sections.length, 1);
  assert.deepEqual(resolved.seoCaseStudies, sampleCaseStudies);

  // When seoCaseStudies is omitted, ServiceSections renders the heading, intro, and CTA once with no error
  const renderedWithoutData = renderToStaticMarkup(
    React.createElement(ServiceSections, {
      sections: resolved.sections.map((s) => ({
        ...s,
        settings: { ...s.settings, eyebrow: undefined },
      })),
    }),
  );
  assert.equal(renderedWithoutData.split('Our SEO Case Studies').length - 1, 1);
  assert.equal(renderedWithoutData.split('View Our Portfolio').length - 1, 1);
  assert.ok(renderedWithoutData.includes('href="/portfolio"'));
  assert.ok(!renderedWithoutData.includes('No SEO Case Studies Available.'));

  // Verify both production app/[slug]/page.tsx and preview app/seo-new/page.tsx wire seoCaseStudies
  const prodRouteSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/[slug]/page.tsx'), 'utf8');
  assert.ok(prodRouteSrc.includes('acf.digital_marketing?.seo_case_studies'));
  assert.ok(prodRouteSrc.includes('seoCaseStudies'));

  const seoPreviewSrc = fs.readFileSync(path.resolve(process.cwd(), 'app/seo-new/page.tsx'), 'utf8');
  assert.ok(seoPreviewSrc.includes('result.seoCaseStudies'));

  const carouselSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/service/digital-marketing/SeoCaseStudiesSection.tsx'),
    'utf8',
  );
  assert.ok(carouselSrc.includes('embedded = false'));
  assert.ok(carouselSrc.includes('caseStudiesData'));
});

test('Website Redesign Services Page: 13-section JSON parses cleanly with exact order, Media ID 5528, 8 services, 7 process stages, 7 industries, 12 FAQs, approved CTAs, layout guards, and technology production regression check', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'wordpress/content/website-redesign-services-sections-import.json',
  );
  const rawStr = fs.readFileSync(jsonPath, 'utf8');
  assert.ok(!rawStr.includes('hostingersite.com'), 'must not contain staging URLs');

  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  const { sections, issues } = parseServiceSectionsJson(rawStr);

  assert.deepEqual(issues, []);
  assert.equal(rawRows.length, 13);
  assert.equal(sections.length, 13);

  const ids = sections.map((s) => s.settings.id);
  assert.equal(new Set(ids).size, 13);
  assert.deepEqual(ids, [
    'redesign-hero',
    'redesign-intro',
    'redesign-why-grehasoft',
    'redesign-performance',
    'redesign-services',
    'redesign-improvements',
    'redesign-signs',
    'redesign-seo-protection',
    'redesign-process',
    'redesign-platforms',
    'redesign-industries',
    'redesign-faq',
    'redesign-final-cta',
  ]);

  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'media_features',
      'card_grid',
      'text_band',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'icon_grid',
      'faq',
      'final_cta',
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Website Redesign Services in Kochi for Growing Businesses');
    assert.equal(
      hero.subtitle,
      'Modernise your existing website with better usability, responsive design and an SEO-aware structure.',
    );
  }

  // 2. Intro (Media ID 5528, 3 paragraphs, 4 highlights)
  const intro = sections[1];
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5528);
  assert.equal(intro.layout, 'media_features');
  if (intro.layout === 'media_features') {
    assert.equal(intro.items.length, 4);
    assert.equal(intro.body?.kind, 'paragraphs');
    if (intro.body?.kind === 'paragraphs') assert.equal(intro.body.paragraphs.length, 3);
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/06/website-redesign.webp',
      );
      assert.equal(intro.visual.width, 1147);
      assert.equal(intro.visual.height, 1372);
      assert.ok(intro.visual.alt.length > 10);
    }
  }

  // 5 & 7. Services (8 cards) & Signs (8 cards) -> 2-column layout
  for (const idx of [4, 6]) {
    const sec = sections[idx];
    assert.equal(sec.layout, 'card_grid');
    if (sec.layout === 'card_grid') {
      assert.equal(sec.items.length, 8);
      const html = renderToStaticMarkup(
        React.createElement(CardGrid, {
          headingId: `red-g-${idx}`,
          section: { ...sec, settings: { ...sec.settings, eyebrow: undefined } },
        }),
      );
      assert.ok(html.includes('md:grid-cols-2'));
      assert.ok(!html.includes('lg:grid-cols-3'));
    }
  }

  // 6. Business Improvement (5 dark cards -> balanced 3+2)
  const improvements = sections[5];
  assert.equal(improvements.layout, 'card_grid');
  if (improvements.layout === 'card_grid') {
    assert.equal(improvements.variant, 'dark');
    assert.equal(improvements.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'red-imp-h',
        section: { ...improvements, settings: { ...improvements.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 9. Process (7 stages numbered 01-07, no duplicated Stage 01 — prefix, 4+3 layout)
  const proc = sections[8];
  const rawSteps = rawRows[8].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    for (const step of proc.steps) {
      assert.ok(!/^(Stage\s*)?\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'red-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 11. Industries (7 cards with descriptions in 2-col layout)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 7);
    for (const item of industries.items) {
      assert.ok(item.text.length > 10);
    }
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'red-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // 12. FAQ (12 exact Q&As, blank eyebrow, includeInSchema=false)
  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.settings.eyebrow, undefined);
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is website redesign?');
    assert.equal(faq.items[11].question, 'Can website redesign help improve conversions?');
  }

  // 13. Final CTA (approved destinations)
  const finalCta = sections[12];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Request a Website Redesign Consultation',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Grehasoft Services',
      href: '/services',
    });
  }

  // Production regression: post 5352 retains layout_type 'technology'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5352,
    slug: 'website-redesign-services',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Website Redesign Services Page: /website-redesign-services-new preview fetches post 5352, stays noindex/nofollow, canonical /website-redesign-services, and uses approved 8-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/website-redesign-services-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('REDESIGN_SERVICE_ID = 5352'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/website-redesign-services')"));
  assert.ok(previewSrc.includes('Website Redesign Services in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});





test('Landing Page Design: 12-section import JSON preserves exact order, verbatim caveats, ProcessSteps note guard, CardGrid/IconGrid layouts, and production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/landing-page-design-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 12);
  assert.ok(!rawStr.includes('hostingersite.com'));
  assert.ok(!rawStr.includes('List only technologies and integrations that Grehasoft actually supports and can deliver.'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 12);

  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['landing-hero', 'service_hero'],
      ['landing-campaign-goals', 'media_features'],
      ['landing-why-grehasoft', 'card_grid'],
      ['landing-conversion-ux', 'card_grid'],
      ['landing-services', 'card_grid'],
      ['landing-business-achievements', 'card_grid'],
      ['landing-strategy', 'card_grid'],
      ['landing-process', 'process_steps'],
      ['landing-technical', 'card_grid'],
      ['landing-industries', 'icon_grid'],
      ['landing-final-cta', 'final_cta'],
      ['landing-faq', 'faq'],
    ],
  );

  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Landing Page Design Services in Kochi for Lead Generation');
    assert.equal(hero.variant, 'centred');
  }

  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5527);
  const goals = sections[1];
  assert.equal(goals.layout, 'media_features');
  if (goals.layout === 'media_features') {
    assert.equal(goals.variant, 'visual-right');
    assert.equal(goals.items.length, 4);
    assert.equal(goals.body?.kind, 'paragraphs');
    if (goals.body?.kind === 'paragraphs') {
      assert.equal(goals.body.paragraphs.length, 3);
    }
    assert.equal(goals.visual?.kind, 'image');
    if (goals.visual?.kind === 'image') {
      assert.equal(goals.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/landing-page.webp');
      assert.equal(goals.visual.width, 1162);
      assert.equal(goals.visual.height, 1354);
    }
  }

  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.variant, 'dark');
    assert.equal(why.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lp-why-h',
        section: { ...why, settings: { ...why.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  const ux = sections[3];
  assert.equal(ux.layout, 'card_grid');
  if (ux.layout === 'card_grid') {
    assert.equal(ux.variant, 'icon');
    assert.equal(ux.items.length, 4);
    assert.ok(ux.note?.includes('cannot guarantee a particular result.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lp-ux-h',
        section: { ...ux, settings: { ...ux.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('cannot guarantee a particular result.'));
  }

  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'icon');
    assert.equal(services.items.length, 8);
  }

  const achievements = sections[5];
  assert.equal(achievements.layout, 'card_grid');
  if (achievements.layout === 'card_grid') {
    assert.equal(achievements.variant, 'dark');
    assert.equal(achievements.items.length, 5);
    assert.ok(achievements.note?.includes('actual campaign and conversion data'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lp-ach-h',
        section: { ...achievements, settings: { ...achievements.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('actual campaign and conversion data'));
  }

  const strategy = sections[6];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'icon');
    assert.equal(strategy.items.length, 6);
    assert.ok(strategy.note?.includes('agreed project scope.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'lp-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('agreed project scope.'));
  }

  const proc = sections[7];
  const rawSteps = rawRows[7].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 7);
    assert.ok(proc.note?.includes('confirmed before development begins.'));
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'lp-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('confirmed before development begins.'));
    const otherHtml = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'other-proc-h',
        section: { ...proc, settings: { ...proc.settings, id: 'other-process', eyebrow: undefined } },
      }),
    );
    assert.ok(!otherHtml.includes('confirmed before development begins.'));
  }

  const technical = sections[8];
  assert.equal(technical.layout, 'card_grid');
  if (technical.layout === 'card_grid') {
    assert.equal(technical.items.length, 5);
    assert.equal(technical.note, undefined);
  }

  const industries = sections[9];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'lp-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
  }

  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Project',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Our Services',
      href: '/services',
    });
  }

  const faq = sections[11];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
  }

  const legacyRes = resolveFlexibleLayoutForService({
    id: 5349,
    slug: 'landing-page-design',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Landing Page Design: /landing-page-design-new preview fetches post 5349, stays noindex/nofollow, canonical /landing-page-design, and uses approved 8-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/landing-page-design-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('LANDING_PAGE_SERVICE_ID = 5349'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/landing-page-design')"));
  assert.ok(previewSrc.includes('Landing Page Design Company in Kochi | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});

test('Shopify Development: 10-section import JSON preserves exact order, separates trust highlight, excludes Shopify Plus, verifies 8 services, 6 stages, 6 industries, 10 FAQs, CTAs, and production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/shopify-development-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 10);
  assert.ok(!rawStr.includes('hostingersite.com'));
  assert.ok(!rawStr.includes('Shopify Plus'));
  assert.ok(!rawStr.includes('Publish this service only if'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 10);

  // Exact 10-section ID and layout order (final_cta AFTER faq)
  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['shopify-hero', 'service_hero'],
      ['shopify-solutions', 'media_features'],
      ['shopify-why-grehasoft', 'card_grid'],
      ['shopify-services', 'card_grid'],
      ['shopify-location', 'location_band'],
      ['shopify-process', 'process_steps'],
      ['shopify-technologies', 'card_grid'],
      ['shopify-industries', 'icon_grid'],
      ['shopify-faq', 'faq'],
      ['shopify-final-cta', 'final_cta'],
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Shopify Development Company in Kochi, Kerala');
    assert.equal(hero.variant, 'centred');
  }

  // 2. Solutions (Media ID 5526 + 3 paragraphs + separate trust highlight + 6 feature highlights)
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5526);
  const solutions = sections[1];
  assert.equal(solutions.layout, 'media_features');
  if (solutions.layout === 'media_features') {
    assert.equal(solutions.variant, 'visual-right');
    assert.equal(solutions.settings.intro, '10+ Years of Software Development Experience');
    assert.equal(solutions.items.length, 6);
    assert.equal(solutions.body?.kind, 'paragraphs');
    if (solutions.body?.kind === 'paragraphs') {
      assert.equal(solutions.body.paragraphs.length, 3);
    }
    assert.equal(solutions.visual?.kind, 'image');
    if (solutions.visual?.kind === 'image') {
      assert.equal(solutions.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/shopify-2.webp');
      assert.equal(solutions.visual.width, 1149);
      assert.equal(solutions.visual.height, 1369);
    }
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        headingId: 'sp-sol-h',
        section: {
          ...solutions,
          visual: { kind: 'illustration', name: 'website-design-hero', label: 'Shopify preview' },
          settings: { ...solutions.settings, eyebrow: undefined },
        },
      }),
    );
    assert.ok(html.includes('10+ Years of Software Development Experience'));
    assert.ok(html.indexOf('tailored to your catalogue') < html.indexOf('10+ Years of Software Development Experience'));
    assert.ok(html.indexOf('10+ Years of Software Development Experience') < html.indexOf('Custom Shopify storefronts'));
  }

  // 3. Why Grehasoft (dark, 4 cards)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.variant, 'dark');
    assert.equal(why.items.length, 4);
  }

  // 4. Services (exactly 8 cards, Shopify Plus excluded)
  const services = sections[3];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'icon');
    assert.equal(services.items.length, 8);
    assert.deepEqual(
      services.items.map((it) => it.title),
      [
        'Custom Shopify Store Development',
        'Shopify Website Design and Theme Customization',
        'Shopify Store Setup and Product Catalogue',
        'Shopify Payment and Shipping Integration',
        'Shopify App and API Integration',
        'Shopify Store Migration',
        'Shopify SEO and Performance Optimization',
        'Shopify Maintenance and Support',
      ],
    );
  }

  // 5. Location Band (3 paragraphs + Kochi/Kerala/India/International markets)
  const location = sections[4];
  assert.equal(location.layout, 'location_band');
  if (location.layout === 'location_band') {
    assert.equal(location.body.kind, 'paragraphs');
    if (location.body.kind === 'paragraphs') {
      assert.equal(location.body.paragraphs.length, 3);
    }
    assert.deepEqual(location.areas, ['Kochi', 'Kerala', 'India', 'International markets']);
  }

  // 6. Process (6 stages numbered 01-06)
  const proc = sections[5];
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'sp-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('01'));
    assert.ok(html.includes('06'));
  }

  // 7. Technologies (4 cards, 2x2)
  const tech = sections[6];
  assert.equal(tech.layout, 'card_grid');
  if (tech.layout === 'card_grid') {
    assert.equal(tech.items.length, 4);
  }

  // 8. Industries (6 cards in 3x2 grid)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 6);
    assert.ok(industries.items[5].text.includes('selected Shopify configuration and plan'));
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'sp-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
  }

  // 9. FAQ (10 exact Q&As, includeInSchema=false)
  const faq = sections[8];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What does Shopify website development in Kochi include?');
    assert.equal(faq.items[9].question, 'Do you provide support after the Shopify store launches?');
    assert.ok(faq.items[4].answer.includes('rankings cannot be guaranteed.'));
  }

  // 10. Final CTA (AFTER FAQ, approved destinations)
  const finalCta = sections[9];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Shopify Project',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Contact Grehasoft',
      href: '/contact-us',
    });
  }

  // Production regression: post 5347 retains layout_type 'technology'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5347,
    slug: 'shopify-development',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Shopify Development: /shopify-development-new preview fetches post 5347, stays noindex/nofollow, canonical /shopify-development, and uses approved 8-item OfferCatalog schema without Shopify Plus or FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/shopify-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SHOPIFY_SERVICE_ID = 5347'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/shopify-development')"));
  assert.ok(previewSrc.includes('Shopify Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('Shopify Plus'));
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});

test('WooCommerce Development: 11-section import JSON preserves 100% verbatim copy, Media ID 5525, 3 projects, 9 services, 6 stages, 3 tech groups + note guard, 7 industries, 11 FAQs, CTAs, and production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/woocommerce-development-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 11);
  assert.ok(!rawStr.includes('hostingersite.com'));
  assert.ok(!rawStr.includes('Publish the following project descriptions only after confirming'));
  assert.ok(!rawStr.includes('Project evidence recommendations'));
  assert.ok(!rawStr.includes('The following options should be listed only where Grehasoft'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 11);

  // Exact 11-section ID and layout order
  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['woocommerce-hero', 'service_hero'],
      ['woocommerce-intro', 'intro_split'],
      ['woocommerce-custom-store', 'card_grid'],
      ['woocommerce-engineering', 'card_grid'],
      ['woocommerce-projects', 'card_grid'],
      ['woocommerce-services', 'card_grid'],
      ['woocommerce-process', 'process_steps'],
      ['woocommerce-technologies', 'tech_groups'],
      ['woocommerce-industries', 'icon_grid'],
      ['woocommerce-faq', 'faq'],
      ['woocommerce-final-cta', 'final_cta'],
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'WooCommerce Development Company in Kochi, Kerala');
    assert.equal(hero.variant, 'centred');
  }

  // 2. Intro (4 paragraphs + Media ID 5525)
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5525);
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 4);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/06/woocommere.webp');
      assert.equal(intro.visual.width, 1086);
      assert.equal(intro.visual.height, 1448);
    }
  }

  // 3. Custom Store (3 paragraphs + 6 feature cards)
  const customStore = sections[2];
  assert.equal(customStore.layout, 'card_grid');
  if (customStore.layout === 'card_grid') {
    assert.equal(customStore.items.length, 6);
    assert.equal((customStore.settings.intro || '').split('\n\n').length, 3);
  }

  // 4. Engineering (dark 3+2, 5 items, migration preserves 2 paragraphs + caveat)
  const engineering = sections[3];
  assert.equal(engineering.layout, 'card_grid');
  if (engineering.layout === 'card_grid') {
    assert.equal(engineering.variant, 'dark');
    assert.equal(engineering.items.length, 5);
    assert.equal(engineering.items[2].text.split('\n\n').length, 2);
    assert.ok(engineering.items[2].text.includes('Rankings cannot be guaranteed during a migration.'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'wc-eng-h',
        section: { ...engineering, settings: { ...engineering.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 5. Projects (all 3 verbatim projects)
  const projects = sections[4];
  assert.equal(projects.layout, 'card_grid');
  if (projects.layout === 'card_grid') {
    assert.equal(projects.items.length, 3);
    assert.deepEqual(
      projects.items.map((it) => it.title),
      [
        'Krysta by Kelvin International — Jewellery E-commerce',
        'Neoflex Safety Products — B2B Industrial E-commerce',
        'Saundarya Boutique n Designz — Fashion E-commerce',
      ],
    );
  }

  // 6. Services (all 9 verbatim services, including CCAvenue, wholesale/subscriptions/multi-vendor)
  const services = sections[5];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.items.length, 9);
    assert.ok(services.items[3].text.includes('CCAvenue'));
    assert.equal(services.items[7].title, 'Wholesale, Subscription and Marketplace Development');
  }

  // 7. Process (6 stages numbered 01-06, no duplicated numeric prefixes)
  const proc = sections[6];
  const rawSteps = rawRows[6].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.steps.length, 6);
    for (const step of proc.steps) {
      assert.ok(!/^\d+\.\s/.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
  }

  // 8. Technologies (3 groups: 4 + 4 + 6 = 14 chips + closing React/Next.js note rendered ONLY for woocommerce-technologies)
  const tech = sections[7];
  assert.equal(tech.layout, 'tech_groups');
  if (tech.layout === 'tech_groups') {
    assert.equal(tech.groups.length, 3);
    assert.deepEqual(
      tech.groups.map((g) => g.chips.length),
      [4, 4, 6],
    );
    assert.ok(tech.note?.includes('not mandatory components of every standard WooCommerce store.'));
    const html = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'wc-tech-h',
        section: { ...tech, settings: { ...tech.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('not mandatory components of every standard WooCommerce store.'));
    const otherHtml = renderToStaticMarkup(
      React.createElement(TechGroups, {
        headingId: 'other-tech-h',
        section: { ...tech, settings: { ...tech.settings, id: 'other-technologies', eyebrow: undefined } },
      }),
    );
    assert.ok(!otherHtml.includes('not mandatory components of every standard WooCommerce store.'));
  }

  // 9. Industries (7 categories in 2-col layout)
  const industries = sections[8];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'wc-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
  }

  // 10. FAQ (11 exact Q&As, includeInSchema=false)
  const faq = sections[9];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What is WooCommerce development?');
    assert.equal(faq.items[10].question, 'Do you provide WooCommerce development outside Kerala?');
  }

  // 11. Final CTA (2 paragraphs + approved CTA destinations)
  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok(finalCta.settings.intro?.includes('product discovery and checkout'));
    assert.ok(finalCta.body?.includes('Tell Grehasoft about your products'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Discuss Your Project',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Contact Grehasoft',
      href: '/contact-us',
    });
  }

  // Production regression: post 5345 retains layout_type 'technology'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5345,
    slug: 'woocommerce-development',
    acf: { layout_type: 'technology', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('WooCommerce Development: /woocommerce-development-new preview fetches post 5345, stays noindex/nofollow, canonical /woocommerce-development, and uses approved 9-item OfferCatalog schema', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/woocommerce-development-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('WOOCOMMERCE_SERVICE_ID = 5345'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/woocommerce-development')"));
  assert.ok(previewSrc.includes('WooCommerce Development Company in Kochi, Kerala | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 9);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('TechnologyTemplate'));
});