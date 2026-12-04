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

test('LinkedIn Marketing: 13-section import JSON preserves exact order, verbatim copy, concluding notes, Media ID 5483, CTAs, 15 FAQs, layout guards, and digital-marketing production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/linkedin-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 13);
  assert.ok(!rawStr.includes('hostingersite.com'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 13);

  // Exact 13-section ID and layout order (final_cta BEFORE faq)
  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['linkedin-hero', 'service_hero'],
      ['linkedin-b2b-advertising', 'media_features'],
      ['linkedin-why-grehasoft', 'card_grid'],
      ['linkedin-campaign-strategy', 'card_grid'],
      ['linkedin-services', 'card_grid'],
      ['linkedin-campaign-types', 'card_grid'],
      ['linkedin-why-b2b', 'card_grid'],
      ['linkedin-markets', 'card_grid'],
      ['linkedin-campaign-planning', 'process_steps'],
      ['linkedin-management-process', 'process_steps'],
      ['linkedin-industries', 'icon_grid'],
      ['linkedin-final-cta', 'final_cta'],
      ['linkedin-faq', 'faq'],
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'LinkedIn Ads Agency in Kochi, Kerala');
    assert.equal(hero.variant, 'centred');
  }

  // 2. B2B LinkedIn Advertising (4 paragraphs + 4 highlights + Media ID 5483)
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5483);
  const b2b = sections[1];
  assert.equal(b2b.layout, 'media_features');
  if (b2b.layout === 'media_features') {
    assert.equal(b2b.variant, 'visual-right');
    assert.equal(b2b.items.length, 4);
    assert.equal(b2b.body?.kind, 'paragraphs');
    if (b2b.body?.kind === 'paragraphs') {
      assert.equal(b2b.body.paragraphs.length, 4);
    }
    assert.equal(b2b.visual?.kind, 'image');
    if (b2b.visual?.kind === 'image') {
      assert.equal(b2b.visual.url, 'https://cms.grehasoft.com/wp-content/uploads/2026/05/linkedIn-2.webp');
      assert.equal(b2b.visual.width, 1122);
      assert.equal(b2b.visual.height, 1402);
    }
  }

  // 3. Why Grehasoft (2 paragraphs + 6 highlights)
  const why = sections[2];
  assert.equal(why.layout, 'card_grid');
  if (why.layout === 'card_grid') {
    assert.equal(why.variant, 'icon');
    assert.equal(why.items.length, 6);
    assert.equal((why.settings.intro || '').split('\n\n').length, 2);
  }

  // 4. Campaign Strategy (2 paragraphs + 6 blocks)
  const strategy = sections[3];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'icon');
    assert.equal(strategy.items.length, 6);
    assert.equal((strategy.settings.intro || '').split('\n\n').length, 2);
  }

  // 5. LinkedIn Advertising Solutions (1 paragraph + 9 services)
  const services = sections[4];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'icon');
    assert.equal(services.items.length, 9);
  }

  // 6. Campaign Types & Objectives (1 intro + 6 blocks + concluding note rendered)
  const types = sections[5];
  assert.equal(types.layout, 'card_grid');
  if (types.layout === 'card_grid') {
    assert.equal(types.variant, 'icon');
    assert.equal(types.items.length, 6);
    assert.ok(types.note?.includes('depends on the audience, offer, sales cycle'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'li-types-h',
        section: { ...types, settings: { ...types.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('depends on the audience, offer, sales cycle'));
  }

  // 7. Why LinkedIn for B2B (dark balanced 3+2, 2 intro + 5 blocks + concluding note rendered)
  const whyB2b = sections[6];
  assert.equal(whyB2b.layout, 'card_grid');
  if (whyB2b.layout === 'card_grid') {
    assert.equal(whyB2b.variant, 'dark');
    assert.equal(whyB2b.items.length, 5);
    assert.equal((whyB2b.settings.intro || '').split('\n\n').length, 2);
    assert.ok(whyB2b.note?.includes('create greater relevance between the business'));
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'li-whyb2b-h',
        section: { ...whyB2b, settings: { ...whyB2b.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-6'));
    assert.ok(html.includes('create greater relevance between the business'));
  }

  // 8. Kochi to Global Markets (4 location cards in 2-col 2x2)
  const markets = sections[7];
  assert.equal(markets.layout, 'card_grid');
  if (markets.layout === 'card_grid') {
    assert.equal(markets.variant, 'icon');
    assert.equal(markets.items.length, 4);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'li-mkt-h',
        section: { ...markets, settings: { ...markets.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-2'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
  }

  // 9. Campaign Planning (8 steps, stepper 4x2, no duplicated Step 01 — prefix)
  const planning = sections[8];
  assert.equal(planning.layout, 'process_steps');
  if (planning.layout === 'process_steps') {
    assert.equal(planning.variant, 'stepper');
    assert.equal(planning.steps.length, 8);
    for (const step of planning.steps) {
      assert.ok(!/^Step\s*\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'li-plan-h',
        section: { ...planning, settings: { ...planning.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-4'));
    assert.ok(html.includes('text-left'));
  }

  // 10. Campaign Management Process (8 stages, vertical, NO invented intro)
  const mgmt = sections[9];
  assert.equal(mgmt.layout, 'process_steps');
  if (mgmt.layout === 'process_steps') {
    assert.equal(mgmt.variant, 'vertical');
    assert.equal(mgmt.settings.intro, undefined);
    assert.equal(mgmt.steps.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'li-mgmt-h',
        section: { ...mgmt, settings: { ...mgmt.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('text-left'));
  }

  // 11. Industries (8 cards in 2-col 4x2 grid)
  const industries = sections[10];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'li-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // 12. Final CTA (BEFORE FAQ, approved destinations)
  const finalCta = sections[11];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Start Your LinkedIn Campaign',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Talk to Our LinkedIn Ads Team',
      href: '/contact-us',
    });
  }

  // 13. FAQ (15 exact Q&As, includeInSchema=false)
  const faq = sections[12];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 15);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What does a LinkedIn Ads Agency in Kochi do?');
    assert.equal(faq.items[14].question, 'How do I start a LinkedIn Ads campaign with Grehasoft?');
  }

  // Production regression: post 5025 retains layout_type 'digital-marketing'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5025,
    slug: 'linkedin',
    acf: { layout_type: 'digital-marketing', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('LinkedIn Marketing: /linkedin-new preview fetches post 5025, stays noindex/nofollow, canonical /linkedin, and uses approved 8-item OfferCatalog schema without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/linkedin-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('LINKEDIN_SERVICE_ID = 5025'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/linkedin')"));
  assert.ok(previewSrc.includes('LinkedIn Ads Agency in Kochi | B2B Lead Generation | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea', name: 'Kerala'"));
  assert.ok(previewSrc.includes("'@type': 'BusinessAudience'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#/schema/organization/1'));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('DigitalMarketingTemplate'));
});
