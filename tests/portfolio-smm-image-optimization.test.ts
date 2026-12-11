// Run: npx tsx --test tests/portfolio-smm-image-optimization.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire, registerHooks } from 'node:module';
import React from 'react';
import CardGrid from '../components/service-sections/sections/CardGrid';
import { trimPortfolioDetail, trimPortfolioProjects, trimPortfolioRelated } from '../lib/wp-props';
import type { CardGridSection } from '../lib/service-sections/types';
import { makeNextImageRenderable } from './support/next-image';

makeNextImageRenderable();

// Outside a Next build next/image does not see next.config.js's remotePatterns; it skips that host check under 'test'.
(process.env as Record<string, string | undefined>).NODE_ENV = 'test';

const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

// CaseStudyDetail imports a CSS module, which Node cannot load: stub *.module.css as a class-name proxy for this file.
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.module.css')) {
      return { format: 'module', source: 'export default new Proxy({}, { get: (_, key) => String(key) });', shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { default: CaseStudyDetail } = await import('../components/portfolio/CaseStudyDetail');

const UPLOADS = 'https://cms.grehasoft.com/wp-content/uploads/2026/05';
const PNG = `${UPLOADS}/ChatGPT-Image-May-28-2026-12_26_47-PM.png`;
const PNG_LARGE = `${UPLOADS}/ChatGPT-Image-May-28-2026-12_26_47-PM-1024x683.png`;

const wpProject = (id: number, slug: string, media?: Record<string, unknown>) => ({
  id,
  slug,
  title: { rendered: `Project ${id}` },
  acf: { main_title: 'Main', short_desc: '<p>Summary</p>' },
  _embedded: media ? { 'wp:featuredmedia': [media] } : {},
});
const pngMedia = {
  source_url: PNG,
  media_details: {
    width: 1536,
    height: 1024,
    filesize: 1835345,
    sizes: {
      large: { source_url: PNG_LARGE, width: 1024, height: 683 },
      medium: { source_url: `${UPLOADS}/x-300x200.png`, width: 300, height: 200 },
    },
  },
};

// next/image's src for a remote URL at a given width (quality 75), HTML-escaped as in the rendered markup.
const optimised = (url: string, w: number) => `/_next/image?url=${encodeURIComponent(url)}&amp;w=${w}&amp;q=75`;
const imgTags = (html: string) => html.match(/<img\b[^>]*>/g) ?? [];

test('portfolio trimmers keep the featured image dimensions and the "large" size the detail page needs', () => {
  const detail = trimPortfolioDetail(wpProject(1, 'a', pngMedia));
  assert.deepEqual(detail._embedded['wp:featuredmedia'], [
    { source_url: PNG, media_details: { width: 1536, height: 1024 } },
  ]);

  const [related] = trimPortfolioRelated([wpProject(2, 'b', pngMedia)]);
  assert.deepEqual(related._embedded['wp:featuredmedia'], [
    {
      source_url: PNG,
      media_details: { width: 1536, height: 1024, sizes: { large: { source_url: PNG_LARGE, width: 1024, height: 683 } } },
    },
  ]);

  // Missing or invalid dimensions are dropped rather than passed on.
  const [noDims] = trimPortfolioRelated([wpProject(3, 'c', { source_url: 'x.jpg', media_details: { width: 0, height: 'n/a' } })]);
  assert.deepEqual(noDims._embedded['wp:featuredmedia'], [{ source_url: 'x.jpg' }]);

  // The portfolio grid's card data is unchanged: "large" URL only, no dimensions.
  const [card] = trimPortfolioProjects([wpProject(4, 'd', pngMedia)]);
  assert.deepEqual(card._embedded['wp:featuredmedia'], [
    { source_url: PNG, media_details: { sizes: { large: { source_url: PNG_LARGE } } } },
  ]);
});

test('portfolio detail serves the hero and related-work images through next/image, resized and lazy-loaded', () => {
  const data = trimPortfolioDetail(wpProject(1, 'current', pngMedia));
  const related = trimPortfolioRelated([
    wpProject(1, 'current', pngMedia),
    wpProject(2, 'second', pngMedia),
    wpProject(3, 'third', { source_url: `${UPLOADS}/no-sizes.webp`, media_details: { width: 1536, height: 1024 } }),
  ]);
  const html = renderToStaticMarkup(React.createElement(CaseStudyDetail, { data, related }));
  const imgs = imgTags(html).filter((tag) => tag.includes('/_next/image'));

  // Hero: original upload with its real dimensions, resized for a ~790px column.
  const hero = imgs.find((tag) => tag.includes('alt="Project 1"'));
  assert.ok(hero, 'hero image is rendered by next/image');
  assert.match(hero, /width="1536"/);
  assert.match(hero, /height="1024"/);
  assert.match(hero, /sizes="\(max-width: 767px\) 100vw, 790px"/);
  assert.match(hero, /loading="lazy"/);
  assert.ok(hero.includes(optimised(PNG, 828)), 'srcset offers an 828px WebP/AVIF rendition');
  assert.match(hero, /class="h-auto w-full"/);

  // Related cards: the current project is skipped; cards use the "large" size when WordPress has one.
  const second = imgs.find((tag) => tag.includes('alt="Project 2"'));
  assert.ok(second, 'related card image is rendered by next/image');
  assert.ok(second.includes(encodeURIComponent(PNG_LARGE)), 'card uses the large size');
  assert.ok(!second.includes(`url=${encodeURIComponent(PNG)}&`), 'card does not request the full-size original');
  assert.match(second, /width="1024"/);
  assert.match(second, /height="683"/);
  assert.match(second, /sizes="\(max-width: 767px\) 100vw, 600px"/);
  assert.match(second, /loading="lazy"/);
  assert.match(second, /class="rounded-box-lg mb-4 h-auto w-full"/);

  const third = imgs.find((tag) => tag.includes('alt="Project 3"'));
  assert.ok(third && third.includes(encodeURIComponent(`${UPLOADS}/no-sizes.webp`)), 'falls back to the original without a large size');
  assert.match(third, /width="1536"/);

  // No plain <img> points at a WordPress upload any more.
  assert.ok(!imgTags(html).some((tag) => tag.includes(`src="${UPLOADS}`)));
});

test('portfolio detail without a featured image uses the local fallback image with its real dimensions', () => {
  const html = renderToStaticMarkup(
    React.createElement(CaseStudyDetail, { data: trimPortfolioDetail(wpProject(1, 'current')), related: [] }),
  );
  const hero = imgTags(html).find((tag) => tag.includes('alt="Project 1"'));
  assert.ok(hero && hero.includes('/_next/image?url=%2Fimages%2Ffallback.jpg'));
  assert.match(hero, /width="1254"/);
  assert.match(hero, /height="1254"/);
});

test('SMM case-study logos fill a positioned 200/220px box with next/image, contained and lazy-loaded', () => {
  const logos = [
    { url: `${UPLOADS}/ksfe.png`, alt: 'KSFE social media campaign' },
    { url: `${UPLOADS}/global-bussiness-1.png`, alt: 'Global Business social media campaign' },
  ];
  const section = {
    layout: 'card_grid',
    settings: { id: 'smm-case-studies', background: 'white', heading: 'Case studies' },
    items: logos.map((image, i) => ({ title: `Case ${i}`, body: 'Body', image })),
  } as unknown as CardGridSection;
  const html = renderToStaticMarkup(React.createElement(CardGrid, { section, headingId: 'smm-cs-h' }));

  const boxes = html.match(/<span class="relative block h-full w-full max-w-\[200px\] sm:max-w-\[220px\]"><img\b[^>]*><\/span>/g) ?? [];
  assert.equal(boxes.length, 2, 'each logo sits in its own positioned max-width box');
  for (const [i, box] of boxes.entries()) {
    assert.match(box, /data-nimg="fill"/);
    assert.match(box, /sizes="\(max-width: 767px\) 96px, 132px"/);
    assert.match(box, /loading="lazy"/);
    assert.match(box, /class="object-contain transition-transform duration-300 group-hover:scale-\[1\.03\]/);
    assert.match(box, /position:absolute;height:100%;width:100%/);
    assert.ok(box.includes(`alt="${logos[i].alt}"`));
    assert.ok(box.includes(optimised(logos[i].url, 256)), 'srcset offers a 256px rendition');
  }
  // The logo container itself keeps its height, padding and centring.
  assert.equal(
    (html.match(/class="flex h-28 w-full items-center justify-center border-b border-dark\/\[0\.06\] bg-white px-6 py-4 sm:h-32 md:h-36"/g) ?? []).length,
    2,
  );
  assert.ok(!imgTags(html).some((tag) => tag.includes(`src="${UPLOADS}`)), 'no full-size original is requested');
});
