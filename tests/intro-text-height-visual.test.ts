// Frontend Development, Server & Cloud Solutions and Workflow Automation intro visuals sized to the copy column.
// Run: npx tsx --test tests/intro-text-height-visual.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { MediaFeaturesSection } from '../lib/service-sections/types';

const load = (page: string, id: string) => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), `wordpress/content/${page}${['shopify-development', 'landing-page-design', 'website-redesign-services', 'linkedin', 'pinterest'].includes(page) ? '-sections-import.json' : '-service-sections-import.json'}`), 'utf8');
  const section = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === id) as MediaFeaturesSection;
  assert.ok(section, `${page} ${id}`);
  return section;
};
// next/image cannot render in the Node test runner, so swap the WordPress image for an inline illustration.
const render = (s: MediaFeaturesSection) =>
  renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      section: { ...s, visual: { kind: 'illustration', name: 'website-workspace', label: 'Visual' } } as MediaFeaturesSection,
      headingId: 'h',
    }),
  );

const SCOPED = [
  ['frontend-development', 'frontend-intro'],
  ['server-cloud-solutions', 'cloud-intro'],
  ['workflow-automation', 'workflow-intro'],
  ['shopify-development', 'shopify-solutions'],
  ['website-redesign-services', 'redesign-intro'],
] as const;

for (const [page, id] of SCOPED.filter(([, x]) => x !== 'cloud-intro' && x !== 'frontend-intro' && x !== 'redesign-intro' && x !== 'shopify-solutions' && x !== 'workflow-intro')) {
  test(`${id}: visual card stretches to the copy column and fits the whole image`, () => {
    const section = load(page, id);
    assert.equal(section.variant, 'visual-right');
    const html = render(section);
    assert.ok(html.includes(' items-start lg:items-stretch"'));
    assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"'));
    assert.ok(html.includes('lg:h-full lg:max-w-full lg:p-6 xl:p-7'));
    assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
    assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  });
}

test('other visual-right intros keep the sticky full-width visual card', () => {
  for (const [page, id] of [['website-design', 'seo-friendly-website-design'], ['pinterest', 'pinterest-strategic-marketing']] as const) {
    const html = render(load(page, id));
    assert.ok(html.includes('lg:sticky lg:top-28 lg:self-start'), id);
    assert.ok(html.includes('grid gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start"'), id);
    assert.ok(!html.includes('lg:absolute lg:inset-0'), id);
    assert.ok(!html.includes('!object-contain'), id);
  }
});

test('redesign intro: compact feature rows (12px padding, centred, no empty description); others keep 20px rows', () => {
  for (const [page, id] of [['website-redesign-services', 'redesign-intro']] as const) {
  const html = render(load(page, id));
  const rows = html.match(/<li class="flex gap-4 border-b [^"]*"/g) ?? [];
  assert.ok(rows.length > 0);
  for (const row of rows) assert.ok(row.includes('items-center py-3') && !row.includes('py-5'), row);
  assert.ok(html.includes('<ul class="mt-5 border-t border-dark/10">'));
  assert.ok(!html.includes('<p class="mt-1.5 text-[15px] leading-relaxed text-text-gray"></p>'), 'no empty description');
  }
  const other = render(load('frontend-development', 'frontend-intro'));
  assert.ok(!other.includes('<ul class="mt-6 border-t'));
});

