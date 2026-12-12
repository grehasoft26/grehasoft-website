// Backend Development intro image fit, "Backend Engineering…" heading wrap and "Local Expertise, Global Delivery" layout.
// Run: npx tsx --test tests/backend-sections-layout.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import CardGrid from '../components/service-sections/sections/CardGrid';
import Proof from '../components/service-sections/sections/Proof';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { CardGridSection, MediaFeaturesSection, ProofSection } from '../lib/service-sections/types';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/backend-development-service-sections-import.json'), 'utf8');
const sections = parseServiceSectionsJson(raw).sections;
const get = <T,>(id: string) => {
  const s = sections.find((x) => x.settings.id === id);
  assert.ok(s, id);
  return s as T;
};
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

test('backend-intro: visual card stretches to the copy column and fits the whole image', () => {
  const section = get<MediaFeaturesSection>('backend-intro');
  assert.equal(section.variant, 'visual-right');
  assert.equal(section.items.length, 4);
  // next/image cannot render in the Node test runner, so swap the WordPress image for an inline illustration.
  const html = renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      section: { ...section, visual: { kind: 'illustration', name: 'website-workspace', label: 'Visual' } } as MediaFeaturesSection,
      headingId: 'h',
    }),
  );
  assert.ok(html.includes('items-start lg:items-stretch'));
  assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"'));
  assert.ok(html.includes('lg:flex lg:w-full lg:items-center lg:justify-center lg:p-4'));
  assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
  assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  const listStart = html.indexOf('<ul class="mt-5 space-y-3">');
  const visualStart = html.indexOf('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"');
  assert.ok(listStart > -1 && listStart < visualStart, 'feature list stays in the left column');
  assert.ok(!html.includes('border-t') && !html.includes('border-b') && !html.includes('py-5'));
  assert.equal((html.slice(listStart, visualStart).match(/text-primary/g) ?? []).length, 4);
  assert.ok(!html.includes('<p class="mt-1 text-[15px] leading-relaxed text-text-gray"></p>'));
  let previous = listStart;
  for (const item of section.items) {
    const heading = html.indexOf(`<h3 class="text-[17px] font-bold leading-snug text-accent">${item.title}</h3>`);
    assert.ok(heading > previous && heading < visualStart, `${item.title} green and in order`);
    previous = heading;
  }
});

test('backend-focus: heading wraps instead of being forced onto one line', () => {
  const section = get<CardGridSection>('backend-focus');
  assert.equal(section.variant, 'icon');
  assert.equal(section.items.length, 4);
  const html = renderToStaticMarkup(React.createElement(CardGrid, { section, headingId: 'h' }));
  const h2 = html.slice(html.indexOf('<h2'), html.indexOf('</h2>'));
  assert.ok(h2.includes(section.settings.heading ?? '__missing__'));
  assert.ok(!h2.includes('whitespace-nowrap'));
  // Other 4-card icon grids keep the one-line heading from xl.
  const other = renderToStaticMarkup(
    React.createElement(CardGrid, { section: { ...section, settings: { ...section.settings, id: 'some-other-grid' } }, headingId: 'h' }),
  );
  assert.ok(other.slice(other.indexOf('<h2'), other.indexOf('</h2>')).includes('xl:whitespace-nowrap'));
});

test('backend-local-global: full-width heading, both paragraphs left, compact icon-free card right', () => {
  const section = get<ProofSection>('backend-local-global');
  assert.equal(section.body.kind, 'paragraphs');
  const [lead, support, evidence] = section.body.kind === 'paragraphs' ? section.body.paragraphs : [];
  const html = decode(renderToStaticMarkup(React.createElement(Proof, { section, headingId: 'h' })));
  const header = html.slice(html.indexOf('<header class="w-full max-w-none text-left">'), html.indexOf('</header>'));
  assert.ok(header.includes(section.settings.heading ?? '__missing__'));
  assert.ok(!header.includes(lead), 'lead paragraph is not in the full-width header');
  const row = html.slice(html.indexOf('lg:grid-cols-12 lg:items-stretch'));
  const left = row.slice(0, row.indexOf('class="flex lg:col-span-5"'));
  const card = row.slice(row.indexOf('class="flex lg:col-span-5"'));
  assert.ok(left.includes('lg:col-span-7'));
  assert.ok(left.indexOf(lead) > -1 && left.indexOf(support) > left.indexOf(lead), 'lead then supporting paragraph');
  assert.ok(card.includes(evidence) && card.includes('href="/about-us"'));
  assert.ok(!card.slice(0, card.indexOf('href="/about-us"')).includes('lucide-folder'), 'no icon in the card');
  // Each paragraph appears exactly once; the four points still render.
  for (const p of [lead, support, evidence]) assert.equal(html.split(p).length, 2, p.slice(0, 30));
  for (const point of section.points) assert.ok(html.includes(point.title));
  // Title-only point cards: icon and title centred, shorter vertical padding, no empty description line.
  assert.equal((html.match(/items-center px-6 py-\[18px\]/g) ?? []).length, section.points.length);
  assert.ok(!html.includes('<p class="mt-2 text-[14.5px] leading-[1.62] text-[#444444]"></p>'));
});

