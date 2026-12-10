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
  const raw = fs.readFileSync(path.resolve(process.cwd(), `wordpress/content/${page}${['shopify-development', 'landing-page-design', 'website-redesign-services'].includes(page) ? '-sections-import.json' : '-service-sections-import.json'}`), 'utf8');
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
  ['crm-software-development', 'crm-intro'],
  ['shopify-development', 'shopify-solutions'],
  ['website-redesign-services', 'redesign-intro'],
] as const;

for (const [page, id] of SCOPED.filter(([, x]) => x !== 'redesign-intro')) {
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
  for (const [page, id] of [['inventory-management-software', 'inventory-intro'], ['erp-software-development', 'erp-intro']] as const) {
    const html = render(load(page, id));
    assert.ok(html.includes('lg:sticky lg:top-28 lg:self-start'), id);
    assert.ok(html.includes('grid gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start"'), id);
    assert.ok(!html.includes('lg:absolute lg:inset-0'), id);
    assert.ok(!html.includes('!object-contain'), id);
  }
});

test('shopify and redesign intros: compact feature rows (12px padding, centred, no empty description); others keep 20px rows', () => {
  for (const [page, id] of [['shopify-development', 'shopify-solutions'], ['website-redesign-services', 'redesign-intro']] as const) {
  const html = render(load(page, id));
  const rows = html.match(/<li class="flex gap-4 border-b [^"]*"/g) ?? [];
  assert.ok(rows.length > 0);
  for (const row of rows) assert.ok(row.includes('items-center py-3') && !row.includes('py-5'), row);
  assert.ok(html.includes('<ul class="mt-5 border-t border-dark/10">'));
  assert.ok(!html.includes('<p class="mt-1.5 text-[15px] leading-relaxed text-text-gray"></p>'), 'no empty description');
  }
  const other = render(load('crm-software-development', 'crm-intro'));
  assert.ok(other.includes('flex gap-4 border-b py-5') && other.includes('<ul class="mt-6 border-t'));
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
  const crm = render(load('crm-software-development', 'crm-intro'));
  assert.ok(crm.includes('lg:h-full lg:max-w-full lg:p-6 xl:p-7') && !crm.includes('ring-[#1AB728]/12 sm:p-4 lg:absolute'));
});
