import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import {
  extractFeaturedMediaFromRecord,
  fetchWordPressServiceSectionsById,
  resolveFlexibleLayoutForService,
} from '../lib/service-sections/wordpress';
import {
  resolveWebsiteDesignIntroSection,
  WEBSITE_DESIGN_INTRO_FALLBACK_ALT,
  WEBSITE_DESIGN_INTRO_SECTION_ID,
} from '../components/service-sections/ServiceSections';
import { Visual } from '../components/service-sections/parts';
import CardGrid from '../components/service-sections/sections/CardGrid';
import IconGrid from '../components/service-sections/sections/IconGrid';
import IntroSplit from '../components/service-sections/sections/IntroSplit';
import LocationBand from '../components/service-sections/sections/LocationBand';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import ProcessSteps from '../components/service-sections/sections/ProcessSteps';
import ServiceHero from '../components/service-sections/sections/ServiceHero';
import TextBand from '../components/service-sections/sections/TextBand';
import WebDesignSolutionsSlider, {
  getNextSlideIndex,
  getPrevSlideIndex,
  WEB_DESIGN_SLIDER_AUTOPLAY_MS,
} from '../components/service-sections/sections/WebDesignSolutionsSlider';
import ShowcaseCarousel from '../components/service-sections/sections/ShowcaseCarousel';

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
      assert.ok(html.includes('relative grid items-center container-custom'));
      assert.ok(!html.includes('max-w-[1380px]'));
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

