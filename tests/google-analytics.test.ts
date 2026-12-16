// GA4 analytics tests. Run: npx tsx --test tests/google-analytics.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildGaInitScript,
  buildGtagScriptUrl,
  buildPagePath,
  normalizeGaMeasurementId,
  resolveNextTrackedPageView,
} from '../lib/analytics';

const ROOT = path.resolve(import.meta.dirname, '..');

test('normalizeGaMeasurementId accepts valid GA4 IDs and rejects empty or GTM IDs', () => {
  assert.equal(normalizeGaMeasurementId('G-6YSQ6LWMXJ'), 'G-6YSQ6LWMXJ');
  assert.equal(normalizeGaMeasurementId('  g-6ysq6lwmxj  '), 'G-6YSQ6LWMXJ');

  for (const invalid of [undefined, null, '', '   ', 'GTM-XXXXXXX', 'GTM-12345', 'UA-12345-1', 'G-']) {
    assert.equal(normalizeGaMeasurementId(invalid), null, String(invalid));
  }
});

test('buildGtagScriptUrl and buildGaInitScript generate single GA4 config without GTM', () => {
  const gaId = 'G-6YSQ6LWMXJ';
  assert.equal(
    buildGtagScriptUrl(gaId),
    'https://www.googletagmanager.com/gtag/js?id=G-6YSQ6LWMXJ',
  );

  const script = buildGaInitScript(gaId);
  assert.match(script, /window\.dataLayer = window\.dataLayer \|\| \[\];/);
  assert.match(script, /window\.gtag\('js', new Date\(\)\);/);
  assert.match(script, /window\.gtag\('config', "G-6YSQ6LWMXJ"\);/);
  assert.doesNotMatch(script, /GTM-/);
  assert.doesNotMatch(script, /gtm\.js/);
  assert.doesNotMatch(script, /send_page_view\s*:\s*false/);
});

test('buildPagePath normalizes pathname and query strings', () => {
  assert.equal(buildPagePath('', ''), '/');
  assert.equal(buildPagePath('/services', ''), '/services');
  assert.equal(buildPagePath('/blogs', 'page=2'), '/blogs?page=2');
  assert.equal(buildPagePath('/blogs', '?category=seo'), '/blogs?category=seo');
});

test('resolveNextTrackedPageView skips initial mount and duplicates, and tracks route/query changes', () => {
  // Initial load: skipped because gtag('config') sends the first pageview once.
  const initial = resolveNextTrackedPageView(null, '/', '');
  assert.deepEqual(initial, { nextPath: '/', shouldSend: false });

  // Strict-mode re-run or same-URL click: skipped.
  const sameUrl = resolveNextTrackedPageView(initial.nextPath, '/', '');
  assert.deepEqual(sameUrl, { nextPath: '/', shouldSend: false });

  // Client-side navigation via next/link to another route: sent once.
  const nav1 = resolveNextTrackedPageView(sameUrl.nextPath, '/services', '');
  assert.deepEqual(nav1, { nextPath: '/services', shouldSend: true });

  // Same route with query parameter added: sent once.
  const query1 = resolveNextTrackedPageView(nav1.nextPath, '/services', 'tab=web');
  assert.deepEqual(query1, { nextPath: '/services?tab=web', shouldSend: true });

  // Query parameter changed: sent once.
  const query2 = resolveNextTrackedPageView(query1.nextPath, '/services', 'tab=seo');
  assert.deepEqual(query2, { nextPath: '/services?tab=seo', shouldSend: true });

  // Query parameter unchanged: skipped.
  const querySame = resolveNextTrackedPageView(query2.nextPath, '/services', 'tab=seo');
  assert.deepEqual(querySame, { nextPath: '/services?tab=seo', shouldSend: false });

  // Query parameter cleared back to base route: sent once.
  const queryCleared = resolveNextTrackedPageView(querySame.nextPath, '/services', '');
  assert.deepEqual(queryCleared, { nextPath: '/services', shouldSend: true });
});

test('RootLayout, GoogleAnalytics, and .env.example follow single-env GA4 wiring', () => {
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'app/layout.tsx'), 'utf8');
  const gaSrc = fs.readFileSync(path.join(ROOT, 'components/analytics/GoogleAnalytics.tsx'), 'utf8');
  const trackerSrc = fs.readFileSync(
    path.join(ROOT, 'components/analytics/GaPageViewTracker.tsx'),
    'utf8',
  );
  const envExampleSrc = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');

  const layoutMatches = layoutSrc.match(/<GoogleAnalytics\b/g) ?? [];
  assert.equal(layoutMatches.length, 1);
  assert.match(layoutSrc, /<GoogleAnalytics\s+measurementId=\{process\.env\.NEXT_PUBLIC_GA_ID\}\s*\/>/);
  assert.doesNotMatch(layoutSrc, /G-6YSQ6LWMXJ/);
  assert.doesNotMatch(layoutSrc, /GTM-|gtm\.js|ns\.html/);

  assert.match(gaSrc, /import Script from 'next\/script'/);
  assert.match(gaSrc, /strategy="afterInteractive"/);
  assert.match(gaSrc, /<Suspense fallback=\{null\}>/);
  assert.doesNotMatch(gaSrc, /G-6YSQ6LWMXJ/);

  assert.match(trackerSrc, /'use client'/);
  assert.match(trackerSrc, /usePathname/);
  assert.match(trackerSrc, /useSearchParams/);
  assert.doesNotMatch(trackerSrc, /G-6YSQ6LWMXJ/);

  assert.match(envExampleSrc, /^NEXT_PUBLIC_GA_ID=G-6YSQ6LWMXJ$/m);
});
