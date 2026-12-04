import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import CardGrid from '../components/service-sections/sections/CardGrid';
import IconGrid from '../components/service-sections/sections/IconGrid';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import ServiceHero from '../components/service-sections/sections/ServiceHero';

test('Global paragraph width, alternating card backgrounds, and pure white section backgrounds on CardGrid/AnimatedFeatureGrid and IconGrid', () => {
  const wcRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/woocommerce-development-sections-import.json'),
    'utf8',
  );
  const { sections: wcSections } = parseServiceSectionsJson(wcRaw);

  // Full-width intro paragraph without max-w-5xl or line-clamp
  const customStore = wcSections[2];
  assert.equal(customStore.layout, 'card_grid');
  if (customStore.layout === 'card_grid') {
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'global-wc-cs',
        section: { ...customStore, settings: { ...customStore.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('mt-3 w-full max-w-none text-[15px] leading-[1.68] md:text-base'));
    assert.ok(!html.includes('line-clamp'));
    assert.ok(!html.includes('max-w-5xl'));
    assert.ok(html.includes('bg-white text-text-gray'));
    assert.ok(!html.includes('bg-[#F6F8FD]'));
  }

  // AnimatedFeatureGrid via CardGrid light icon variant: pure white section bg + alternating blue/green cards
  const wcServices = wcSections[5];
  assert.equal(wcServices.layout, 'card_grid');
  if (wcServices.layout === 'card_grid') {
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        headingId: 'global-wc-svc',
        section: { ...wcServices, settings: { ...wcServices.settings, eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('bg-white text-text-gray'));
    assert.ok(!html.includes('bg-[#F6F8FD]'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // IconGrid left-aligned horizontal cards: pure white section bg + alternating blue/green cards
  const wcInd = wcSections[8];
  assert.equal(wcInd.layout, 'icon_grid');
  if (wcInd.layout === 'icon_grid') {
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: 'global-wc-ind',
        section: { ...wcInd, settings: { ...wcInd.settings, background: 'tint', eyebrow: undefined } },
      }),
    );
    assert.ok(html.includes('bg-white text-text-gray'));
    assert.ok(!html.includes('bg-[#F6F8FD]'));
    assert.ok(html.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
    assert.ok(html.includes('border-[#C9E8D1] bg-[#EAF8EE]'));
  }

  // Default 5-col IconGrid card grid: pure white section bg + alternating blue/green cards
  const defaultIconHtml = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'global-default-ig',
      section: {
        layout: 'icon_grid',
        variant: '5-col',
        settings: { background: 'tint', heading: 'Default Grid' },
        items: [
          { title: 'Odd Item', text: 'First' },
          { title: 'Even Item', text: 'Second' },
        ],
      },
    }),
  );
  assert.ok(defaultIconHtml.includes('bg-white text-text-gray'));
  assert.ok(!defaultIconHtml.includes('bg-[#F6F8FD]'));
  assert.ok(defaultIconHtml.includes('border-[#C9DCFF] bg-[#EAF2FF]'));
  assert.ok(defaultIconHtml.includes('border-[#C9E8D1] bg-[#EAF8EE]'));

  // IconGrid variant="index" must NOT receive alternating card backgrounds or override tint background
  const indexHtml = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'global-index-ig',
      section: {
        layout: 'icon_grid',
        variant: 'index',
        settings: { background: 'tint', heading: 'Index List' },
        items: [
          { title: 'Row 1', text: 'First' },
          { title: 'Row 2', text: 'Second' },
        ],
      },
    }),
  );
  assert.ok(indexHtml.includes('bg-[#F6F8FD]'));
  assert.ok(!indexHtml.includes('bg-[#EAF2FF]'));
  assert.ok(!indexHtml.includes('bg-[#EAF8EE]'));

  // dm-services stays white cards (unchanged)
  const dmSvcHtml = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'global-dm-svc',
      section: {
        layout: 'card_grid',
        variant: 'icon',
        settings: { id: 'dm-services', background: 'white', heading: 'DM Services' },
        items: [
          { title: 'SEO', text: 'Search' },
          { title: 'PPC', text: 'Paid' },
        ],
      },
    }),
  );
  assert.ok(!dmSvcHtml.includes('bg-[#EAF2FF]'));
  assert.ok(!dmSvcHtml.includes('bg-[#EAF8EE]'));
});