test('Website Design Intro dynamically resolves WordPress Featured Image, falls back cleanly when alt or media is missing, and leaves Website Development and other IntroSplit pages unchanged', async () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const wdPayloadRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections.json'),
    'utf8',
  );
  const wdPayload = JSON.parse(wdPayloadRaw) as { acf?: { service_sections_json?: string } };

  // Local Website Design files have no obsolete website-workspace illustration and preserve copy & CTA
  for (const raw of [wdImportRaw, wdPayload.acf?.service_sections_json ?? '']) {
    const { sections, issues } = parseServiceSectionsJson(raw);
    assert.deepEqual(issues, []);
    assert.equal(sections.length, 17);
    assert.equal(sections[0].layout, 'service_hero');
    if (sections[0].layout === 'service_hero') {
      assert.equal(sections[0].visual, undefined);
    }
    const intro = sections[1];
    assert.equal(intro.layout, 'intro_split');
    if (intro.layout === 'intro_split') {
      assert.equal(intro.settings.id, WEBSITE_DESIGN_INTRO_SECTION_ID);
      assert.equal(intro.visual, undefined);
      assert.equal(intro.settings.eyebrow, 'Web Design Strategy');
      assert.equal(intro.settings.heading, 'Website Design Built Around Your Business and Your Customers');
      assert.deepEqual(intro.settings.cta, { label: 'Discuss Your Website Project', href: '/contact-us' });
    }
  }

  // Dynamic Featured Image extraction from WordPress/NestJS record (with empty alt -> approved fallback)
  const wpRecordWithLegacyWorkspace = {
    id: 4737,
    slug: 'website-design',
    featured_media: 5524,
    acf: {
      layout_type: 'flexible',
      service_sections_json: JSON.stringify(
        (JSON.parse(wdImportRaw) as Array<Record<string, unknown>>).map((row, idx) =>
          idx === 1
            ? { ...row, visual: { illustration: 'website-workspace', label: 'Legacy workspace SVG' } }
            : row,
        ),
      ),
    },
    _embedded: {
      'wp:featuredmedia': [
        {
          id: 5524,
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/website-design.webp',
          alt_text: '',
          media_details: { width: 1122, height: 1402 },
        },
      ],
    },
  };

  const extracted = extractFeaturedMediaFromRecord(wpRecordWithLegacyWorkspace);
  assert.deepEqual(extracted, {
    id: 5524,
    url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/website-design.webp',
    alt: '',
    width: 1122,
    height: 1402,
  });

  const flexible = resolveFlexibleLayoutForService(wpRecordWithLegacyWorkspace);
  assert.equal(flexible.useFlexible, true);
  assert.deepEqual(flexible.featuredMedia, extracted);

  // fetchWordPressServiceSectionsById with includeFeaturedMedia: true requests _embed and extracts featuredMedia
  let requestedUrl = '';
  const fetched = await fetchWordPressServiceSectionsById(4737, {
    baseUrl: 'https://cms.grehasoft.com',
    includeFeaturedMedia: true,
    fetchImpl: (async (input: string | URL | Request) => {
      requestedUrl = String(input);
      return new Response(JSON.stringify(wpRecordWithLegacyWorkspace), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch,
  });
  assert.ok(requestedUrl.includes('_embed=wp:featuredmedia'));
  assert.deepEqual(fetched.featuredMedia, extracted);

  // Helper to collect React elements of a given component type from a rendered element tree
  const findElementsByType = (
    node: React.ReactNode,
    targetType: unknown,
    acc: React.ReactElement<Record<string, unknown>>[] = [],
  ): React.ReactElement<Record<string, unknown>>[] => {
    if (!node || typeof node !== 'object') return acc;
    if (Array.isArray(node)) {
      node.forEach((child) => findElementsByType(child, targetType, acc));
      return acc;
    }
    const el = node as React.ReactElement<Record<string, unknown>>;
    if (el.type === targetType) acc.push(el);
    if (el.props?.children) findElementsByType(el.props.children as React.ReactNode, targetType, acc);
    return acc;
  };

  // Even when live WordPress JSON still has website-workspace, exact-ID resolver replaces it with Featured Image
  const wdIntro = flexible.sections[1];
  assert.equal(wdIntro.layout, 'intro_split');
  if (wdIntro.layout === 'intro_split') {
    const resolvedWithFallbackAlt = resolveWebsiteDesignIntroSection(wdIntro, flexible.featuredMedia);
    assert.deepEqual(resolvedWithFallbackAlt.visual, {
      kind: 'image',
      url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/website-design.webp',
      alt: WEBSITE_DESIGN_INTRO_FALLBACK_ALT,
      width: 1122,
      height: 1402,
    });
    const renderedTreeWithFeatured = IntroSplit({
      section: resolvedWithFallbackAlt,
      headingId: 'website-design-strategy-heading',
    });
    const visualsWithFeatured = findElementsByType(renderedTreeWithFeatured, Visual);
    assert.equal(visualsWithFeatured.length, 1);
    assert.deepEqual(visualsWithFeatured[0].props.visual, {
      kind: 'image',
      url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/website-design.webp',
      alt: WEBSITE_DESIGN_INTRO_FALLBACK_ALT,
      width: 1122,
      height: 1402,
    });

    // Non-empty WordPress alt text is preserved verbatim
    const resolvedWithCustomAlt = resolveWebsiteDesignIntroSection(wdIntro, {
      id: 5524,
      url: 'https://cms.grehasoft.com/wp-content/uploads/2026/05/website-design.webp',
      alt: 'Custom WordPress Featured Alt',
      width: 1122,
      height: 1402,
    });
    assert.equal(resolvedWithCustomAlt.visual?.kind, 'image');
    if (resolvedWithCustomAlt.visual?.kind === 'image') {
      assert.equal(resolvedWithCustomAlt.visual.alt, 'Custom WordPress Featured Alt');
    }

    // Missing featured media suppresses website-workspace instead of restoring it
    const resolvedNoMedia = resolveWebsiteDesignIntroSection(wdIntro, undefined);
    assert.equal(resolvedNoMedia.visual, undefined);
    const renderedTreeNoMedia = IntroSplit({
      section: resolvedNoMedia,
      headingId: 'website-design-strategy-heading',
    });
    assert.equal(findElementsByType(renderedTreeNoMedia, Visual).length, 0);
  }

  // Website Development still renders its configured website-workspace illustration untouched
  const wdevRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-development-service-sections-import.json'),
    'utf8',
  );
  const wdevIntro = parseServiceSectionsJson(wdevRaw).sections[1];
  assert.equal(wdevIntro.layout, 'intro_split');
  if (wdevIntro.layout === 'intro_split') {
    const resolvedWdev = resolveWebsiteDesignIntroSection(wdevIntro, extracted);
    assert.deepEqual(resolvedWdev, wdevIntro);
    assert.equal(resolvedWdev.visual?.kind, 'illustration');
    const wdevTree = IntroSplit({ section: resolvedWdev, headingId: 'wdev-intro-heading' });
    const wdevVisuals = findElementsByType(wdevTree, Visual);
    assert.equal(wdevVisuals.length, 1);
    assert.equal(
      (wdevVisuals[0].props.visual as { kind?: string; name?: string })?.name,
      'website-workspace',
    );
  }

  // Other IntroSplit pages with configured images retain their existing visual behavior
  const twitterRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/twitter-sections-import.json'),
    'utf8',
  );
  const twitterIntro = parseServiceSectionsJson(twitterRaw).sections[1];
  assert.equal(twitterIntro.layout, 'intro_split');
  if (twitterIntro.layout === 'intro_split') {
    const resolvedTwitter = resolveWebsiteDesignIntroSection(twitterIntro, extracted);
    assert.deepEqual(resolvedTwitter, twitterIntro);
    assert.equal(resolvedTwitter.visual?.kind, 'image');
    if (resolvedTwitter.visual?.kind === 'image') {
      assert.ok(resolvedTwitter.visual.url.includes('twitter-marketing.webp'));
    }
  }
});

