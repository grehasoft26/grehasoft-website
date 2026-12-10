// Utility App "Applications Across Industries" layout. Run: npx tsx --test tests/utility-industries-layout.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import IconGrid from '../components/service-sections/sections/IconGrid';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { IconGridSection } from '../lib/service-sections/types';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/utility-app-development-service-sections-import.json'), 'utf8');
const section = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === 'utility-app-industries') as IconGridSection;
const render = (s: IconGridSection) => renderToStaticMarkup(React.createElement(IconGrid, { section: s, headingId: 'h' })).replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

test('utility-app-industries: left-aligned full-width header, compact horizontal cards with navy titles', () => {
  assert.equal(section.layout, 'icon_grid');
  assert.equal(section.items.length, 10);
  const html = render(section);
  // Header: left-aligned, full width, intro unchanged.
  assert.ok(html.includes('w-full max-w-none text-left'));
  assert.ok(!html.includes('text-center'));
  assert.ok(html.includes(section.settings.intro ?? '__missing__'));
  // Grid: 1 / 2 (sm) / 5 (xl) columns.
  assert.ok(html.includes('grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:gap-4 xl:grid-cols-5'));
  // Cards: compact padding, icon beside the title, all titles kept, navy titles.
  assert.equal((html.match(/rounded-\[18px\] p-4 /g) || []).length, 10);
  assert.equal((html.match(/<div class="flex items-center gap-3">/g) || []).length, 10);
  for (const item of section.items) assert.ok(html.includes(`>${item.title}</h3>`), item.title);
  assert.equal((html.match(/leading-snug text-dark"/g) || []).length, 10);
  assert.ok(!html.includes('text-[#1AB728]">'));
});

test('other horizontal-card industry grids keep their green titles, padding and grid', () => {
  const other: IconGridSection = { ...section, settings: { ...section.settings, id: 'smm-industries' } };
  const html = render(other);
  assert.ok(html.includes('grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4'));
  assert.ok(html.includes('rounded-[18px] p-5 '));
  assert.ok(html.includes('text-[#1AB728]'));
});
