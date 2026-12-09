// Eyebrow fallback badges. Run: npx tsx --test tests/eyebrow-fallbacks.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sectionEyebrow } from '../components/service-sections/eyebrowFallbacks';

test('the two Twitter sections without a WordPress eyebrow get their badge text', () => {
  assert.equal(sectionEyebrow({ id: 'twitter-intro' }), 'GREHASOFT EXPERTISE');
  assert.equal(sectionEyebrow({ id: 'twitter-audience-strategy', eyebrow: '' }), 'OUR STRATEGIC APPROACH');
});

test('a WordPress eyebrow always wins, and other sections are unaffected', () => {
  assert.equal(sectionEyebrow({ id: 'twitter-intro', eyebrow: 'FROM WORDPRESS' }), 'FROM WORDPRESS');
  assert.equal(sectionEyebrow({ id: 'twitter-services', eyebrow: 'OUR SERVICES' }), 'OUR SERVICES');
  assert.equal(sectionEyebrow({ id: 'twitter-services' }), undefined);
  assert.equal(sectionEyebrow({ id: 'seo-intro' }), undefined);
  assert.equal(sectionEyebrow({}), undefined);
});

test('IntroSplit and the CardGrid branch rendering twitter-audience-strategy use the fallback', () => {
  const intro = fs.readFileSync('components/service-sections/sections/IntroSplit.tsx', 'utf8');
  const cards = fs.readFileSync('components/service-sections/sections/CardGrid.tsx', 'utf8');
  assert.equal((intro.match(/<Eyebrow tone=\{tone\}>\{sectionEyebrow\(settings\)\}<\/Eyebrow>/g) || []).length, 2);
  assert.equal((cards.match(/\{sectionEyebrow\(settings\)\}/g) || []).length, 1);
});