test('Web Design Solutions (custom-website-design) uses centered single-column header, removes right illustration and card thumbnails, adds accessible looping slider, and leaves other showcase sections unchanged', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const solutions = sections[2];
  assert.equal(solutions.layout, 'card_grid');
  if (solutions.layout === 'card_grid') {
    assert.equal(solutions.settings.id, 'custom-website-design');
    assert.equal(solutions.variant, 'showcase');

    // Verify CardGrid React tree: centered eyebrow/heading, no Visual illustration, uses WebDesignSolutionsSlider
    const cardGridTree = CardGrid({ section: solutions, headingId: 'custom-website-design-heading' });
    const collectAll = (
      node: React.ReactNode,
      match: (el: React.ReactElement<Record<string, unknown>>) => boolean,
      acc: React.ReactElement<Record<string, unknown>>[] = [],
    ): React.ReactElement<Record<string, unknown>>[] => {
      if (!node || typeof node !== 'object') return acc;
      if (Array.isArray(node)) {
        node.forEach((child) => collectAll(child, match, acc));
        return acc;
      }
      const el = node as React.ReactElement<Record<string, unknown>>;
      if (match(el)) acc.push(el);
      if (el.props?.children) collectAll(el.props.children as React.ReactNode, match, acc);
      return acc;
    };

    assert.equal(collectAll(cardGridTree, (el) => el.type === Visual).length, 0);
    assert.equal(collectAll(cardGridTree, (el) => el.type === ShowcaseCarousel).length, 0);
    assert.equal(collectAll(cardGridTree, (el) => el.type === WebDesignSolutionsSlider).length, 1);

    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        section: { ...solutions, settings: { ...solutions.settings, eyebrow: undefined } },
        headingId: 'custom-website-design-heading',
      }),
    );

    // Centered single-column header: single-line desktop heading, full-width ~3-line paragraph, no right illustration
    assert.ok(html.includes('Custom Website Design for Different Business Goals'));
    assert.ok(html.includes('w-full text-center'));
    assert.ok(html.includes('lg:whitespace-nowrap'));
    assert.ok(html.includes('max-w-[1120px]'));
    assert.ok(!html.includes('lg:grid-cols-2'));
    assert.ok(!html.includes('Illustration of a business website shown on a laptop'));

    // Slider cards use ~95% Dark Navy (#05044a) with subtle ~5% Green (#1ab728) bottom-right radial accent and white contrast text
    assert.ok(html.includes('background-color:#05044a'));
    assert.ok(html.includes('radial-gradient(ellipse 42% 38% at 100% 100%, rgba(26, 183, 40, 0.72) 0%, rgba(26, 183, 40, 0.24) 45%, transparent 100%)'));
    assert.ok(!html.includes('#0753f6'));
    assert.ok(html.includes('text-white/90'));
    assert.ok(!html.includes('sc-marquee'));
    assert.ok(!html.includes('viewBox="0 0 130 94"'));
    assert.ok(html.includes('aria-label="Previous service"'));
    assert.ok(html.includes('aria-label="Next service"'));
    assert.ok(html.includes('transition-transform duration-500 ease-out'));
    for (const item of solutions.items) {
      assert.ok(html.includes(item.title), `missing card title: ${item.title}`);
      assert.ok(html.includes(item.text), `missing card description for: ${item.title}`);
    }
  }

  // Seamless looping math & autoplay interval
  assert.equal(WEB_DESIGN_SLIDER_AUTOPLAY_MS, 4500);
  assert.equal(getNextSlideIndex(4, 5), 0);
  assert.equal(getNextSlideIndex(0, 5), 1);
  assert.equal(getPrevSlideIndex(0, 5), 4);
  assert.equal(getPrevSlideIndex(2, 5), 1);

  // Other service pages using CardGrid variant="showcase" remain unchanged (still use ShowcaseCarousel)
  const otherShowcaseHtml = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'other-showcase-heading',
      section: {
        layout: 'card_grid',
        variant: 'showcase',
        settings: {
          id: 'other-service-showcase',
          heading: 'Other Showcase Section',
          background: 'tint',
          intro: 'Other service showcase intro.',
        },
        items: [
          { icon: 'Globe', title: 'Item One', text: 'First item' },
          { icon: 'Layers', title: 'Item Two', text: 'Second item' },
        ],
      },
    }),
  );
  assert.ok(otherShowcaseHtml.includes('sc-marquee'));
  assert.ok(!otherShowcaseHtml.includes('aria-label="Previous service"'));
});