test('ProcessSteps global stepper centering: centers 1-3 cards, full-width 4/8 cards, and centers incomplete final rows for 5, 6, and 7 cards across desktop and tablet', () => {
  const renderCount = (count: number) =>
    renderToStaticMarkup(
      React.createElement(ProcessSteps, {
        headingId: `ps-count-${count}`,
        section: {
          layout: 'process_steps',
          variant: 'stepper',
          settings: { id: `test-process-${count}`, background: 'white', heading: `Process ${count}` },
          steps: Array.from({ length: count }, (_, idx) => ({
            title: `Step ${idx + 1}`,
            text: `Description ${idx + 1}`,
          })),
        },
      }),
    );

  // 1 card: centered on desktop (col-start-4) and centered on tablet
  const h1 = renderCount(1);
  assert.ok(h1.includes('lg:grid-cols-8'));
  assert.ok(h1.includes('lg:col-span-2 lg:col-start-4'));
  assert.ok(h1.includes('md:col-span-2 md:mx-auto'));

  // 2 cards: centered on desktop (col-start-3 & col-start-5)
  const h2 = renderCount(2);
  assert.ok(h2.includes('lg:grid-cols-8'));
  assert.ok(h2.includes('lg:col-span-2 lg:col-start-3'));
  assert.ok(h2.includes('lg:col-span-2 lg:col-start-5'));
  assert.ok(!h2.includes('md:col-span-2 md:mx-auto'));

  // 3 cards: centered on desktop (col-start-2, 4, 6) and odd final card centered on tablet
  const h3 = renderCount(3);
  assert.ok(h3.includes('lg:grid-cols-8'));
  assert.ok(h3.includes('lg:col-span-2 lg:col-start-2'));
  assert.ok(h3.includes('lg:col-span-2 lg:col-start-4'));
  assert.ok(h3.includes('lg:col-span-2 lg:col-start-6'));
  assert.ok(h3.includes('md:col-span-2 md:mx-auto'));

  // 4 cards: full 4-col row width
  const h4 = renderCount(4);
  assert.ok(h4.includes('lg:grid-cols-4'));
  assert.ok(!h4.includes('lg:grid-cols-8'));

  // 5 cards: 4 full row + 1 centered final card (col-start-4)
  const h5 = renderCount(5);
  assert.ok(h5.includes('lg:grid-cols-8'));
  assert.ok(h5.includes('lg:col-span-2 lg:col-start-1'));
  assert.ok(h5.includes('lg:col-span-2 lg:col-start-7'));
  assert.ok(h5.includes('lg:col-span-2 lg:col-start-4'));
  assert.ok(h5.includes('md:col-span-2 md:mx-auto'));

  // 6 cards: 4 full row + 2 centered final cards (col-start-3 & col-start-5)
  const h6 = renderCount(6);
  assert.ok(h6.includes('lg:grid-cols-8'));
  assert.ok(h6.includes('lg:col-span-2 lg:col-start-1'));
  assert.ok(h6.includes('lg:col-span-2 lg:col-start-7'));
  assert.ok(h6.includes('lg:col-span-2 lg:col-start-3'));
  assert.ok(h6.includes('lg:col-span-2 lg:col-start-5'));
  assert.ok(!h6.includes('md:col-span-2 md:mx-auto'));

  // 7 cards: 4 full row + 3 centered final cards (col-start-2, 4, 6)
  const h7 = renderCount(7);
  assert.ok(h7.includes('lg:grid-cols-8'));
  assert.ok(h7.includes('lg:col-span-2 lg:col-start-2'));
  assert.ok(h7.includes('lg:col-span-2 lg:col-start-4'));
  assert.ok(h7.includes('lg:col-span-2 lg:col-start-6'));
  assert.ok(h7.includes('md:col-span-2 md:mx-auto'));
});


