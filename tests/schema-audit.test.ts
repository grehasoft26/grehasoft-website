// Schema audit check tests. Run: npx tsx --test tests/schema-audit.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditPage } from '../scripts/schema-audit/checks.mjs';
import { serializeJsonLd, sitewideJsonLd } from '../lib/schema';

const URL = 'https://grehasoft.com/seo';
const script = (data: unknown) => `<script type="application/ld+json">${serializeJsonLd(data)}</script>`;
const page = (blocks: unknown[], body = '', canonical = URL) =>
  `<html><head><link rel="canonical" href="${canonical}"/><meta name="robots" content="noindex, nofollow"/></head><body>${[sitewideJsonLd(), ...blocks].map(script).join('')}${body}</body></html>`;
const audit = (html: string) => auditPage({ path: '/seo', status: 200, html }) as { errors: { check: string; message: string }[]; warnings: { check: string }[] };
const checks = (html: string) => audit(html).errors.map((e) => e.check);
const faqHtml = (qs: [string, string][]) =>
  qs.map(([q, a]) => `<h3><button aria-expanded="false">${q}</button></h3><div role="region"><p>${a}</p></div>`).join('');
const faqPage = (qs: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: qs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

test('a clean page passes', () => {
  const qs: [string, string][] = [['What is SEO?', 'Search engine optimisation.']];
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://grehasoft.com/' },
    { '@type': 'ListItem', position: 2, name: 'SEO', item: URL },
  ] };
  const result = audit(page([faqPage(qs), crumbs], faqHtml(qs)));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test('invalid JSON, missing sitewide entities and non-200 pages are errors', () => {
  assert.ok(checks(page([]).replace('</body>', '<script type="application/ld+json">{"@type":</script></body>')).includes('json'));
  const noSitewide = '<link rel="canonical" href="https://grehasoft.com/seo"/>';
  assert.equal(checks(noSitewide).filter((c) => c === 'sitewide').length, 3);
  assert.deepEqual(checks(page([sitewideJsonLd()])).filter((c) => c === 'sitewide').length, 3, 'defined twice');
  assert.deepEqual(auditPage({ path: '/x', status: 404, html: '' }).errors.map((e: { check: string }) => e.check), ['status']);
});

test('unresolved references and conflicting values are errors', () => {
  assert.ok(checks(page([{ '@context': 'https://schema.org', '@type': 'Service', mainEntityOfPage: { '@id': URL } }])).includes('reference'));
  assert.ok(checks(page([{ '@context': 'https://schema.org', '@type': 'Organization', '@id': 'https://grehasoft.com/#organization', name: 'Other' }])).includes('conflict'));
});

test('FAQ schema must match the visible FAQs', () => {
  const qs: [string, string][] = [['Is the first question visible?', 'Answer one.'], ['Is the second question visible?', 'Answer two.']];
  assert.ok(checks(page([], faqHtml(qs))).includes('faq'), 'visible FAQs without FAQPage');
  assert.ok(checks(page([faqPage([qs[0]])], faqHtml(qs))).includes('faq'), 'visible question missing from schema');
  assert.ok(checks(page([faqPage([...qs, ['Is the third question visible?', 'Answer three.']])], faqHtml(qs))).includes('faq'), 'schema question not visible');
  assert.ok(checks(page([faqPage(qs), faqPage(qs)], faqHtml(qs))).includes('faq'), 'two FAQPages');
  const hidden = audit(page([faqPage(qs)], qs.map(([q]) => `<button aria-expanded="false">${q}</button>`).join('')));
  assert.deepEqual(hidden.errors, []);
  assert.deepEqual(hidden.warnings.map((w) => w.check), ['faq-answer'], 'collapsed answers are a warning only');
});

test('breadcrumbs: one list, sequential, descriptive names', () => {
  const list = (names: string[], positions = names.map((_, i) => i + 1)) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: names.map((name, i) => ({ '@type': 'ListItem', position: positions[i], name, item: i === names.length - 1 ? URL : 'https://grehasoft.com/' })),
  });
  assert.ok(checks(page([list(['Home', 'Details'])])).includes('breadcrumb'));
  assert.ok(checks(page([list(['Home', 'SEO'], [1, 3])])).includes('breadcrumb'));
  assert.ok(checks(page([list(['Home', 'SEO']), list(['Home', 'SEO'])])).includes('breadcrumb'));
  assert.deepEqual(checks(page([list(['Home', 'SEO'])])), []);
});