test('Website Design and Web Development Working Together (website-design-and-development) renders single-line desktop heading above top-aligned two-column content while leaving other TextBand sections unchanged', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const ddSection = sections.find(
    (s) => s.layout === 'text_band' && s.settings.id === 'website-design-and-development',
  );
  assert.ok(ddSection && ddSection.layout === 'text_band');
  if (ddSection && ddSection.layout === 'text_band') {
    const html = renderToStaticMarkup(
      React.createElement(TextBand, {
        section: { ...ddSection, settings: { ...ddSection.settings, eyebrow: undefined } },
        headingId: 'website-design-and-development-heading',
      }),
    );

    // Full-width left-aligned header preserving original H2 font sizes & balanced natural wrapping (no forced nowrap/shrinking)
    assert.ok(html.includes('<header class="w-full text-left">'));
    assert.ok(html.includes('Website Design and Web Development Working Together'));
    assert.ok(html.includes('text-[1.875rem] sm:text-[2.125rem] md:text-[2rem] lg:text-[2.375rem] xl:text-[2.5rem]'));
    assert.ok(html.includes('w-full max-w-none text-left'));
    assert.ok(!html.includes('lg:whitespace-nowrap'));

    // Balanced 2-column content row below header with text + CTA left, compact illustration + raised timeline right
    assert.ok(html.includes('mt-5 grid grid-cols-1 items-center gap-8 md:mt-6 md:grid-cols-12'));
    assert.ok(html.includes('max-w-[300px] select-none'));
    assert.ok(html.includes('lg:max-w-[400px]'));
    assert.ok(html.includes('mt-2 grid grid-cols-2 gap-x-4 gap-y-4 sm:mt-3 sm:grid-cols-4'));
    assert.ok(html.includes('Website design and web development address different parts of the same digital project.'));
    assert.ok(html.includes('Grehasoft can align design requirements with development requirements'));
    assert.ok(html.includes('Explore Web Development'));
    assert.ok(html.includes('Design to deployment workflow'));
    assert.ok(html.includes('dd-sync-bg'));
  }

  // Other TextBand split sections with visual remain untouched
  const otherTextBandHtml = renderToStaticMarkup(
    React.createElement(TextBand, {
      headingId: 'other-text-band-heading',
      section: {
        layout: 'text_band',
        variant: 'split',
        settings: {
          id: 'other-service-text-band',
          heading: 'Other Service Band',
          background: 'navy',
        },
        body: { kind: 'paragraphs', paragraphs: ['First paragraph.', 'Second paragraph.'] },
        visual: { kind: 'illustration', name: 'design-development', label: 'Other visual' },
      },
    }),
  );
  assert.ok(otherTextBandHtml.includes('grid grid-cols-1 items-center gap-10 md:grid-cols-12'));
  assert.ok(!otherTextBandHtml.includes('lg:whitespace-nowrap'));
});

