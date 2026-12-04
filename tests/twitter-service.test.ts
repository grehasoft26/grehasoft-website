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

test('Twitter Marketing: 10-section import JSON preserves exact order, verbatim copy, Media ID 5490, 8 services, 7 dark strategy blocks, 7 stages, 10 industries, 10 FAQs, CTAs, and digital-marketing production regression safety', () => {
  const rawStr = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/twitter-sections-import.json'),
    'utf8',
  );
  const rawRows = JSON.parse(rawStr) as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(rawRows));
  assert.equal(rawRows.length, 10);
  assert.ok(!rawStr.includes('hostingersite.com'));

  const { sections, issues } = parseServiceSectionsJson(rawStr);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 10);

  // Exact 10-section ID and layout order (final_cta AFTER faq)
  assert.deepEqual(
    sections.map((s) => [s.settings.id, s.layout]),
    [
      ['twitter-hero', 'service_hero'],
      ['twitter-intro', 'intro_split'],
      ['twitter-audience-strategy', 'card_grid'],
      ['twitter-services', 'card_grid'],
      ['twitter-business-value', 'card_grid'],
      ['twitter-strategy', 'card_grid'],
      ['twitter-process', 'process_steps'],
      ['twitter-industries', 'icon_grid'],
      ['twitter-faq', 'faq'],
      ['twitter-final-cta', 'final_cta'],
    ],
  );

  // 1. Hero
  const hero = sections[0];
  assert.equal(hero.layout, 'service_hero');
  if (hero.layout === 'service_hero') {
    assert.equal(hero.h1, 'Twitter Marketing Services in Kochi, Kerala');
    assert.equal(hero.variant, 'centred');
  }

  // 2. Intro (4 paragraphs + Media ID 5490)
  const rawVisual = rawRows[1].visual as Record<string, unknown>;
  assert.equal(rawVisual.id, 5490);
  const intro = sections[1];
  assert.equal(intro.layout, 'intro_split');
  if (intro.layout === 'intro_split') {
    assert.equal(intro.variant, 'visual-right');
    assert.equal(intro.body.kind, 'paragraphs');
    if (intro.body.kind === 'paragraphs') {
      assert.equal(intro.body.paragraphs.length, 4);
    }
    assert.equal(intro.visual?.kind, 'image');
    if (intro.visual?.kind === 'image') {
      assert.equal(
        intro.visual.url,
        'https://cms.grehasoft.com/wp-content/uploads/2026/05/twitter-marketing.webp',
      );
      assert.equal(intro.visual.width, 1122);
      assert.equal(intro.visual.height, 1402);
    }
  }

  // 3. Audience-Focused Strategy (2 intro paragraphs + 6 blocks)
  const audience = sections[2];
  assert.equal(audience.layout, 'card_grid');
  if (audience.layout === 'card_grid') {
    assert.equal(audience.variant, 'icon');
    assert.equal(audience.items.length, 6);
    assert.equal((audience.settings.intro || '').split('\n\n').length, 2);
  }

  // 4. Twitter Services (8 items, 2-col 4x2)
  const services = sections[3];
  assert.equal(services.layout, 'card_grid');
  if (services.layout === 'card_grid') {
    assert.equal(services.variant, 'icon');
    assert.equal(services.items.length, 8);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'tw-svc-h',
        section: { ...services, settings: { ...services.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-2'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // 5. Business Value (6 items, 3x2)
  const value = sections[4];
  assert.equal(value.layout, 'card_grid');
  if (value.layout === 'card_grid') {
    assert.equal(value.variant, 'icon');
    assert.equal(value.items.length, 6);
  }

  // 6. Strategy First (dark balanced 4+3 via DARK_SLOTS_7, 7 blocks)
  const strategy = sections[5];
  assert.equal(strategy.layout, 'card_grid');
  if (strategy.layout === 'card_grid') {
    assert.equal(strategy.variant, 'dark');
    assert.equal(strategy.items.length, 7);
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'tw-str-h',
        section: { ...strategy, settings: { ...strategy.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
  }

  // 7. Process (7 stages numbered 01-07, no duplicated 01 — prefix, global 4+3 lg:grid-cols-8)
  const proc = sections[6];
  const rawSteps = rawRows[6].steps as Array<Record<string, unknown>>;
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
      assert.ok(!/^\d{2}\s*[—-]/i.test(step.title), `step title should not duplicate prefix: ${step.title}`);
    }
    const html = renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: 'tw-proc-h',
        section: { ...proc, settings: { ...proc.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('lg:grid-cols-8'));
    assert.ok(html.includes('text-left'));
    assert.ok(html.includes('01'));
    assert.ok(html.includes('07'));
  }

  // 8. Industries (10 cards in 2-col 5x2 grid on white bg with alternating blue/green cards)
  const industries = sections[7];
  assert.equal(industries.layout, 'icon_grid');
  if (industries.layout === 'icon_grid') {
    assert.equal(industries.items.length, 10);
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'tw-ind-h',
        section: { ...industries, settings: { ...industries.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('bg-white text-text-gray'));
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // 9. FAQ (10 exact Q&As, includeInSchema=false)
  const faq = sections[8];
  assert.equal(faq.layout, 'faq');
  if (faq.layout === 'faq') {
    assert.equal(faq.items.length, 10);
    assert.equal(faq.includeInSchema, false);
    assert.equal(faq.items[0].question, 'What are Twitter (X) marketing services?');
    assert.equal(faq.items[9].question, 'How should I choose a Twitter marketing company in Kerala?');
  }

  // 10. Final CTA (AFTER FAQ, 2 paragraphs + approved destinations)
  const finalCta = sections[9];
  assert.equal(finalCta.layout, 'final_cta');
  if (finalCta.layout === 'final_cta') {
    assert.ok(finalCta.settings.intro?.includes('improve your business presence'));
    assert.ok(finalCta.body?.includes('Tell us about your goals'));
    assert.deepEqual(finalCta.settings.cta, {
      label: 'Start Your Campaign',
      href: 'https://wa.me/918921540183',
    });
    assert.deepEqual(finalCta.settings.ctaSecondary, {
      label: 'Talk to Our Marketing Team',
      href: '/contact-us',
    });
  }

  // Production regression: post 5027 retains layout_type 'digital-marketing'
  const legacyRes = resolveFlexibleLayoutForService({
    id: 5027,
    slug: 'twitter',
    acf: { layout_type: 'digital-marketing', service_sections_json: rawStr },
  });
  assert.equal(legacyRes.useFlexible, false);
  assert.equal(legacyRes.sections.length, 0);
});

test('Twitter Marketing: /twitter-new preview fetches post 5027, stays noindex/nofollow, non-www canonical /twitter, and uses approved 8-item OfferCatalog schema without FAQPage', () => {
  const previewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'app/twitter-new/page.tsx'),
    'utf8',
  );
  assert.ok(previewSrc.includes('fetchWordPressServiceSectionsById'));
  assert.ok(previewSrc.includes('TWITTER_SERVICE_ID = 5027'));
  assert.ok(previewSrc.includes('index: false, follow: false'));
  assert.ok(previewSrc.includes("absoluteUrl('/twitter')"));
  assert.ok(previewSrc.includes('Twitter Marketing Services in Kochi | X Ads | Grehasoft'));
  assert.ok(previewSrc.includes("'@type': 'WebPage'"));
  assert.ok(previewSrc.includes("'@type': 'Service'"));
  assert.ok(previewSrc.includes("'@type': 'BreadcrumbList'"));
  assert.ok(previewSrc.includes("'@type': 'AdministrativeArea'"));
  assert.ok(previewSrc.includes("'@type': 'BusinessAudience'"));
  assert.ok(previewSrc.includes('alternateName:'));
  assert.ok(previewSrc.includes("category: 'Social Media Marketing'"));
  assert.ok(previewSrc.includes('#localbusiness'));
  assert.ok(previewSrc.includes('#website'));
  assert.ok(previewSrc.includes("'@type': 'OfferCatalog'"));
  assert.equal((previewSrc.match(/'@type': 'Offer'/g) || []).length, 8);
  assert.ok(!previewSrc.includes('www.grehasoft.com'));
  assert.ok(!previewSrc.includes('hostingersite.com'));
  assert.ok(!previewSrc.includes('#organization'));
  assert.ok(!previewSrc.includes("'@type': 'Organization'"));
  assert.ok(!previewSrc.includes("'@type': 'FAQPage'"));
  assert.ok(!previewSrc.includes('"@type": "FAQPage"'));
  assert.ok(!previewSrc.includes('schema_json'));
  assert.ok(!previewSrc.includes('DigitalMarketingTemplate'));
});
