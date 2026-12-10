// UI/UX Design "Design Experience" heading wraps instead of overflowing. Run: npx tsx --test tests/uiux-heading-wrap.test.ts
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

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/ui-ux-design-service-sections-import.json'), 'utf8');
const experience = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === 'ui-ux-design-experience') as CardGridSection;
const h2 = (section: CardGridSection) => (renderToStaticMarkup(React.createElement(CardGrid, { section, headingId: 'h' })).match(/<h2[^>]*>/) || [''])[0];

test('ui-ux-design-experience: 4-card icon grid whose heading is allowed to wrap (no xl nowrap)', () => {
  assert.equal(experience.layout, 'card_grid');
  assert.equal(experience.variant, 'icon');
  assert.equal(experience.items.length, 4);
  const tag = h2(experience);
  assert.ok(tag.includes('text-balance'), tag);
  assert.ok(!tag.includes('whitespace-nowrap'), tag);
});

test('other 4-card icon grids keep their existing one-line heading behaviour', () => {
  const other: CardGridSection = { ...experience, settings: { ...experience.settings, id: 'some-other-grid' } };
  assert.ok(h2(other).includes('xl:whitespace-nowrap'));
});
