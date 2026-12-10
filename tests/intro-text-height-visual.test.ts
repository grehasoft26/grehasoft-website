// Frontend Development, Server & Cloud Solutions and Workflow Automation intro visuals sized to the copy column.
// Run: npx tsx --test tests/intro-text-height-visual.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import MediaFeatures from '../components/service-sections/sections/MediaFeatures';
import { parseServiceSectionsJson } from '../lib/service-sections/adapters';
import type { MediaFeaturesSection } from '../lib/service-sections/types';

const load = (page: string, id: string) => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), `wordpress/content/${page}-service-sections-import.json`), 'utf8');
  const section = parseServiceSectionsJson(raw).sections.find((s) => s.settings.id === id) as MediaFeaturesSection;
  assert.ok(section, `${page} ${id}`);
  return section;
};
// next/image cannot render in the Node test runner, so swap the WordPress image for an inline illustration.
const render = (s: MediaFeaturesSection) =>
  renderToStaticMarkup(
    React.createElement(MediaFeatures, {
      section: { ...s, visual: { kind: 'illustration', name: 'website-workspace', label: 'Visual' } } as MediaFeaturesSection,
      headingId: 'h',
    }),
  );

const SCOPED = [
  ['frontend-development', 'frontend-intro'],
  ['server-cloud-solutions', 'cloud-intro'],
  ['workflow-automation', 'workflow-intro'],
  ['crm-software-development', 'crm-intro'],
] as const;

for (const [page, id] of SCOPED) {
  test(`${id}: visual card stretches to the copy column and fits the whole image`, () => {
    const section = load(page, id);
    assert.equal(section.variant, 'visual-right');
    const html = render(section);
    assert.ok(html.includes('grid gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start lg:items-stretch'));
    assert.ok(html.includes('class="lg:absolute lg:inset-0 lg:flex lg:justify-end"'));
    assert.ok(html.includes('lg:h-full lg:max-w-full lg:p-6 xl:p-7'));
    assert.ok(html.includes('lg:!h-full lg:!w-auto lg:max-w-full !object-contain'));
    assert.ok(!html.includes('lg:sticky lg:top-28 lg:self-start'));
  });
}

test('other visual-right intros keep the sticky full-width visual card', () => {
  for (const [page, id] of [['inventory-management-software', 'inventory-intro'], ['erp-software-development', 'erp-intro']] as const) {
    const html = render(load(page, id));
    assert.ok(html.includes('lg:sticky lg:top-28 lg:self-start'), id);
    assert.ok(html.includes('grid gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14 items-start"'), id);
    assert.ok(!html.includes('lg:absolute lg:inset-0'), id);
    assert.ok(!html.includes('!object-contain'), id);
  }
});
