// Server & Cloud "Working with Businesses Across Kerala…" and "What We Assess…" points as cards.
// Run: npx tsx --test tests/cloud-list-cards.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import TextBand from '../components/service-sections/sections/TextBand';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { TextBandSection } from '../lib/service-sections/types';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/server-cloud-solutions-service-sections-import.json'), 'utf8');
const rawRows = JSON.parse(raw) as { section_settings: { section_id: string }; body?: string }[];
const sections = parseServiceSectionsJson(raw).sections;
const get = (id: string) => sections.find((s) => s.settings.id === id) as TextBandSection;
const render = (s: TextBandSection) => renderToStaticMarkup(React.createElement(TextBand, { section: s, headingId: 'h' }));
const listItems = (id: string) =>
  [...(rawRows.find((r) => r.section_settings.section_id === id)?.body ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);

for (const id of ['cloud-local-expertise', 'cloud-consulting']) {
  test(`${id}: every bullet point becomes its own card, wording unchanged; intro kept`, () => {
    const section = get(id);
    const html = render(section);
    const items = listItems(id);
    assert.equal(items.length, 6);
    assert.ok(html.includes('<ul class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">'));
    const cards = [...html.matchAll(/<li class="flex items-center gap-3 rounded-2xl border[^"]*">[\s\S]*?<\/li>/g)].map((m) => m[0]);
    assert.equal(cards.length, 6);
    items.forEach((item, i) => assert.ok(cards[i].includes(`>${item}</span>`), item));
    // Light blue, light green and off-white in turn.
    assert.ok(cards[0].includes('bg-[#EEF4FF]') && cards[3].includes('bg-[#EEF4FF]'));
    assert.ok(cards[1].includes('bg-[#EEFAF1]') && cards[4].includes('bg-[#EEFAF1]'));
    assert.ok(cards[2].includes('bg-[#FCFCFA]') && cards[5].includes('bg-[#FCFCFA]'));
    // The intro paragraph is still rendered, and no plain bullet list remains.
    assert.ok(html.indexOf('<p>') < html.indexOf('<ul class="mt-6 grid'));
    assert.ok(!html.includes('[&amp;_ul]:list-disc'));
    assert.equal((html.match(/<ul/g) ?? []).length, 1);
  });
}

test('other split text bands keep the plain bullet list', () => {
  const other: TextBandSection = { ...get('cloud-consulting'), settings: { ...get('cloud-consulting').settings, id: 'some-other-band' } };
  const html = render(other);
  assert.ok(html.includes('[&amp;_ul]:list-disc'));
  assert.ok(!html.includes('grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3'));
});

test('cloud-business-value: six dark feature cards with green titles, outline icons and alternating accents', () => {
  const id = 'cloud-business-value';
  const section = get(id);
  assert.equal(section.settings.background, 'navy');
  const html = render(section).replace(/&#x27;/g, "'");
  const body = rawRows.find((r) => r.section_settings.section_id === id)?.body ?? '';
  const points = [...body.matchAll(/<li><strong>([\s\S]*?):<\/strong>\s*([\s\S]*?)<\/li>/g)].map((m) => ({ title: m[1], text: m[2] }));
  assert.equal(points.length, 6);
  assert.ok(html.includes('<ul class="mt-6 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">'));
  const cards = [...html.matchAll(/<li class="flex h-full flex-col rounded-2xl border bg-\[#0B0A5C\][^"]*">[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.equal(cards.length, 6);
  points.forEach(({ title, text }, i) => {
    assert.ok(cards[i].includes(`<h3 class="text-[17px] font-bold leading-snug text-[#1AB728]">${title}</h3>`), title);
    assert.ok(cards[i].includes(`>${text}</p>`), text);
    assert.ok(cards[i].includes('<svg') && cards[i].includes('aria-hidden="true"'), 'outline icon');
    assert.ok(cards[i].includes(i % 2 === 0 ? 'border-[#0753F6]/30' : 'border-[#1AB728]/30'), `accent ${i}`);
    assert.ok(!/\b0[1-6]\b/.test(cards[i].replace(/<[^>]+>/g, '')), 'no numbering');
  });
  // Intro paragraph kept above the cards; no bullet list left.
  assert.ok(html.indexOf('Cloud infrastructure should support business operations') < html.indexOf('<ul'));
  assert.ok(!html.includes('[&amp;_ul]:list-disc'));
  assert.equal((html.match(/<ul/g) ?? []).length, 1);
});

test('other dark text bands keep their bullet list', () => {
  const section = get('cloud-business-value');
  const html = render({ ...section, settings: { ...section.settings, id: 'some-other-dark-band' } });
  assert.ok(html.includes('[&amp;_ul]:list-disc'));
  assert.ok(!html.includes('bg-[#0B0A5C]'));
});
