// LMS "Learning Across Different Environments" header layout. Run: npx tsx --test tests/lms-learning-models-layout.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import CardGrid from '../components/service-sections/sections/CardGrid';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { CardGridSection } from '../lib/service-sections/types';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/lms-development-service-sections-import.json'), 'utf8');
const section = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === 'lms-learning-models') as CardGridSection;
const render = (s: CardGridSection) => renderToStaticMarkup(React.createElement(CardGrid, { section: s, headingId: 'h' })).replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

test('lms-learning-models: full-width left-aligned header, intro directly below at full width, cards unchanged', () => {
  assert.equal(section.layout, 'card_grid');
  assert.equal(section.variant, 'dark');
  assert.equal(section.items.length, 5);
  const html = render(section);
  const header = html.slice(html.indexOf('<header class="w-full max-w-none text-left">'), html.indexOf('</header>'));
  assert.ok(header.length > 0, 'full-width header present');
  assert.ok(header.includes(section.settings.heading ?? '__missing__'));
  assert.ok(header.includes(`class="mt-5 w-full max-w-none text-[15px] leading-[1.7] text-white/80 md:text-base">${section.settings.intro}</p>`));
  // No heading/intro split columns.
  assert.ok(!html.includes('lg:border-l lg:border-white/15 lg:pl-8'));
  // All five cards still render below the header.
  for (const item of section.items) assert.ok(html.indexOf(item.title) > html.indexOf('</header>'), item.title);
});

test('other dark card grids keep the heading/intro split', () => {
  const other: CardGridSection = { ...section, settings: { ...section.settings, id: 'some-other-dark-grid' } };
  const html = render(other);
  assert.ok(html.includes('lg:border-l lg:border-white/15 lg:pl-8'));
  assert.ok(!html.includes('<header class="w-full max-w-none text-left">'));
});