test('Website Redesign Services in Kochi (website-redesign) combines both intro paragraphs into one full-width paragraph under the full-width original-size H2 while keeping cards and other compare sections unchanged', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const redesignSection = sections.find(
    (s) => s.layout === 'media_features' && s.settings.id === 'website-redesign',
  );
  assert.ok(redesignSection && redesignSection.layout === 'media_features');
  if (redesignSection && redesignSection.layout === 'media_features') {
    const html = renderToStaticMarkup(
      React.createElement(MediaFeatures, {
        section: { ...redesignSection, settings: { ...redesignSection.settings, eyebrow: undefined } },
        headingId: 'website-redesign-heading',
      }),
    );

    // Full-width single-column header preserving original H2 scale and removing 3-col dividers
    assert.ok(html.includes('<header class="w-full text-left">'));
    assert.ok(html.includes('Website Redesign Services in Kochi'));
    assert.ok(html.includes('text-[1.85rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2rem] xl:text-[2.25rem]'));
    assert.ok(!html.includes('lg:grid-cols-3'));
    assert.ok(!html.includes('lg:border-l lg:border-[#1AB728]/35'));

    // Both original paragraphs combined verbatim into one continuous paragraph
    const expectedCombined =
      "An existing website may no longer reflect a company&#x27;s brand, services, audience or business objectives. It may also have outdated layouts, poor mobile usability, complicated navigation or a content structure that no longer fits the business. Grehasoft provides website redesign services for businesses looking to modernise their websites while improving usability, responsiveness, visual consistency and content organisation.";
    assert.ok(html.includes(expectedCombined));

    // All 5 service cards below remain intact
    for (const item of redesignSection.items) {
      assert.ok(html.includes(item.title), `missing card: ${item.title}`);
    }
  }

  // Other compare MediaFeatures sections keep their 3-column header unchanged
  const otherCompareHtml = renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      headingId: 'other-compare-heading',
      section: {
        layout: 'media_features',
        variant: 'compare',
        settings: { id: 'other-compare-section', heading: 'Other Compare Heading', background: 'white' },
        body: { kind: 'paragraphs', paragraphs: ['First column text.', 'Second column text.'] },
        items: [{ icon: 'Globe', title: 'Feature One', text: 'Description one.' }],
      },
    }),
  );
  assert.ok(otherCompareHtml.includes('lg:grid-cols-3'));
  assert.ok(otherCompareHtml.includes('lg:border-l lg:border-[#1AB728]/35'));
});

test('Industry-Focused Design (industry-website-design) places full-width original-size H2 and intro paragraph above the preserved 2-column hairline industry list while leaving other index IconGrids unchanged', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const industrySection = sections.find(
    (s) => s.layout === 'icon_grid' && s.settings.id === 'industry-website-design',
  );
  assert.ok(industrySection && industrySection.layout === 'icon_grid');
  if (industrySection && industrySection.layout === 'icon_grid') {
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        section: { ...industrySection, settings: { ...industrySection.settings, eyebrow: undefined } },
        headingId: 'industry-website-design-heading',
      }),
    );

    // Full-width top header with original H2 scale and full-width intro paragraph, no narrow lg:col-span-4 split
    assert.ok(html.includes('<header class="mb-8 w-full max-w-none text-left">'));
    assert.ok(html.includes('Website Design for Different Business Needs'));
    assert.ok(html.includes('text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance w-full max-w-none'));
    assert.ok(html.includes('Different industries have different audiences, information priorities and customer journeys.'));
    assert.ok(!html.includes('lg:col-span-4'));
    assert.ok(!html.includes('lg:col-span-8'));

    // Compact white cards in a 2-column grid with no horizontal dividers, Grehasoft green headings (#1AB728), subtle hover lift, and all 10 industry items
    assert.ok(html.includes('grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5'));
    assert.ok(html.includes('rounded-[18px] border border-dark/[0.08] bg-white p-5'));
    assert.ok(html.includes('hover:-translate-y-0.5'));
    assert.ok(html.includes('text-base font-bold leading-snug text-[#1AB728]'));
    assert.ok(!html.includes('border-t border-[#05044A]'));
    assert.ok(!html.includes('border-b border-[#05044A]'));
    assert.ok(!html.includes('bg-[#EAF2FF]'));
    for (const item of industrySection.items) {
      assert.ok(html.includes(item.title), `missing industry item: ${item.title}`);
    }
  }

  // Other IconGrid variant="index" sections keep their sticky left column unchanged
  const otherIndexHtml = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'other-index-heading',
      section: {
        layout: 'icon_grid',
        variant: 'index',
        settings: { id: 'other-index-section', heading: 'Other Index', background: 'tint', intro: 'Other intro.' },
        items: [{ icon: 'Globe', title: 'Other Industry', text: 'Description.' }],
      },
    }),
  );
  assert.ok(otherIndexHtml.includes('lg:col-span-4'));
  assert.ok(otherIndexHtml.includes('lg:col-span-8'));
});

