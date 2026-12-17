// Regression tests for legacy blog redirects. Run: npx tsx --test tests/blog-redirects.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.js';
import { toInternalHref } from '../lib/internal-href';

const OLD_BLOG_PATH =
  '/blogs/app/a-real-entrepreneur-is-somebody-who-has-no-safety-net-underneath-them';
const OLD_ROOT_PATH =
  '/app/a-real-entrepreneur-is-somebody-who-has-no-safety-net-underneath-them';
const NEW_BLOG_PATH = '/blogs/news/how-to-choose-an-it-company-in-kochi';

const OTHER_FIVE_LEGACY_SLUGS = [
  '/blogs/app/success-is-the-sum-of-small-efforts-repeated-day-in-and-day-out',
  '/blogs/app/779-2',
  '/blogs/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him-2',
  '/blogs/app/opportunities-dont-happen-you-create-them',
  '/blogs/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him',
];

test('next.config.js redirects both /blogs/app/* and /app/* legacy paths cleanly in a single hop', async () => {
  const rules = await nextConfig.redirects();

  const blogRuleIndex = rules.findIndex((r) => r.source === OLD_BLOG_PATH);
  const rootRuleIndex = rules.findIndex((r) => r.source === OLD_ROOT_PATH);
  const genericAppIndex = rules.findIndex((r) => r.source === '/app/:slug');

  assert.notEqual(blogRuleIndex, -1, 'Expected exact /blogs/app/* redirect rule');
  assert.notEqual(rootRuleIndex, -1, 'Expected exact /app/* redirect rule');
  assert.notEqual(genericAppIndex, -1, 'Expected generic /app/:slug wildcard rule');

  assert.equal(rules[blogRuleIndex].destination, NEW_BLOG_PATH);
  assert.equal(rules[blogRuleIndex].permanent, true);

  assert.equal(rules[rootRuleIndex].destination, NEW_BLOG_PATH);
  assert.equal(rules[rootRuleIndex].permanent, true);

  // Exact /app/<slug> rule must appear before /app/:slug to avoid a 2-hop chain through /blogs/app/<slug>.
  assert.ok(
    rootRuleIndex < genericAppIndex,
    'Root legacy /app/* rule must precede generic /app/:slug wildcard',
  );

  // Single-hop / loop check: destination must not match any redirect source (ignoring host-only www rule).
  const pathOnlyRules = rules.filter((r) => !r.has && r.source !== '/:path*');
  for (const r of pathOnlyRules) {
    assert.notEqual(r.source, NEW_BLOG_PATH, 'Destination must not be redirected further');
    assert.notEqual(r.destination, OLD_BLOG_PATH, 'No redirect may target retired blog URL');
  }

  // The remaining five legacy blog URLs remain untouched until their replacements are published.
  for (const pendingUrl of OTHER_FIVE_LEGACY_SLUGS) {
    assert.equal(
      rules.some((r) => r.source === pendingUrl),
      false,
      `Unpublished replacement URL must not redirect yet: ${pendingUrl}`,
    );
  }
});

test('toInternalHref normalizes legacy blog URLs and preserves query strings and hashes', () => {
  assert.equal(toInternalHref(OLD_BLOG_PATH), NEW_BLOG_PATH);
  assert.equal(toInternalHref(`${OLD_BLOG_PATH}/`), NEW_BLOG_PATH);
  assert.equal(
    toInternalHref(`${OLD_BLOG_PATH}?utm_source=google&utm_medium=cpc#checklist`),
    `${NEW_BLOG_PATH}?utm_source=google&utm_medium=cpc#checklist`,
  );
  assert.equal(
    toInternalHref(`https://grehasoft.com${OLD_BLOG_PATH}/?ref=newsletter`),
    `${NEW_BLOG_PATH}?ref=newsletter`,
  );
  assert.equal(
    toInternalHref(`https://www.grehasoft.com${OLD_BLOG_PATH}`),
    NEW_BLOG_PATH,
  );
});
