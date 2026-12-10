// Graphic Design: the mid-page "Start Your Design Project" band is not rendered. Run: npx tsx --test tests/graphic-design-hidden-cta.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import ServiceSections, { HIDDEN_SECTION_IDS } from '../components/service-sections/ServiceSections';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/graphic-design-service-sections-import.json'), 'utf8');
const { sections } = parseServiceSectionsJson(raw);

test('only the Graphic Design mid-page CTA band is hidden', () => {
  assert.deepEqual([...HIDDEN_SECTION_IDS], ['graphic-design-project-cta']);
  // The data still contains the row; it is skipped at render time only.
  assert.ok(sections.some((s) => s.settings.id === 'graphic-design-project-cta'));
});

test('Graphic Design renders without the band; every other section still renders in order', () => {
  // intro_split and final_cta use next/image / next/link, which cannot render under the plain Node test runner (the
  // existing render tests avoid them too); the live page check covers them. Everything else goes through
  // ServiceSections, including the hidden band and the sections on either side of it.
  const renderable = sections.filter((s) => s.layout !== 'intro_split' && s.layout !== 'final_cta');
  assert.ok(renderable.some((s) => s.settings.id === 'graphic-design-project-cta'), 'the band is in the rendered input');
  const html = renderToStaticMarkup(React.createElement(ServiceSections, { sections: renderable }));
  // The band is gone entirely: no section, heading, copy or button.
  assert.ok(!html.includes('id="graphic-design-project-cta"'));
  assert.ok(!html.includes('Ready to Build a Stronger Visual Identity?'));
  assert.ok(!html.includes('Tell us what you need'));
  assert.ok(!html.includes('START YOUR DESIGN PROJECT'));
  // Every other section with an ID still renders, in order; "Why Grehasoft" now runs straight into the FAQ.
  const expected = renderable.map((s) => s.settings.id).filter((id): id is string => Boolean(id) && id !== 'graphic-design-project-cta');
  const found = expected.map((id) => html.indexOf(`id="${id}"`));
  assert.ok(found.every((i) => i >= 0), `missing: ${expected.filter((_, k) => found[k] < 0).join(', ')}`);
  assert.deepEqual([...found].sort((a, b) => a - b), found);
  assert.ok(html.indexOf('id="graphic-design-why-grehasoft"') < html.indexOf('id="graphic-design-faq"'));
  // The closing CTA is not hidden.
  assert.ok(sections.some((s) => s.settings.id === 'start-graphic-design'));
  assert.ok(!HIDDEN_SECTION_IDS.has('start-graphic-design'));
});
