import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import { resolveFlexibleLayoutForService } from '../lib/service-sections/wordpress';
import CardGrid from '../components/service-sections/sections/CardGrid';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import IconGrid from '../components/service-sections/sections/IconGrid';

test('Pinterest Marketing: 11-section import JSON preserves exact order, 10 services, 11 FAQs, 7 stages, Media ID 5487, CTAs, layout guards, and digital-marketing production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/pinterest-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 11);
  assert.ok(!rawStr.includes('hostingersite.com'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 11);

  // Exact 11-section ID and layout order (final_cta AFTER faq)
  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['pinterest-hero', 'service_hero'],
      ['pinterest-strategic-marketing', 'media_features'],
      ['pinterest-why-grehasoft', 'card_grid'],
      ['pinterest-visual-discovery', 'text_band'],
      ['pinterest-services', 'card_grid'],
      ['pinterest-business-value', 'card_grid'],
      ['pinterest-strategy', 'card_grid'],
      ['pinterest-process', 'process_steps'],
      ['pinterest-industries', 'icon_grid'],
      ['pinterest-faq', 'faq'],
      ['pinterest-final-cta', 'final_cta'],
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Pinterest Marketing Services in Kochi, Kerala');
    assert.equal(hero.variant, 'centred');
  }

  // 2. Strategic Pinterest Marketing (3 paragraphs + 4 trust strip items + Media ID 5487)
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5487);
  const strategic = sections[1];
  assert.equal(strategic.layout, 'media_features');
  if (strategic.layout === 'media_features') {
    assert.equal(strategic.variant, 'visual-right');
    assert.equal(strategic.items.length, 4);
    assert.equal(strategic.body?.kind, 'paragraphs');
    if (strategic.body?.kind === 'paragraphs') {
      assert.equal(strategic.body.paragraphs.length, 3);
    }
    assert.equal(strategic.visual?.kind, 'image');
    if (strategic.visual?.kind === 'image') {
      assert.equal(
        strategic.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/pinterest_marketing-2.webp',
      );
      assert.equal(strategic.visual.width, 1122);
      assert.equal(strategic.visual.height, 1402);
    }
  }

  // 3. Why Grehasoft (dark balanced 3+2, 5 highlights)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.variant, 'dark');
    assert.equal(why.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'pin-why-h',
        section: { ...why, settings: { ...why.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 4. Visual Discovery (text_band, 3 paragraphs, no cards)
  const visual = sections[3];
  assert.equal(visual.layout, 'text_band');
  if (visual.layout === 'text_band') {
    assert.equal(visual.body.kind, 'paragraphs');
    if (visual.body.kind === 'paragraphs') {
      assert.equal(visual.body.paragraphs.length, 3);
    }
  }

  // 5. Pinterest Services (10 cards, 2-col 5x2, alternating blue/green on pure white bg)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'icon');
    assert.equal(services.items.length, 10);
    assert.equal(services.items[9].title, 'Pinterest Measurement & Conversion Tracking');
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'pin-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-2'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // 6. Business Value (dark balanced 3+2, 5 cards)
  const value = sections[5];
  assert.equal(value.layout, 'card_grid');
  if (value.layout === 'card_grid') {
    assert.equal(value.variant, 'dark');
    assert.equal(value.items.length, 5);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'pin-val-h',
        section: { ...value, settings: { ...value.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
  }

  // 7. Strategy & Planning (8 blocks, 2-col 4x2)
  const strategy = sections[6];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'icon');
    assert.equal(strategy.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'pin-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-2'));
  }

  // 8. Our Process (7 stages numbered 01-07, no Stage 01 — prefix, no intro, global 4+3 lg:grid-cols-8)
  const proc = sections[7];
  const rawSteps = rawRows[7].steps as Array<Record<string, unknown>>;
  assert.deepEqual(
    rawSteps.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06', '07'],
  );
  assert.equal(proc.layout, 'process_steps');
  if (proc.layout === 'process_steps') {
    assert.equal(proc.variant, 'stepper');
    assert.equal(proc.settings.intro, undefined);
    assert.equal(proc.steps.length, 7);
    for (const step of proc.steps) {
      assert.ok(!/^Stage\s*\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'pin-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-left'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 9. Industries (8 cards in 2-col 4x2 grid)
  const industries = sections[8];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'pin-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // 10. FAQ (11 exact Q&As, includeInSchema=false)
  const faq = sections[9];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 11);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What are Pinterest marketing services?');
    assert.equal(faq.items[10].question, 'Do you provide customized Pinterest marketing plans?');
  }

  // 11. Final CTA (AFTER FAQ, approved destinations)
  const finalCta = sections[10];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Get Started',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Explore Digital Marketing Services',
      href: '/digital-marketing',
    });
  }

  // Production regression: post 5026 retains layout_type 'digital-marketing'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5026,
    slug: 'pinterest',
    acf: { layout_type: 'digital-marketing', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Pinterest Marketing: /pinterest-new preview fetches post 5026, stays noindex/nofollow, canonical /pinterest, exact source title, and 6-item OfferCatalog schema without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/pinterest-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('PINTEREST_SERVICE_ID = 5026'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/pinterest')"));
  assert.ok(previewSrc.includes('Pinterest Marketing Services in Kochi, Kerala| Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'BusinessAudience'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 6);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('DigitalMarketingTemplate'));
});