test('frontend-intro: paragraph-height image row followed by three green feature points in responsive columns', () => {
  const section = load('frontend-development', 'frontend-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 3);
  const html = render(section);
  assert.ok(html.includes('items-start lg:items-stretch'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('<ul class="mt-6 border-t') && !html.includes('<ul class="mt-5 space-y-3">'));

  const visualAt = html.indexOf('!object-contain');
  const gridAt = html.indexOf('<ul class="mt-8 grid grid-cols-1 gap-x-8 gap-y-5 md:mt-10 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-10">');
  assert.ok(gridAt > visualAt, 'features follow the paragraph and image row');
  let last = gridAt;
  for (const [index, item] of section.items.entries()) {
    const at = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
    assert.ok(at > last, `${item.title} retains its order and green heading`);
    assert.ok(html.includes(item.text), `${item.title} description is preserved`);
    last = at;
    if (index === section.items.length - 1) {
      assert.ok(html.includes('<li class="flex gap-4 md:col-span-2 md:mx-auto md:w-1/2 xl:col-span-1 xl:mx-0 xl:w-auto">'));
    }
  }
  assert.equal((html.slice(gridAt).match(/text-primary/g) ?? []).length, 3, 'all feature icons remain blue');
});

test('shopify, landing and redesign intros: same desktop column ratio and gaps as the IntroSplit intros; others keep 6 + 6 columns', () => {
  for (const [page, id] of [['shopify-development', 'shopify-solutions'], ['landing-page-design', 'landing-campaign-goals'], ['website-redesign-services', 'redesign-intro']] as const) {
    const html = render(load(page, id));
    assert.ok(html.includes('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12'), id);
    assert.ok(!html.includes('lg:col-span-6'), id);
  }
  // Landing keeps its own (sticky, full-width) image card.
  assert.ok(render(load('landing-page-design', 'landing-campaign-goals')).includes('lg:sticky lg:top-28 lg:self-start'));
  const other = render(load('crm-software-development', 'crm-intro'));
  assert.ok(other.includes('lg:grid-cols-12 lg:gap-12 xl:gap-14') && other.includes('lg:col-span-6'));
});

test('redesign-intro: E-commerce (IntroSplit) image card at the text height; whole image contained and centred', () => {
  const html = render(load('website-redesign-services', 'redesign-intro'));
  assert.ok(html.includes('items-start lg:items-stretch'));
  assert.ok(html.includes('relative overflow-hidden rounded-[24px] border border-[#0753F6]/12 bg-[linear-gradient(150deg,#F6FAFF_0%,#FFFFFF_55%,#F2FCF5_100%)] p-3 shadow-[0_22px_50px_-26px_rgba(5,4,74,0.24)] ring-1 ring-[#1AB728]/12 sm:p-4 lg:absolute lg:inset-0'));
  assert.equal((html.match(/blur-2xl/g) ?? []).length, 2);
  assert.ok(html.includes('relative overflow-hidden rounded-[18px] lg:flex lg:h-full lg:w-full lg:items-center lg:justify-center'));
  assert.ok(html.includes('block h-auto w-full !rounded-[18px] lg:!h-auto lg:!w-auto lg:max-h-full lg:max-w-full lg:!object-contain'));
  assert.ok(!html.includes('lg:!object-cover') && !html.includes('lg:sticky lg:top-28 lg:self-start'));
  // The other text-height intros keep their own image-width card.
  const frontend = render(load('frontend-development', 'frontend-intro'));
  assert.ok(frontend.includes('lg:h-full lg:max-w-full lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(!frontend.includes('ring-[#1AB728]/12 sm:p-4 lg:absolute'));
});

test('crm-intro: compact divider-free green feature list in left column beside full-column text-height image card', () => {
  const section = load('crm-software-development', 'crm-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 4);
  const html = render(section);
  assert.ok(html.includes('lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start lg:items-stretch"'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  // Left-column feature list: compact, zero divider lines, green headings (#1AB728 / text-accent), blue icons (text-primary), no empty <p>.
  const ulAt = html.indexOf('<ul class="mt-5 space-y-3">');
  const rightColAt = html.indexOf('max-lg:mx-auto max-lg:max-w-[520px]');
  assert.ok(ulAt > -1 && ulAt < rightColAt, 'feature list stays in left column before right visual');
  assert.ok(!html.includes('border-t') && !html.includes('border-b'));
  assert.ok(!html.includes('<p class="mt-1 text-[15px] leading-relaxed text-text-gray"></p>'));
  assert.equal((html.slice(ulAt, rightColAt).match(/text-primary/g) ?? []).length, 4);
  let last = ulAt;
  for (const item of section.items) {
    const at = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
    assert.ok(at > last && at < rightColAt, `${item.title} green in left column order`);
    last = at;
  }
});

test('cloud-intro: compact divider-free green feature list stays in the left column beside a full-height image card', () => {
  const section = load('server-cloud-solutions', 'cloud-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 3);
  const html = render(section);
  assert.ok(html.includes('lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start lg:items-stretch"'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));

  const listStart = html.indexOf('<ul class="mt-5 space-y-3">');
  const visualStart = html.indexOf('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"');
  const featureMarkup = html.slice(listStart, visualStart);
  assert.ok(listStart > -1 && visualStart > listStart, 'feature list stays in the left column');
  assert.ok(!featureMarkup.includes('border-t') && !featureMarkup.includes('border-b'));
  assert.ok(!featureMarkup.includes('<p class="mt-1 text-[15px] leading-relaxed text-text-gray"></p>'));
  assert.equal((featureMarkup.match(/text-primary/g) ?? []).length, 3, 'all feature icons remain blue');

  const body = section.body;
  assert.ok(body && body.kind === 'paragraphs', 'intro copy remains paragraph content');
  for (const paragraph of body.paragraphs) assert.ok(html.includes(paragraph), 'intro paragraph is preserved');

  let lastHeading = listStart;
  for (const item of section.items) {
    const heading = `<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title.replace(/&/g, '&amp;')}</h3>`;
    const headingAt = html.indexOf(heading);
    assert.ok(headingAt > lastHeading && headingAt < visualStart, `${item.title} remains green, ordered and in the left column`);
    assert.ok(!item.text || html.includes(item.text), `${item.title} description is preserved`);
    lastHeading = headingAt;
  }
});

test('workflow-intro: compact divider-free green feature list stays below the paragraphs in the left column', () => {
  const section = load('workflow-automation', 'workflow-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 2);
  const html = render(section);
  assert.ok(html.includes('items-start lg:items-stretch'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));

  const listStart = html.indexOf('<ul class="mt-5 space-y-3">');
  const visualStart = html.indexOf('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"');
  const featureMarkup = html.slice(listStart, visualStart);
  assert.ok(listStart > -1 && visualStart > listStart, 'feature list stays in the left column');
  assert.ok(!featureMarkup.includes('border-t') && !featureMarkup.includes('border-b'));
  assert.ok(!featureMarkup.includes('<p class="mt-1 text-[15px] leading-relaxed text-text-gray"></p>'));
  assert.equal((featureMarkup.match(/text-primary/g) ?? []).length, 2, 'both feature icons remain blue');

  const body = section.body;
  assert.ok(body && body.kind === 'paragraphs', 'intro copy remains paragraph content');
  let lastContent = -1;
  for (const paragraph of body.paragraphs) {
    const position = html.indexOf(paragraph);
    assert.ok(position > lastContent && position < listStart, 'intro paragraphs remain in order before features');
    lastContent = position;
  }
  for (const item of section.items) {
    const heading = `<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`;
    const headingAt = html.indexOf(heading);
    const descriptionAt = html.indexOf(item.text, headingAt);
    assert.ok(headingAt > lastContent && headingAt < visualStart, `${item.title} remains green and ordered in the left column`);
    assert.ok(descriptionAt > headingAt && descriptionAt < visualStart, `${item.title} description follows its heading`);
    lastContent = descriptionAt;
  }

  const withoutDescription = render({
    ...section,
    items: section.items.map((item, index) => index === 0 ? { ...item, text: '' } : item),
  });
  assert.ok(!withoutDescription.includes('<p class="mt-1 text-[15px] leading-relaxed text-text-gray"></p>'));
});

test('shopify-solutions: copy beside a full-column image card in row 1; badge and six feature cards in a full-width row 2', () => {
  const section = load('shopify-development', 'shopify-solutions');
  const html = render(section).replace(/&amp;/g, '&');
  const grid = html.indexOf('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]');
  const row2 = html.indexOf('<div class="mt-8 md:mt-10">');
  assert.ok(grid > -1 && row2 > grid, 'row 2 after the two-column row');
  const row1 = html.slice(grid, row2);
  // Row 1: copy only (no badge, no feature list), image card spanning the column at the copy's height, image centred.
  // (The test illustration has its own <ul>, so look for the feature-row markup itself.)
  assert.ok(!row1.includes('<li class="flex gap-4 border-b') && !row1.includes('<li class="flex h-full items-center gap-3.5') && !row1.includes('bg-[#F2FCF5]'));
  assert.ok(row1.includes('lg:h-full lg:max-w-full lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(row1.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  // Row 2: the badge, then one card per feature point (icon + title) in a 3 / 2 / 1 column grid.
  const r2 = html.slice(row2);
  assert.ok(r2.includes(`<span>${section.settings.intro}</span>`) && r2.indexOf('bg-[#F2FCF5]') < r2.indexOf('<ul'));
  assert.ok(r2.includes('<ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4 mt-5">'));
  const cards = r2.match(/<li class="flex h-full items-center gap-3\.5 rounded-2xl border px-5 py-4 border-\[#0753F6\]\/10 bg-\[#F6F8FD\]">/g) ?? [];
  assert.equal(cards.length, section.items.length);
  for (const item of section.items) assert.ok(r2.includes(item.title), item.title);
});

test('google ads / sem intro: copy beside a copy-height image card; the four feature points (green titles) in a 2-column grid below', () => {
  const section = load('search-engine-marketing', 'sem-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 4);
  const html = render(section);
  // Row 1: IntroSplit column ratio; the card spans the image column at the copy's height with the whole image contained.
  assert.ok(html.includes('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12 items-start lg:items-stretch"'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  // The copy column holds no feature list; the only list is the full-width 2-column grid after the row.
  // (The stand-in illustration renders its own <ul>, so the check is on the feature lists themselves.)
  assert.ok(!html.includes('<ul class="mt-6 border-t') && !html.includes('<ul class="mt-5 border-t') && !html.includes('<ul class="mt-5 space-y-4">'));
  const gridAt = html.indexOf('<ul class="mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 lg:gap-x-12">');
  assert.ok(gridAt > html.indexOf('!object-contain'), 'feature grid follows the copy + image row');
  assert.ok(!html.includes('xl:flex xl:flex-wrap'));
  assert.ok(!html.includes('border-b'));
  const rows = html.match(/<li class="flex gap-4">/g) ?? [];
  assert.equal(rows.length, 4);
  for (const item of section.items) {
    assert.ok(html.includes(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`), item.title);
    assert.ok(html.includes(item.text), item.title);
  }
  // Digital Marketing keeps its own grid: three centred columns from xl and green titles.
  const dm = render(load('digital-marketing', 'dm-strategy'));
  assert.ok(dm.includes('md:grid-cols-2 xl:flex xl:flex-wrap xl:justify-center xl:gap-x-10'));
  assert.ok(dm.includes('<li class="flex gap-4 xl:w-[calc((100%-5rem)/3)]">'));
  assert.ok(dm.includes('font-bold leading-snug text-accent'));
});

test('social media marketing intro: copy beside a copy-height image card; all four feature points (green titles, in order) in a 2-column grid below', () => {
  const section = load('social-media-marketing', 'smm-growth-partner');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 4);
  const html = render(section);
  assert.ok(html.includes('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12 items-start lg:items-stretch"'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  assert.ok(!html.includes('<ul class="mt-6 border-t') && !html.includes('<ul class="mt-5 border-t') && !html.includes('<ul class="mt-5 space-y-4">'));
  const gridAt = html.indexOf('<ul class="mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 lg:gap-x-12">');
  assert.ok(gridAt > html.indexOf('!object-contain'), 'feature grid follows the copy + image row');
  assert.ok(!html.includes('border-b'));
  assert.equal((html.match(/<li class="flex gap-4">/g) ?? []).length, 4);
  let last = gridAt;
  for (const item of section.items) {
    const at = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
    assert.ok(at > last, `${item.title} in order`);
    last = at;
    assert.ok(html.includes(item.text), item.title);
  }
});

test('linkedin intro: copy beside a copy-height image card; all four feature points (green titles, in order) in a 2-column grid below', () => {
  const section = load('linkedin', 'linkedin-b2b-advertising');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 4);
  const html = render(section);
  assert.ok(html.includes('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12 items-start lg:items-stretch"'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  assert.ok(!html.includes('<ul class="mt-6 border-t') && !html.includes('<ul class="mt-5 border-t') && !html.includes('<ul class="mt-5 space-y-4">'));
  const gridAt = html.indexOf('<ul class="mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 lg:gap-x-12">');
  assert.ok(gridAt > html.indexOf('!object-contain'), 'feature grid follows the copy + image row');
  assert.ok(!html.includes('border-b'));
  assert.equal((html.match(/<li class="flex gap-4">/g) ?? []).length, 4);
  let last = gridAt;
  for (const item of section.items) {
    const at = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
    assert.ok(at > last, `${item.title} in order`);
    last = at;
    assert.ok(html.includes(item.text), item.title);
  }
});

for (const [page, id] of [
  ['software-web-apps', 'swdev-intro'],
  ['erp-software-development', 'erp-intro'],
  ['inventory-management-software', 'inventory-intro'],
  ['custom-business-software-development', 'cbs-intro'],
] as const) {
  test(`${id}: copy beside a copy-height image card; every feature point (green titles, in order) in a 2-column grid below`, () => {
    const section = load(page, id);
    assert.equal(section.variant, 'visual-right');
    assert.ok(section.items.length > 0);
    const html = render(section);
    assert.ok(html.includes('grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] xl:gap-12 items-start lg:items-stretch"'));
    assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end max-lg:mx-auto max-lg:max-w-[520px]"'));
    assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
    assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
    assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
    assert.ok(!html.includes('aspect-[1024/1200]') && !html.includes('min-[420px]:grid-cols-2'));
    assert.ok(!html.includes('<ul class="mt-6 border-t') && !html.includes('<ul class="mt-5 border-t') && !html.includes('<ul class="mt-5 space-y-4">'));
    // Software Programming: one compact row of four from 1280px (2 columns from 768px); the others stay 2 columns.
    const gridClass =
      id === 'swdev-intro'
        ? 'mt-8 grid grid-cols-1 gap-x-8 gap-y-5 md:mt-10 md:grid-cols-2 lg:gap-x-12 xl:grid-cols-4 xl:gap-x-8'
        : 'mt-10 grid grid-cols-1 gap-x-8 gap-y-7 md:mt-12 md:grid-cols-2 lg:gap-x-12';
    const gridAt = html.indexOf(`<ul class="${gridClass}">`);
    assert.ok(gridAt > html.indexOf('!object-contain'), 'feature grid follows the copy + image row');
    if (id !== 'swdev-intro') assert.ok(!html.includes('xl:grid-cols-4'));
    assert.ok(!html.includes('border-b'));
    assert.equal((html.match(/<li class="flex gap-4">/g) ?? []).length, section.items.length);
    let last = gridAt;
    for (const item of section.items) {
      const at = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
      assert.ok(at > last, `${item.title} in order`);
      last = at;
      assert.ok(html.includes(item.text), item.title);
    }
  });
}
