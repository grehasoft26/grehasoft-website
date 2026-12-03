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



test('SEO Service Page: 14-section import JSON parses cleanly with exact layouts, factual safeguards, internal links, WhatsApp CTA, and scoped rendering', () => {
  const raw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/seo-service-sections-import.json'),
    'utf8',
  );
  assert.ok(!raw.includes('hostingersite.com'), 'must not contain staging URLs');
  assert.ok(!raw.includes('10+ Years'), 'must not publish unverified 10+ Years metric');
  assert.ok(!raw.includes('#1 Google Ranking'), 'must not include unverified #1 ranking claims');
  assert.ok(!raw.includes('Business Gate'), 'must not include duplicate/unverified Business Gate case studies');

  const parsed = parseServiceSectionsJson(raw);
  assert.equal(parsed.issues.length, 0);
  assert.equal(parsed.sections.length, 14);

  const sections = parsed.sections;
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'intro_split',
      'card_grid',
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
    assert.equal(hero.subtitle, 'SEO Company in Kochi, Kerala – Professional SEO, AEO & GEO Services');
    assert.equal(hero.visual, undefined);
    assert.equal(hero.settings.cta?.href, 'https://wa.me/918921540183');
  }

  // Section 02: Intro Split with Media ID 5702
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(intro.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/seo-services-2.webp');
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
    }
  }

  // Section 03: Why Choose Grehasoft (6 items -> 3x2 grid with green headings)
  const whyChoose = sections[2];
  assert.equal(whyChoose.layout, 'card_grid');
  if (whyChoose.layout === 'card_grid') {
    assert.equal(whyChoose.items.length, 6);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'seo-why-h',
        section: { ...whyChoose, settings: { ...whyChoose.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 04: Two-column editorial text band
  const approach = sections[3];
  assert.equal(approach.layout, 'text_band');
  if (approach.layout === 'text_band') {
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        headingId: 'seo-app-h',
        section: { ...approach, settings: { ...approach.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('md:grid-cols-2'));
  }

  // Section 05: Proof without unverified stat metric and retaining all 3 paragraphs
  const proof = sections[4];
  assert.equal(proof.layout, 'proof');
  if (proof.layout === 'proof') {
    assert.equal(proof.statValue, undefined);
    assert.equal(proof.statLabel, undefined);
    const html = renderToStaticMarkup(
      React.createElement(Proof, {
        headingId: 'seo-proof-h',
        section: { ...proof, settings: { ...proof.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('From technical audits and keyword research'));
    assert.ok(html.includes('SEO is an ongoing process.'));
  }

  // Section 07: Core SEO Services (9 items -> 3x3 grid with green headings)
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
    assert.ok(html.includes('flex items-center gap-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 09: Local SEO (4 pillars + contextual link to /google-business-profile)
  const localSeo = sections[8];
  assert.equal(localSeo.layout, 'media_features');
  if (localSeo.layout === 'media_features') {
    assert.equal(localSeo.items.length, 4);
    assert.equal(localSeo.body?.kind, 'html');
    if (localSeo.body?.kind === 'html') {
      assert.ok(localSeo.body.html.includes('/google-business-profile'));
    }
  }

  // Section 10: SEO Strategy (7 dark cards -> balanced 4+3 lg:grid-cols-8, left-aligned compact)
  const strategy = sections[9];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'seo-strat-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('lg:col-start-6'));
    assert.ok(html.includes('w-full max-w-none [text-wrap:wrap]'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 11: SEO Process (7 numbered steps -> 4+3 centered, no external floating badges)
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
    assert.ok(html.includes('01 — SEO Audit'));
    assert.ok(html.includes('07 — Reporting &amp; Analytics'));
  }

  // Section 12: Industries (9 items -> 3x3 left-aligned horizontal cards with green headings)
  const industries = sections[11];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 9);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'seo-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5'));
    assert.ok(html.includes('flex items-center gap-3'));
    assert.ok(html.includes('text-[#1AB728]'));
  }

  // Section 13: 12 FAQs, includeInSchema=false
  const faq = sections[12];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.variant, 'split');
    assert.equal(faq.items.length, 12);
    assert.equal(faq.includeInSchema, false);
  }

  // Section 14: Final CTA with external WhatsApp link opening safely in new tab + internal /contact-us
  const finalCta = sections[13];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.equal(finalCta.settings.cta?.label, 'Get a Free SEO Audit');
    assert.equal(finalCta.settings.cta?.href, 'https://wa.me/918921540183');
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



test('SEO Service Page: /seo-new preview targets post 4788 and stays noindex/nofollow with canonical /seo', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/seo-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('SEO_SERVICE_ID = 4788'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("canonical: absoluteUrl('/seo')"));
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
    assert.ok(html.includes('w-full max-w-none [text-wrap:wrap]'));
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
