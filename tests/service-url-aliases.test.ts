// Service URLs follow the WordPress slug: alternative URLs map to it. Run: npx tsx --test tests/service-url-aliases.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SERVICE_URL_ALIASES, rewriteServiceUrlAliases, servicePath, toInternalHref } from '../lib/internal-href';

const FINAL = { '/api-development-integration': '/api-integration', '/business-card-design': '/visiting-card-letter-head', '/software-web-apps': '/software-programming' };

test('alias map: the three alternative URLs point at the WordPress-slug URLs', () => {
  assert.deepEqual(SERVICE_URL_ALIASES, FINAL);
});

test('servicePath uses the WordPress-slug URL even when custom_slug is an alternative', () => {
  assert.equal(servicePath('', '/api-development-integration', 'api-integration'), '/api-integration');
  assert.equal(servicePath('', '/business-card-design', 'visiting-card-letter-head'), '/visiting-card-letter-head');
  assert.equal(servicePath('', '/software-programming', 'software-programming'), '/software-programming');
  assert.equal(servicePath('', '/software-web-apps', 'software-programming'), '/software-programming');
  // Other services are unchanged.
  assert.equal(servicePath('', '/seo', 'seo'), '/seo');
  assert.equal(servicePath('', '/website-design/', 'website-design'), '/website-design');
});

test('CMS links to alternative URLs are normalised; others untouched', () => {
  assert.equal(toInternalHref('/api-development-integration'), '/api-integration');
  assert.equal(toInternalHref('https://grehasoft.com/business-card-design/'), '/visiting-card-letter-head');
  assert.equal(toInternalHref('/software-web-apps#faq'), '/software-programming#faq');
  assert.equal(toInternalHref('/software-web-apps1'), '/software-programming');
  assert.equal(toInternalHref('/seo'), '/seo');
});

test('schema_json URLs are rewritten to the WordPress-slug URL (whole segments only)', () => {
  const raw = JSON.stringify({ '@id': 'https://grehasoft.com/api-development-integration/#service', url: 'https://grehasoft.com/api-development-integration', other: 'https://grehasoft.com/software-web-apps', keep: 'https://grehasoft.com/software-web-apps1', ext: 'https://example.com/business-card-design' });
  const out = JSON.parse(rewriteServiceUrlAliases(raw));
  assert.equal(out['@id'], 'https://grehasoft.com/api-integration/#service');
  assert.equal(out.url, 'https://grehasoft.com/api-integration');
  assert.equal(out.other, 'https://grehasoft.com/software-programming');
  assert.equal(out.keep, 'https://grehasoft.com/software-web-apps1');
  assert.equal(out.ext, 'https://example.com/business-card-design');
  assert.equal(rewriteServiceUrlAliases(null), null);
});

test('next.config.js redirects each alternative URL straight to its final URL; no redirect targets an alternative URL', () => {
  const cfg = fs.readFileSync(path.resolve(process.cwd(), 'next.config.js'), 'utf8');
  for (const [from, to] of Object.entries(FINAL)) {
    assert.ok(cfg.includes(`{ source: '${from}', destination: '${to}', permanent: true }`), from);
    assert.ok(!cfg.includes(`destination: '${from}'`), `no redirect ends on ${from}`);
  }
});
