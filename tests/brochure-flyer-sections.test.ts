// Brochure & Flyer Design: "Local to Global" and "Design Strategy" layouts. Run: npx tsx --test tests/brochure-flyer-sections.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import LocationBand from '../components/service-sections/sections/LocationBand';
import TextBand from '../components/service-sections/sections/TextBand';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { LocationBandSection, TextBandSection } from '../lib/service-sections/types';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/brochure-flyer-design-service-sections-import.json'), 'utf8');
const sections = parseServiceSectionsJson(raw).sections;
const location = sections.find((s) => s.settings.id === 'local-to-global') as LocationBandSection;
const strategy = sections.find((s) => s.settings.id === 'design-strategy') as TextBandSection;
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

test('local-to-global: full-width heading row, copy and map columns stretch, map fills the copy height', () => {
  assert.equal(location.layout, 'location_band');
  const html = decode(renderToStaticMarkup(React.createElement(LocationBand, { section: location, headingId: 'h' })));
  // Heading is its own full-width row above the two columns.
  assert.ok(html.includes('<header class="w-full max-w-none text-left">'));
  assert.ok(html.indexOf('</header>') < html.indexOf('lg:grid-cols-12 lg:items-stretch'));
  // Columns: 6/6 at lg, 5/7 from xl; the map column is positioned so the map can fill its height.
  assert.ok(html.includes('lg:col-span-6 xl:col-span-5'));
  assert.ok(html.includes('relative flex flex-col items-center lg:col-span-6 xl:col-span-7'));
  assert.ok(html.includes('lg:absolute lg:inset-0 lg:flex lg:max-w-none lg:justify-center'));
  assert.ok(html.includes('lg:h-full lg:w-auto lg:max-w-full'));
  assert.ok(/aspect-ratio:\s*540 \/ 412/.test(html));
  // Copy and map content preserved.
  const paragraphs = location.body.kind === 'paragraphs' ? location.body.paragraphs : [];
  assert.equal(paragraphs.length, 3);
  for (const p of paragraphs) assert.ok(html.includes(p), p.slice(0, 40));
  for (const a of location.areas) assert.ok(html.includes(`>${a}<`), a);
});

test('other location bands are unchanged (no height-filling map)', () => {
  const other: LocationBandSection = { ...location, settings: { ...location.settings, id: 'shopify-location' } };
  const html = renderToStaticMarkup(React.createElement(LocationBand, { section: other, headingId: 'h' }));
  assert.ok(!html.includes('lg:absolute lg:inset-0 lg:flex lg:max-w-none lg:justify-center'));
  assert.ok(!html.includes('xl:col-span-5'));
});

test('design-strategy: full-width left-aligned header and exactly two paragraphs (1+2, 3+4) verbatim', () => {
  assert.equal(strategy.layout, 'text_band');
  const source = strategy.body.kind === 'paragraphs' ? strategy.body.paragraphs : [];
  assert.equal(source.length, 4);
  const html = decode(renderToStaticMarkup(React.createElement(TextBand, { section: strategy, headingId: 'h' })));
  assert.ok(html.includes('class="w-full text-left"'));
  assert.ok(!html.includes('mx-auto max-w-3xl'));
  assert.ok(html.includes('w-full max-w-none text-left'));
  const shown = [...html.matchAll(/<p>([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(shown, [`${source[0]} ${source[1]}`, `${source[2]} ${source[3]}`]);
  assert.ok(html.includes('DESIGN STRATEGY'));
});

test('other centred text bands keep the centred column', () => {
  const other: TextBandSection = { ...strategy, settings: { ...strategy.settings, id: 'some-other-band' } };
  const html = renderToStaticMarkup(React.createElement(TextBand, { section: other, headingId: 'h' }));
  assert.ok(html.includes('mx-auto max-w-3xl'));
});
