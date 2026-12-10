// Booking System "Business Value" and Custom Business Software "Kochi-Based Development" headers (LMS layout).
// Run: npx tsx --test tests/booking-cbs-dark-headers.test.ts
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

const load = (file: string, id: string) =>
  parseServiceSectionsJson(fs.readFileSync(path.resolve(process.cwd(), `wordpress/content/${file}`), 'utf8')).sections.find(
    (s) => s.settings.id === id,
  ) as CardGridSection;
const render = (s: CardGridSection) => renderToStaticMarkup(React.createElement(CardGrid, { section: s, headingId: 'h' })).replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

for (const [file, id] of [
  ['booking-system-development-service-sections-import.json', 'booking-business-value'],
  ['custom-business-software-development-service-sections-import.json', 'cbs-market-reach'],
] as const) {
  test(`${id}: full-width left-aligned header, intro directly below at full width, cards unchanged`, () => {
    const section = load(file, id);
    assert.equal(section.layout, 'card_grid');
    assert.equal(section.variant, 'dark');
    assert.equal(section.items.length, 5);
    const html = render(section);
    const header = html.slice(html.indexOf('<header class="w-full max-w-none text-left">'), html.indexOf('</header>'));
    assert.ok(header.length > 0, 'full-width header present');
    assert.ok(header.includes(section.settings.heading ?? '__missing__'));
    assert.ok(header.includes(`class="mt-5 w-full max-w-none text-[15px] leading-[1.7] text-white/80 md:text-base">${section.settings.intro}</p>`));
    assert.ok(!html.includes('lg:border-l lg:border-white/15 lg:pl-8'));
    for (const item of section.items) assert.ok(html.indexOf(item.title) > html.indexOf('</header>'), item.title);
  });
}