test('Why Businesses Work With Grehasoft for Website Design (why-grehasoft-website-design) places left-aligned original-size H2 above full-width intro paragraph and preserves all 5 dark feature cards', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const whySection = sections.find(
    (s) => s.layout === 'card_grid' && s.settings.id === 'why-grehasoft-website-design',
  );
  assert.ok(whySection && whySection.layout === 'card_grid');
  if (whySection && whySection.layout === 'card_grid') {
    const html = renderToStaticMarkup(
      React.createElement(CardGrid, {
        section: { ...whySection, settings: { ...whySection.settings, eyebrow: undefined } },
        headingId: 'why-grehasoft-website-design-heading',
      }),
    );

    // Full-width left-aligned header with original H2 scale, full-width paragraph, and no 2-col divider
    assert.ok(html.includes('<header class="w-full max-w-none text-left">'));
    assert.ok(html.includes('Why Businesses Work With Grehasoft for Website Design'));
    assert.ok(html.includes('text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem] xl:text-[2.5rem]'));
    assert.ok(html.includes('mt-5 w-full max-w-none text-[15px] leading-[1.7] text-white/80 md:text-base'));
    assert.ok(!html.includes('lg:border-l lg:border-white/15'));

    // Preserved 5 dark glassmorphism feature cards (non-compact original styling)
    assert.ok(html.includes('mt-10 md:mt-12'));
    for (const item of whySection.items) {
      assert.ok(html.includes(item.title), `missing card title: ${item.title}`);
    }
    assert.deepEqual(
      whySection.items.map((item) => item.icon),
      ['Briefcase', 'Wrench', 'SearchCheck', 'MonitorSmartphone', 'Network'],
    );
    assert.ok(html.includes('lucide-network'));
    assert.ok(!html.includes('lucide-sparkles'));
  }

  // Other non-compact dark CardGrid sections keep their 2-col header + vertical divider unchanged
  const otherDarkHtml = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'other-dark-heading',
      section: {
        layout: 'card_grid',
        variant: 'dark',
        settings: { id: 'other-dark-section', heading: 'Other Dark Section', background: 'navy', intro: 'Other intro.' },
        items: [{ icon: 'Globe', title: 'Card One', text: 'Description.' }],
      },
    }),
  );
  assert.ok(otherDarkHtml.includes('lg:border-l lg:border-white/15'));
});

