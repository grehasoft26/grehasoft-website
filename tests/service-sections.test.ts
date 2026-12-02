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
import ServiceSections from '../components/service-sections/ServiceSections';
import IconGrid from '../components/service-sections/sections/IconGrid';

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
  assert.ok(introImgCls.includes('w-full max-w-none [text-wrap:wrap]'));
  assert.ok(!introImgCls.includes('text-balance'));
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
    assert.ok(ctaCls.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(svcHtml.includes('w-full max-w-none [text-wrap:wrap]'));
    assert.ok(!svcHtml.includes('lg:col-span-6'));
    assert.ok(!svcHtml.includes('text-balance'));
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
    assert.ok(whyWpHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(indHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(techHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(procHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(proofHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(wpProjHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(bvHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(introStr.includes('w-full max-w-none [text-wrap:wrap]'));
    assert.ok(!introStr.includes('text-balance'));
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
    assert.ok(projHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(seoHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(procHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(techHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
    assert.ok(bizHtml.includes('w-full max-w-none [text-wrap:wrap]'));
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
