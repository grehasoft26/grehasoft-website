// Website Redesign "Performance Optimisation": body shown as one paragraph.
// Run: npx tsx --test tests/redesign-performance-paragraph.test.ts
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

const raw = fs.readFileSync(path.resolve(process.cwd(), 'wordpress/content/website-redesign-services-sections-import.json'), 'utf8');
const sections = parseServiceSectionsJson(raw).sections;
const get = (id: string) => sections.find((s) => s.settings.id === id) as TextBandSection;
const render = (s: TextBandSection) =>
  renderToStaticMarkup(React.createElement(TextBand, { section: s, headingId: 'h' })).replace(/&#x27;/g, "'");

test('redesign-performance: all four body paragraphs joined into one, wording unchanged', () => {
  const section = get('redesign-performance');
  assert.equal(section.body.kind, 'paragraphs');
  const paragraphs = section.body.kind === 'paragraphs' ? section.body.paragraphs : [];
  assert.equal(paragraphs.length, 4);
  const html = render(section);
  const body = html.slice(html.indexOf('</header>'));
  assert.equal((body.match(/<p>/g) ?? []).length, 1);
  assert.ok(body.includes(`<p>${paragraphs.join(' ')}</p>`));
  // Heading and eyebrow unchanged.
  assert.ok(html.includes(section.settings.heading ?? '__missing__'));
  assert.ok(html.includes(section.settings.eyebrow ?? '__missing__'));
});