test('LocationBand (website-design-kochi-kerala) places full-width original-size H2 above vertically aligned paragraphs and proportionally smaller Kerala map while leaving other LocationBands unchanged', () => {
  const wdImportRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-design-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdImportRaw);
  const locSection = sections.find(
    (s) => s.layout === 'location_band' && s.settings.id === 'website-design-kochi-kerala',
  );
  assert.ok(locSection && locSection.layout === 'location_band');
  if (locSection && locSection.layout === 'location_band') {
    const html = renderToStaticMarkup(
      React.createElement(LocationBand, {
        section: { ...locSection, settings: { ...locSection.settings, eyebrow: undefined } },
        headingId: 'website-design-kochi-kerala-heading',
      }),
    );

    // Full-width top header with original H2 scale above 2-col stretch row and non-breaking final two words ("Across Kerala")
    assert.ok(html.includes('<header class="w-full max-w-none text-left">'));
    assert.ok(html.includes('Website Design Company in Kochi Serving Businesses Across\u00A0Kerala'));
    assert.ok(html.includes('text-[1.8rem] sm:text-[2.125rem] md:text-[2.25rem] lg:text-[2.375rem]'));
    assert.ok(html.includes('mt-6 grid grid-cols-1 gap-8 lg:mt-7 lg:grid-cols-12 lg:items-stretch'));
    // Proportionally smaller Kerala map aligned with paragraphs + preserved address
    assert.ok(html.includes('max-w-[320px] sm:max-w-[360px] lg:max-w-[350px]'));
    assert.ok(html.includes('Infopark Phase 1, Kakkanad, Kochi, Kerala'));
    assert.ok(html.includes('Based in Kochi, Kerala, Grehasoft provides website design services'));
  }

  // Other LocationBand sections keep their original 2-column layout and map size unchanged
  const otherLocHtml = renderToStaticMarkup(
    React.createElement(LocationBand, {
      headingId: 'other-location-heading',
      section: {
        layout: 'location_band',
        settings: { id: 'other-service-location', heading: 'Other Location Band', background: 'tint' },
        body: { kind: 'paragraphs', paragraphs: ['Location description.'] },
        address: 'Infopark Phase 1, Kakkanad, Kochi',
        areas: ['Kochi', 'Kerala'],
      },
    }),
  );
  assert.ok(otherLocHtml.includes('max-w-[440px] lg:max-w-[520px]'));
  assert.ok(!otherLocHtml.includes('<header class="w-full max-w-none text-left">'));
});

test('Industry Experience (website-development-industries) renders full-width header and intro above 3-col white card grid with #1AB728 headings and no divider lines, leaving other index IconGrids unchanged', () => {
  const wdRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/content/website-development-service-sections-import.json'),
    'utf8',
  );
  const { sections } = parseServiceSectionsJson(wdRaw);
  const indSection = sections.find(
    (s) => s.layout === 'icon_grid' && s.settings.id === 'website-development-industries',
  );
  assert.ok(indSection && indSection.layout === 'icon_grid');
  if (indSection && indSection.layout === 'icon_grid') {
    const html = renderToStaticMarkup(
      React.createElement(IconGrid, {
        section: { ...indSection, settings: { ...indSection.settings, eyebrow: undefined } },
        headingId: 'website-development-industries-heading',
      }),
    );

    // Full-width left-aligned header & intro paragraph
    assert.ok(html.includes('<header class="mb-8 w-full max-w-none text-left">'));
    assert.ok(html.includes('Website Development for Different Industries'));
    assert.ok(html.includes('Website architecture should reflect how customers search, evaluate information and interact with each type of business.'));
    // Responsive 3-col desktop, 2-col tablet, 1-col mobile white card grid without divider lines
    assert.ok(html.includes('grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6'));
    assert.ok(html.includes('flex h-full flex-col rounded-[18px] border border-dark/10 bg-white p-6'));
    assert.ok(!html.includes('border-t sm:grid-cols-2'));
    assert.ok(!html.includes('lg:col-span-4'));
    // Green card headings (#1AB728) and preserved industry copy
    assert.ok(html.includes('text-base font-bold leading-snug text-[#1AB728]'));
    assert.ok(html.includes('IT &amp; Software Companies'));
    assert.ok(html.includes('Healthcare Organizations'));
    assert.ok(html.includes('Educational Institutions'));
    assert.ok(html.includes('Ecommerce Businesses'));
    assert.ok(html.includes('Financial Services'));
    assert.ok(html.includes('Real Estate Companies'));
  }

  // Other index IconGrid sections keep the original 2-column sticky divider layout
  const otherHtml = renderToStaticMarkup(
    React.createElement(IconGrid, {
      headingId: 'other-index-heading',
      section: {
        layout: 'icon_grid',
        variant: 'index',
        settings: { id: 'other-industries', heading: 'Other Industries', background: 'white' },
        items: [{ title: 'Item One', text: 'Description one.' }],
      },
    }),
  );
  assert.ok(otherHtml.includes('lg:col-span-4 lg:sticky'));
  assert.ok(otherHtml.includes('border-t sm:grid-cols-2'));
  assert.ok(!otherHtml.includes('lg:grid-cols-3'));
});

