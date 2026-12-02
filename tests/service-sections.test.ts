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
  assert.ok(routeSrc.includes('{schemaScript}'));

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
  assert.ok(noImageSplitStr.includes('lg:max-w-[66rem] lg:text-wrap'));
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

  // 3. Website Design split-visual hero WITH visual -> unchanged 2-column split layout
  const wdesHero = adaptSections(websiteDesignSections).sections[0];
  assert.equal(wdesHero.layout, 'service_hero');
  if (wdesHero.layout === 'service_hero') {
    const splitVisualTree = ServiceHero({ section: wdesHero });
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

  // 1. IntroSplit with uploaded WP image (visual-left) -> framed card + 16/11 aspect + 60/40 grid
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
  assert.ok(introImgCls.includes('rounded-[24px]'));
  assert.ok(introImgCls.includes('aspect-[16/11]'));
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

  // 5. FinalCta -> centered content-focused navy card without FinalCtaVisual illustration
  const ctaTree = FinalCta({
    headingId: 'final-cta-h',
    section: {
      layout: 'final_cta',
      settings: {
        id: 'website-consultation',
        background: 'navy',
        eyebrow: 'Start Your Project',
        heading: "Ready to Build a Website for Your Business?",
        intro: 'A successful website starts with the right structure.',
        cta: { label: 'Get a Website Consultation', href: '/contact-us' },
      },
      body: 'Share your requirements with Grehasoft.',
    },
  });
  const ctaCls = collectClasses(ctaTree);
  assert.ok(ctaCls.includes('max-w-3xl'));
  assert.ok(ctaCls.includes('py-16 md:py-24'));
  assert.ok(!ctaCls.includes('lg:col-span-5'));
  const finalCtaSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/FinalCta.tsx'), 'utf8');
  assert.ok(!finalCtaSrc.includes('FinalCtaVisual'));

  // 5b. Website Development FinalCta (start-your-website-project) -> compact, single-line desktop heading, full-width copy
  const wdFinalCtaTree = FinalCta({
    headingId: 'wd-final-cta-h',
    section: {
      layout: 'final_cta',
      settings: {
        id: 'start-your-website-project',
        background: 'navy',
        eyebrow: 'Start Your Project',
        heading: "Let's Build a Website Around Your Business",
        intro: 'A successful website starts with the right structure.',
        cta: { label: 'Discuss Your Website Project', href: '/contact-us' },
        ctaSecondary: { label: 'View Our Portfolio', href: '/portfolio' },
      },
      body: 'Share your business requirements with Grehasoft.',
    },
  });
  const wdCtaCls = collectClasses(wdFinalCtaTree);
  assert.ok(wdCtaCls.includes('py-10 md:py-14'));
  assert.ok(wdCtaCls.includes('xl:whitespace-nowrap'));
  assert.ok(!wdCtaCls.includes('max-w-3xl'));
  assert.ok(!wdCtaCls.includes('max-w-2xl'));
  assert.ok(!wdCtaCls.includes('block text-white'));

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
