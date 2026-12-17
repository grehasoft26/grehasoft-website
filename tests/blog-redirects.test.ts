// Regression tests for legacy blog redirects. Run: npx tsx --test tests/blog-redirects.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.js';
import { toInternalHref } from '../lib/internal-href';

const ACTIVE_BLOG_REDIRECTS = [
  {
    oldBlogPath:
      '/blogs/app/a-real-entrepreneur-is-somebody-who-has-no-safety-net-underneath-them',
    oldRootPath:
      '/app/a-real-entrepreneur-is-somebody-who-has-no-safety-net-underneath-them',
    newBlogPath: '/blogs/news/how-to-choose-an-it-company-in-kochi',
  },
  {
    oldBlogPath:
      '/blogs/app/success-is-the-sum-of-small-efforts-repeated-day-in-and-day-out',
    oldRootPath:
      '/app/success-is-the-sum-of-small-efforts-repeated-day-in-and-day-out',
    newBlogPath:
      '/blogs/website-development/website-development-cost-in-kerala',
  },
  {
    oldBlogPath: '/blogs/app/779-2',
    oldRootPath: '/app/779-2',
    newBlogPath: '/blogs/seo/what-does-a-complete-seo-strategy-include',
  },
  {
    oldBlogPath:
      '/blogs/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him-2',
    oldRootPath:
      '/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him-2',
    newBlogPath: '/blogs/app/how-to-plan-a-mobile-app',
  },
  {
    oldBlogPath: '/blogs/app/opportunities-dont-happen-you-create-them',
    oldRootPath: '/app/opportunities-dont-happen-you-create-them',
    newBlogPath: '/blogs/seo/lead-generation-strategy-for-kerala-businesses',
  },
  {
    oldBlogPath:
      '/blogs/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him',
    oldRootPath:
      '/app/a-successful-man-is-one-who-can-lay-a-firm-foundation-with-the-bricks-others-have-thrown-at-him',
    newBlogPath: '/blogs/logo-design/brand-identity-vs-logo-design',
  },
] as const;

const REMAINING_LEGACY_SLUGS: readonly string[] = [];

test('next.config.js redirects active legacy /blogs/app/* and /app/* paths cleanly in a single hop', async () => {
  const rules = await nextConfig.redirects();
  const genericAppIndex = rules.findIndex((r) => r.source === '/app/:slug');
  const genericCategoryIndex = rules.findIndex((r) => r.source === '/website-design/:slug');

  assert.notEqual(genericAppIndex, -1, 'Expected generic /app/:slug wildcard rule');
  assert.notEqual(genericCategoryIndex, -1, 'Expected generic category wildcard rule');

  const pathOnlyRules = rules.filter((r) => !r.has && r.source !== '/:path*');

  for (const mapping of ACTIVE_BLOG_REDIRECTS) {
    const blogRuleIndex = rules.findIndex((r) => r.source === mapping.oldBlogPath);
    const rootRuleIndex = rules.findIndex((r) => r.source === mapping.oldRootPath);

    assert.notEqual(blogRuleIndex, -1, `Expected exact redirect for ${mapping.oldBlogPath}`);
    assert.notEqual(rootRuleIndex, -1, `Expected exact redirect for ${mapping.oldRootPath}`);

    assert.equal(rules[blogRuleIndex].destination, mapping.newBlogPath);
    assert.equal(rules[blogRuleIndex].permanent, true);

    assert.equal(rules[rootRuleIndex].destination, mapping.newBlogPath);
    assert.equal(rules[rootRuleIndex].permanent, true);

    // Must precede category wildcards and generic /app/:slug to guarantee single-hop redirects.
    assert.ok(
      blogRuleIndex < genericCategoryIndex && blogRuleIndex < genericAppIndex,
      `Exact /blogs/app/* rule must precede wildcard rules: ${mapping.oldBlogPath}`,
    );
    assert.ok(
      rootRuleIndex < genericCategoryIndex && rootRuleIndex < genericAppIndex,
      `Exact /app/* rule must precede wildcard rules: ${mapping.oldRootPath}`,
    );

    // Loop / chain protection.
    for (const r of pathOnlyRules) {
      assert.notEqual(
        r.source,
        mapping.newBlogPath,
        `Destination must not be redirected further: ${mapping.newBlogPath}`,
      );
      assert.notEqual(
        r.destination,
        mapping.oldBlogPath,
        `No redirect may target retired blog URL: ${mapping.oldBlogPath}`,
      );
    }
  }

  // Remaining legacy blog URLs stay untouched until their replacements are published.
  assert.equal(
    rules.filter((r) => r.source.startsWith('/blogs/app/')).length,
    ACTIVE_BLOG_REDIRECTS.length,
    'Only approved legacy /blogs/app/* URLs may be redirected',
  );
  for (const pendingUrl of REMAINING_LEGACY_SLUGS) {
    assert.equal(
      rules.some((r) => r.source === pendingUrl),
      false,
      `Unpublished replacement URL must not redirect yet: ${pendingUrl}`,
    );
  }
});

test('toInternalHref normalizes active legacy blog URLs and preserves query strings and hashes', () => {
  for (const mapping of ACTIVE_BLOG_REDIRECTS) {
    assert.equal(toInternalHref(mapping.oldBlogPath), mapping.newBlogPath);
    assert.equal(toInternalHref(`${mapping.oldBlogPath}/`), mapping.newBlogPath);
    assert.equal(
      toInternalHref(`${mapping.oldBlogPath}?utm_source=google&utm_medium=cpc#checklist`),
      `${mapping.newBlogPath}?utm_source=google&utm_medium=cpc#checklist`,
    );
    assert.equal(
      toInternalHref(`https://grehasoft.com${mapping.oldBlogPath}/?ref=newsletter`),
      `${mapping.newBlogPath}?ref=newsletter`,
    );
    assert.equal(
      toInternalHref(`https://www.grehasoft.com${mapping.oldBlogPath}`),
      mapping.newBlogPath,
    );
  }
});