test('Global heading balance and decorative green underline removal across service sections and globals.css', () => {
  const globalsCss = fs.readFileSync(path.join(process.cwd(), 'styles/globals.css'), 'utf8');
  assert.match(globalsCss, /h1,\s*h2\s*\{[^}]*text-wrap:\s*balance;/);

  const heroHtml = renderToStaticMarkup(
    React.createElement(ServiceHero, {
      section: {
        layout: 'service_hero',
        variant: 'split-visual',
        h1: 'Shopify Development Company in Kochi for Custom Online Stores',
        subtitle: 'Custom Shopify stores built for speed and conversion.',
        breadcrumb: [
          { label: 'Home', href: '/' },
          { label: 'Shopify Development', href: '/shopify-development' },
        ],
        settings: { id: 'shopify-hero', background: 'navy' },
      },
    }),
  );
  assert.ok(heroHtml.includes('text-balance w-full max-w-none'));
  assert.ok(!heroHtml.includes('lg:text-wrap'));
  assert.ok(!heroHtml.includes('xl:text-wrap'));

  const introHtml = renderToStaticMarkup(
    React.createElement(IntroSplit, {
      headingId: 'global-intro-heading',
      section: {
        layout: 'intro_split',
        variant: 'visual-right',
        body: { kind: 'paragraphs', paragraphs: ['Paragraph one.'] },
        settings: { id: 'global-intro', eyebrow: 'INTRO', heading: 'Balanced Section Heading Example', background: 'white' },
      },
    }),
  );
  assert.ok(introHtml.includes('text-balance'));
  assert.ok(!introHtml.includes('[text-wrap:wrap]'));
  assert.ok(!introHtml.includes('h-[3px] w-12 rounded-full bg-[#1AB728]'));

  const processHtml = renderToStaticMarkup(
    React.createElement(ProcessSteps, {
      headingId: 'global-process-heading',
      section: {
        layout: 'process_steps',
        variant: 'stepper',
        settings: { id: 'global-process', eyebrow: 'PROCESS', heading: 'Our Structured Process', background: 'white' },
        steps: [{ title: 'Discover', text: 'Audit requirements.' }],
      },
    }),
  );
  assert.ok(!processHtml.includes('h-[3px] w-12 rounded-full bg-[#16C64F]'));

  const cardDarkHtml = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'global-dark-cards-heading',
      section: {
        layout: 'card_grid',
        variant: 'dark',
        settings: { id: 'global-dark-cards', eyebrow: 'BENEFITS', heading: 'Why Choose Grehasoft', background: 'navy' },
        items: [{ title: 'Fast Delivery', text: 'Reliable timelines.' }],
      },
    }),
  );
  assert.ok(!cardDarkHtml.includes('Q 45 1 108 6'));

  const compareHtml = renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      headingId: 'global-compare-heading',
      section: {
        layout: 'media_features',
        variant: 'compare',
        body: { kind: 'paragraphs', paragraphs: ['First paragraph.', 'Second paragraph.'] },
        settings: { id: 'global-compare', eyebrow: 'COMPARE', heading: 'Upgrade Your Website', background: 'white' },
        items: [{ title: 'Modern UI', text: 'Clean design.' }],
      },
    }),
  );
  assert.ok(!compareHtml.includes('Q 58 1 128 5'));

  const locationHtml = renderToStaticMarkup(
    React.createElement(LocationBand, {
      headingId: 'global-location-heading',
      section: {
        layout: 'location_band',
        body: { kind: 'paragraphs', paragraphs: ['Serving businesses across Kerala.'] },
        areas: ['Kochi', 'Ernakulam'],
        settings: { id: 'global-location', eyebrow: 'LOCATION', heading: 'Serving Kochi and Kerala', background: 'white' },
      },
    }),
  );
  assert.ok(!locationHtml.includes('h-[3px] w-14 rounded-full bg-[#1AB728]'));
});