test('other multi-paragraph proof sections keep the 3-column top layout', () => {
  const section = get<ProofSection>('backend-local-global');
  const html = renderToStaticMarkup(
    React.createElement(Proof, { section: { ...section, settings: { ...section.settings, id: 'some-other-proof' } }, headingId: 'h' }),
  );
  assert.ok(html.includes('md:col-span-12 xl:col-span-5'));
  assert.ok(html.includes('lucide-folder'));
  assert.ok(!html.includes('lg:grid-cols-12 lg:items-stretch'));
  assert.ok(html.includes('items-start p-6'));
  assert.ok(!html.includes('items-center px-6 py-[18px]'));
});

test('backend-integrations: six white cards alternating green/blue text, closing paragraph and CTA kept', async () => {
  const { default: TextBand } = await import('../components/service-sections/sections/TextBand');
  const section = get<import('../lib/service-sections/types').TextBandSection>('backend-integrations');
  const rows = JSON.parse(raw) as { section_settings: { section_id: string }; body?: string }[];
  const body = rows.find((r) => r.section_settings.section_id === 'backend-integrations')?.body ?? '';
  const items = [...body.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(items.length, 6);
  const html = decode(renderToStaticMarkup(React.createElement(TextBand, { section, headingId: 'h' })));
  const grid = html.indexOf('<ul class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">');
  assert.ok(grid > -1);
  const cards = [...html.matchAll(/<li class="flex items-center rounded-2xl border border-dark\/\[0\.08\] bg-white[^"]*">[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.equal(cards.length, 6);
  items.forEach((item, i) => {
    assert.ok(cards[i].includes(`>${item}</span>`), item);
    assert.ok(cards[i].includes(i % 2 === 0 ? 'text-[#1AB728]' : 'text-[#0753F6]'), `colour ${i}`);
    assert.ok(!cards[i].includes('rounded-full'), 'no marker dot');
  });
  // Intro copy before the cards; closing paragraph and CTA after them; no plain bullet list.
  assert.ok(html.indexOf('Depending on project scope, backend integration may include:') < grid);
  assert.ok(html.indexOf('The scope and feasibility of each integration depend on the systems involved') > grid);
  assert.ok(html.indexOf('href="/api-integration"') > grid);
  assert.ok(!html.includes('[&_ul]:list-disc'));
  assert.equal((html.match(/<ul/g) ?? []).length, 1);
});

test('backend-technologies: centred heading uses the full width; intro keeps its 896px measure; others unchanged', async () => {
  const { default: TechGroups } = await import('../components/service-sections/sections/TechGroups');
  type Tech = import('../lib/service-sections/types').TechGroupsSection;
  const section = get<Tech>('backend-technologies');
  const render = (s: Tech) => renderToStaticMarkup(React.createElement(TechGroups, { section: s, headingId: 'h' }));
  const html = render(section);
  const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  assert.ok(header.startsWith('<header class="mx-auto mb-7 text-center md:mb-9 w-full max-w-none"'));
  const h2 = header.slice(header.indexOf('<h2'), header.indexOf('</h2>'));
  assert.ok(h2.includes('mx-auto w-full max-w-none') && !h2.includes('max-w-4xl') && !h2.includes('nowrap'));
  assert.ok(h2.includes(section.settings.heading ?? '__missing__'));
  assert.ok(header.includes('class="mx-auto mt-3 w-full text-[15px] leading-relaxed md:text-base max-w-4xl '));
  const other = render({ ...section, settings: { ...section.settings, id: 'some-other-tech' } });
  assert.ok(other.includes('<header class="mx-auto mb-7 text-center md:mb-9 max-w-4xl"'));
  assert.ok(other.slice(other.indexOf('<h2'), other.indexOf('</h2>')).includes('mx-auto max-w-4xl'));
});