test('IconGrid dynamic full-width final-card span: 1, 3, 5, 7 cards span full row on lone final card while complete even rows stay evenly distributed and index variant is unchanged', () => {
  const renderTwoCol = (count: number) =>
    renderToStaticMarkup(
      React.createElement(IconGrid, {
        headingId: `ig-2col-${count}`,
        section: {
          layout: 'icon_grid',
          variant: '5-col',
          settings: { id: 'woocommerce-industries', background: 'white', heading: `Industries ${count}` },
          items: Array.from({ length: count }, (_, idx) => ({
            title: `Industry ${idx + 1}`,
            text: `Description ${idx + 1}`,
          })),
        },
      }),
    );

  // Odd counts (1, 3, 5, 7): final card gets md:col-span-2
  for (const count of [1, 3, 5, 7]) {
    const html = renderTwoCol(count);
    assert.equal((html.match(/md:col-span-2/g) || []).length, 1, `expected 1 full-width final card for count=${count}`);
  }

  // Even counts (2, 4, 6): complete rows, no md:col-span-2
  for (const count of [2, 4, 6]) {
    const html = renderTwoCol(count);
    assert.equal((html.match(/md:col-span-2/g) || []).length, 0, `expected 0 full-width cards for even count=${count}`);
  }

  // Default 5-col single card spans full width across all breakpoints
  const singleDefault = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'ig-default-1',
      section: {
        layout: 'icon_grid',
        variant: '5-col',
        settings: { background: 'white', heading: 'Single' },
        items: [{ title: 'Only Item', text: 'Solo' }],
      },
    }),
  );
  assert.ok(singleDefault.includes('sm:col-span-2 md:col-span-3 lg:col-span-5'));

  // variant="index" is unaffected
  const indexSingle = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'ig-index-1',
      section: {
        layout: 'icon_grid',
        variant: 'index',
        settings: { background: 'white', heading: 'Index Solo' },
        items: [{ title: 'Only Row', text: 'Solo' }],
      },
    }),
  );
  assert.ok(!indexSingle.includes('col-span-2'));
  assert.ok(!indexSingle.includes('col-span-5'));
});

test('Website Design hero renders without right-side visual or empty visual column while preserving hero visuals on other service pages', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const wdPayloadRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections.json'),
    'utf8',
  );
  const wdPayload = JSON.parse(wdPayloadRaw) as { acf?: { service_sections_json?: string } };

  for (const raw of [wdImportRaw, wdPayload.acf?.service_sections_json ?? '']) {
    const { sections, issues } = parseServiceSectionsJson(raw);
    assert.deepEqual(issues, []);
    const hero = sections[0];
    assert.equal(hero.layout, 'service_hero');
    if (hero.layout === 'service_hero') {
      assert.equal(hero.visual, undefined);
      const html = renderToStaticMarkup(React.createElement(ServiceHero, { section: hero }));
      assert.ok(html.includes('Website Design Company in Kochi, Kerala'));
      assert.ok(html.includes('Discuss Your Website Project'));
      assert.ok(html.includes('w-full text-left'));
      assert.ok(html.includes('max-w-[1380px]'));
      assert.ok(!html.includes('lg:grid-cols-'));
      assert.ok(!html.includes('xl:grid-cols-'));
      assert.ok(!html.includes('role="img"'));
      assert.ok(!html.includes('<img'));
    }
  }

  // Other service pages with a configured hero visual still render the 2-column split with their visual
  const otherHeroHtml = renderToStaticMarkup(
    React.createElement(ServiceHero, {
      section: {
        layout: 'service_hero',
        variant: 'split-visual',
        settings: { background: 'navy', cta: { label: 'Start Project', href: '/contact-us' } },
        h1: 'Other Service Hero',
        subtitle: 'Service with configured hero visual.',
        breadcrumb: [{ label: 'Home', href: '/' }],
        visual: {
          kind: 'illustration',
          name: 'website-design-hero',
          label: 'Other service hero illustration',
        },
      },
    }),
  );
  assert.ok(otherHeroHtml.includes('xl:grid-cols-[minmax(0,680px)_minmax(0,1fr)]'));
  assert.ok(otherHeroHtml.includes('role="img"'));
  assert.ok(otherHeroHtml.includes('Other service hero illustration'));
});
