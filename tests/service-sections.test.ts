// Flexible service-section adapter, sanitizer & ACF-readiness component tests.
// Run: npx tsx --test tests/service-sections.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import { Check, Layers, Rocket, ShieldCheck } from 'lucide-react';
import { adaptSection, adaptSections, toLink, toRichText, toVisual } from '../lib/service-sections/adapters';
import { sanitizeRichTextHtml } from '../lib/service-sections/sanitize';
import { websiteDesignSections } from '../lib/service-sections/data/website-design';
import { getIcon, RichTextBlock, Visual } from '../components/service-sections/parts';
import CardGrid from '../components/service-sections/sections/CardGrid';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import TextBand from '../components/service-sections/sections/TextBand';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import TechGroups from '../components/service-sections/sections/TechGroups';
import Proof from '../components/service-sections/sections/Proof';
import LocationBand from '../components/service-sections/sections/LocationBand';
import Faq from '../components/service-sections/sections/Faq';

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

test('ProcessSteps respects stepper and vertical variants, ACF step icons, and removes index highlights', () => {
  const baseSection = {
    layout: 'process_steps' as const,
    settings: { background: 'white' as const, heading: 'Delivery Steps' },
    steps: [
      { icon: 'Rocket', title: 'Kickoff', text: 'Start' },
      { title: 'Build', text: 'No icon fallback' },
      { icon: 'ShieldCheck', title: 'Verify', text: 'Check' },
    ],
  };

  const stepperHtml = renderToStaticMarkup(
    React.createElement(ProcessSteps, { headingId: 'ps-s', section: { ...baseSection, variant: 'stepper' } }),
  );
  assert.ok(stepperHtml.includes('lg:grid-cols-4'));
  assert.ok(stepperHtml.includes('lucide-rocket'));
  assert.ok(stepperHtml.includes('lucide-shield-check'));
  assert.ok(stepperHtml.includes('02'));
  assert.ok(!stepperHtml.includes('bg-[#EFF5FF]'));
  assert.ok(!stepperHtml.includes('bg-[#EEFCF1]'));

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