test('articles need a headline and date (image and logo are warnings); schema URLs stay on production hosts', () => {
  const post = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: 'H', datePublished: '2024-01-01T00:00:00Z', publisher: { '@type': 'Organization', name: 'Grehasoft' } };
  const result = audit(page([post]));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings.map((w) => w.check), ['article-image', 'article-logo'], 'image and logo are recommended');
  const { headline: _h, ...noHeadline } = post;
  assert.ok(checks(page([noHeadline])).includes('article'));
  const ok = { ...post, image: 'https://cms.grehasoft.com/a.jpg', publisher: { '@id': 'https://grehasoft.com/#organization' } };
  assert.deepEqual(checks(page([ok])), []);
  assert.ok(checks(page([{ '@context': 'https://schema.org', '@type': 'WebPage', url: 'https://example.hostingersite.com/x' }])).includes('url'));
  assert.ok(checks(page([], '', 'https://cms.grehasoft.com/seo')).includes('canonical'));
});

test('a visible question with a label inside its button (e.g. "Q 1") still matches the schema question', () => {
  const qs: [string, string][] = [['What does Grehasoft do?', 'IT and digital services.']];
  const body = `<button aria-expanded="true"><span>Q 1</span> What does Grehasoft do?</button><p>IT and digital services.</p>`;
  assert.deepEqual(audit(page([faqPage(qs)], body)).errors, []);
});

test('the BreadcrumbList must match the visible <nav aria-label="Breadcrumb"> trail', () => {
  const nav = '<nav aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><svg><path/></svg><a href="/services">Services</a></li><li><svg></svg><span aria-current="page">SEO</span></li></ol></nav>';
  const list = (names: string[]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: names.map((name, i) => ({ '@type': 'ListItem', position: i + 1, name, item: i === names.length - 1 ? URL : `https://grehasoft.com/${i ? 'services' : ''}` })),
  });
  assert.deepEqual(checks(page([list(['Home', 'Services', 'SEO'])], nav)), []);
  assert.ok(audit(page([list(['Home', 'SEO'])], nav)).errors.some((e) => /differs from the visible breadcrumb/.test(e.message)));
  assert.ok(audit(page([], nav)).errors.some((e) => /has no BreadcrumbList/.test(e.message)));
});

test('nested BreadcrumbList objects and duplicate WebPage nodes for one URL are flagged as errors', () => {
  const nestedWebPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${URL}#webpage`,
    url: URL,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://grehasoft.com/' },
        { '@type': 'ListItem', position: 2, name: 'SEO', item: URL },
      ],
    },
  };
  assert.ok(audit(page([nestedWebPage])).errors.some((e) => e.check === 'breadcrumb' && /nested BreadcrumbList/.test(e.message)));

  const dupA = { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${URL}#webpage-a`, url: URL };
  const dupB = { '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${URL}#webpage-b`, url: URL };
  assert.ok(checks(page([dupA, dupB])).includes('webpage'));

  const svcA = { '@context': 'https://schema.org', '@type': 'Service', '@id': `${URL}#service-a`, url: URL, name: 'SEO Services' };
  const svcB = { '@context': 'https://schema.org', '@type': 'Service', '@id': `${URL}#service-b`, url: URL, name: 'SEO Services' };
  assert.ok(checks(page([svcA, svcB])).includes('service'));
});
