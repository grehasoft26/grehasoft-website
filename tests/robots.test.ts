import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRobotsPolicy } from '../lib/robots';

const allowPolicy = {
  rules: { userAgent: '*', allow: '/' },
  sitemap: 'https://grehasoft.com/sitemap.xml',
};

const disallowPolicy = {
  rules: { userAgent: '*', disallow: '/' },
};

test('production apex and www hosts allow crawling and reference the Next.js sitemap', () => {
  assert.deepEqual(getRobotsPolicy('grehasoft.com'), allowPolicy);
  assert.deepEqual(getRobotsPolicy('www.grehasoft.com:443'), allowPolicy);
});

test('local, staging, missing and unrecognized hosts disallow crawling', () => {
  for (const host of [
    'localhost:3000',
    '127.0.0.1:3000',
    '192.168.1.20:3000',
    'aquamarine-herring-959948.hostingersite.com',
    'preview.grehasoft.dev',
    null,
  ]) {
    assert.deepEqual(getRobotsPolicy(host), disallowPolicy, String(host));
  }
});

test('production crawl policy is independent of SEO_INDEXING', () => {
  const original = process.env.SEO_INDEXING;
  try {
    process.env.SEO_INDEXING = 'off';
    assert.deepEqual(getRobotsPolicy('grehasoft.com'), allowPolicy);
  } finally {
    if (original === undefined) {
      delete process.env.SEO_INDEXING;
    } else {
      process.env.SEO_INDEXING = original;
    }
  }
});

test('malformed or userinfo-bearing host headers fail closed', () => {
  assert.deepEqual(getRobotsPolicy('grehasoft.com/path'), disallowPolicy);
  assert.deepEqual(getRobotsPolicy('grehasoft.com@preview.example'), disallowPolicy);
});
