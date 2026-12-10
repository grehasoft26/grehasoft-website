// Android, Utility App, API and Technology Services 4-card icon grid headings wrap instead of overflowing at xl.
// Run: npx tsx --test tests/card-grid-heading-wrap.test.ts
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

const load = (page: string, id: string) => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), `wordpress/content/${page}-service-sections-import.json`), 'utf8');
  const section = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === id) as CardGridSection;
  assert.ok(section, id);
  return section;
};
const h2 = (section: CardGridSection) => (renderToStaticMarkup(React.createElement(CardGrid, { section, headingId: 'h' })).match(/<h2[^>]*>/) || [''])[0];

for (const [page, id] of [
  ['android-app-development', 'android-app-experience'],
  ['utility-app-development', 'utility-app-local-global'],
  ['api-development-integration', 'api-environments'],
  ['technology-services', 'technology-business-engineering'],
] as const) {
  test(`${id}: 4-card icon grid heading wraps (no xl nowrap)`, () => {
    const section = load(page, id);
    assert.equal(section.variant, 'icon');
    assert.equal(section.items.length, 4);
    const tag = h2(section);
    assert.ok(tag.includes('text-balance'), tag);
    assert.ok(!tag.includes('whitespace-nowrap'), tag);
  });
}
