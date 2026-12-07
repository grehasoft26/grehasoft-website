// Shared JSON-LD utility tests. Run: npx tsx --test tests/schema.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCAL_BUSINESS_ID,
  ORGANIZATION_ID,
  WEBSITE_ID,
  faqItemsFromLegacyAcf,
  faqItemsFromSections,
  faqPageJsonLd,
  graphNodes,
  legacyFaqSectionItems,
  localBusinessNode,
  parseJsonLd,
  prepareAcfJsonLd,
  reconcileSitewideEntities,
  serializeJsonLd,
  sitewideJsonLd,
  withVisibleFaqs,
} from '../lib/schema';
import { serializeJsonLd as seoSerializeJsonLd } from '../lib/seo';
import { HOME_FAQS } from '../lib/content/home-faqs';
import type { ServiceSection } from '../lib/service-sections/types';
import { buildAiMarketingJsonLd } from '../lib/ai-marketing-schema';
import { buildLeadGenerationJsonLd } from '../lib/lead-generation-schema';
import { buildGoogleBusinessProfileJsonLd } from '../lib/google-business-profile-schema';
import { aiMarketingContent } from '../lib/content/ai-marketing';
import { leadGenerationContent } from '../lib/content/lead-generation';
import { googleBusinessProfileContent } from '../lib/content/google-business-profile';

const PAGE = 'https://grehasoft.com/seo';
const silence = <T>(fn: () => T): T => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    return fn();
  } finally {
    console.warn = warn;
  }
};

/* ---------------------------------- parse / serialize ---------------------------------- */

test('parseJsonLd returns null for null, empty, malformed and non-schema values', () => {
  silence(() => {
    for (const value of [null, undefined, '', '   ', false, '{"@type":', '<script>{}</script>', '{}', '[]', '"text"', '42', 42, '[1,2]']) {
      assert.equal(parseJsonLd(value, 'test'), null, `expected null for ${JSON.stringify(value)}`);
    }
  });
});

test('parseJsonLd keeps every property of a valid object, @graph container or array', () => {
  const graph = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: 'A', x: { y: [1, 2] } }] };
  assert.deepEqual(parseJsonLd(JSON.stringify(graph)), graph);
  assert.deepEqual(parseJsonLd(`﻿  ${JSON.stringify(graph)}  `), graph);
  assert.deepEqual(parseJsonLd([{ '@type': 'A' }, { '@type': 'B' }]), [{ '@type': 'A' }, { '@type': 'B' }]);
  const source = { '@type': 'Thing', nested: { a: 1 } };
  const parsed = parseJsonLd(source) as Record<string, any>;
  parsed.nested.a = 2;
  assert.equal(source.nested.a, 1, 'objects are copied, never mutated');
});

test('serializeJsonLd cannot close the script tag and round-trips to the same value', () => {
  const data = { '@type': 'Thing', name: '</script><script>alert(1)</script> & <!-- \u2028\u2029' };
  const json = serializeJsonLd(data);
  assert.ok(!/[<>&\u2028\u2029]/.test(json));
  assert.deepEqual(JSON.parse(json), data);
  assert.equal(seoSerializeJsonLd, serializeJsonLd, 'lib/seo re-exports the same serializer');
});

/* ---------------------------------- sitewide entities ---------------------------------- */

test('sitewide graph defines Organization, LocalBusiness and WebSite once with stable ids', () => {
  const nodes = graphNodes(sitewideJsonLd());
  assert.deepEqual(nodes.map((n) => [n['@type'], n['@id']]), [
    ['Organization', 'https://grehasoft.com/#organization'],
    ['LocalBusiness', 'https://grehasoft.com/#localbusiness'],
    ['WebSite', 'https://grehasoft.com/#website'],
  ]);
  assert.deepEqual(nodes[1].parentOrganization, { '@id': ORGANIZATION_ID });
  assert.deepEqual(nodes[2].publisher, { '@id': ORGANIZATION_ID });
});

test('a page redefinition of the LocalBusiness keeps only what the sitewide node does not say', () => {
  const { parentOrganization: _p, ...stored } = localBusinessNode();
  const catalog = { '@type': 'OfferCatalog', name: 'Grehasoft IT Services' };
  const doc = { '@context': 'https://schema.org', ...stored, hasOfferCatalog: catalog };
  assert.deepEqual(reconcileSitewideEntities(doc), {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': LOCAL_BUSINESS_ID,
    hasOfferCatalog: catalog,
  });
  // An exact copy is removed; a different value is kept (and logged), never dropped.
  assert.equal(reconcileSitewideEntities({ '@context': 'https://schema.org', ...stored }), null);
  const changed = silence(() => reconcileSitewideEntities({ ...stored, telephone: '+91-0000000000' })) as Record<string, unknown>;
  assert.equal(changed.telephone, '+91-0000000000');
});

test('a node extending a sitewide entity takes its type, so the merged entity has one type', () => {
  const doc = { '@context': 'https://schema.org', '@type': 'Organization', '@id': LOCAL_BUSINESS_ID, award: ['Best IT Company'] };
  assert.deepEqual(reconcileSitewideEntities(doc), { '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': LOCAL_BUSINESS_ID, award: ['Best IT Company'] });
});

test('references are kept, nested copies become references, and legacy organization ids are rewritten', () => {
  const doc = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${PAGE}#webpage`, isPartOf: { '@id': WEBSITE_ID } },
      {
        '@type': 'Service',
        provider: { '@type': 'Organization', '@id': 'https://grehasoft.com/#/schema/organization/1', name: 'Grehasoft', url: 'https://grehasoft.com' },
      },
    ],
  };
  const out = reconcileSitewideEntities(doc) as { '@graph': Record<string, any>[] };
  assert.deepEqual(out['@graph'][0], doc['@graph'][0]);
  assert.deepEqual(out['@graph'][1].provider, { '@id': ORGANIZATION_ID });
});

test('prepareAcfJsonLd parses and reconciles; malformed ACF renders nothing', () => {
  assert.equal(silence(() => prepareAcfJsonLd('{"@graph": [', 'test')), null);
  const doc = prepareAcfJsonLd('{"@context":"https://schema.org","@type":"ContactPage","isPartOf":{"@id":"https://grehasoft.com/#website"}}', 'test');
  assert.deepEqual(doc, { '@context': 'https://schema.org', '@type': 'ContactPage', isPartOf: { '@id': WEBSITE_ID } });
});

/* ---------------------------------- FAQ ---------------------------------- */

const faqSection = (items: { question: string; answer: string }[], includeInSchema = true) =>
  ({ layout: 'faq', settings: { background: 'white' }, items, includeInSchema }) as unknown as ServiceSection;

test('faqItemsFromSections returns every rendered FAQ item in order (include_in_schema is not applied), without repeats', () => {
  const sections = [
    { layout: 'rich_text', settings: { background: 'white' } } as unknown as ServiceSection,
    faqSection([{ question: 'Q1?', answer: 'A1' }, { question: ' Q2? ', answer: 'A2 ' }]),
    faqSection([{ question: 'Q3?', answer: 'A3' }], false),
    faqSection([{ question: 'q1?', answer: 'again' }]),
  ];
  assert.deepEqual(faqItemsFromSections(sections), [
    { question: 'Q1?', answer: 'A1' },
    { question: 'Q2?', answer: 'A2' },
    { question: 'Q3?', answer: 'A3' },
  ]);
});

test('legacy FAQ items match FAQSection: 12 pairs, complete pairs only, none without a section title', () => {
  const acf = { digital_marketing: { faq_section: { faq_title: 'FAQ', faq1_question: 'Q1?', faq1_answer: 'A1', faq2_question: 'Q2?', faq12_question: 'Q12?', faq12_answer: 'A12' } } };
  assert.deepEqual(legacyFaqSectionItems(acf), [{ q: 'Q1?', a: 'A1' }, { q: 'Q12?', a: 'A12' }]);
  assert.deepEqual(faqItemsFromLegacyAcf(acf).map((i) => i.question), ['Q1?', 'Q12?']);
  assert.deepEqual(faqItemsFromLegacyAcf({ digital_marketing: { faq_section: { ...acf.digital_marketing.faq_section, faq_title: '' } } }), []);
  assert.deepEqual(faqItemsFromLegacyAcf(null), []);
});

test('faqPageJsonLd mirrors the items and is null without visible FAQs', () => {
  assert.equal(faqPageJsonLd([], PAGE), null);
  assert.deepEqual(faqPageJsonLd([{ question: 'Q?', answer: 'A' }], PAGE), {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${PAGE}#faq`,
    url: PAGE,
    mainEntity: [{ '@type': 'Question', name: 'Q?', acceptedAnswer: { '@type': 'Answer', text: 'A' } }],
  });
});

test('withVisibleFaqs replaces a stale ACF FAQPage in place, keeping its id, and never duplicates it', () => {
  const acf = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${PAGE}#webpage`, hasPart: { '@id': `${PAGE}#faqpage` } },
      { '@type': 'FAQPage', '@id': `${PAGE}#faqpage`, mainEntity: [{ '@type': 'Question', name: 'Old?' }] },
      { '@type': 'FAQPage', mainEntity: [] },
    ],
  };
  const docs = withVisibleFaqs(acf, [{ question: 'New?', answer: 'Yes' }], PAGE);
  assert.equal(docs.length, 1);
  const faqs = graphNodes(docs[0]).filter((n) => n['@type'] === 'FAQPage');
  assert.equal(faqs.length, 1);
  assert.equal(faqs[0]['@id'], `${PAGE}#faqpage`);
  assert.deepEqual((faqs[0].mainEntity as any[]).map((q) => q.name), ['New?']);
  assert.equal((acf['@graph'][1].mainEntity as any[])[0].name, 'Old?', 'input is not mutated');
});

test('withVisibleFaqs adds a FAQPage when the schema has none, removes it without visible FAQs, and leaves unknown pages alone', () => {
  const page = { '@context': 'https://schema.org', '@type': 'WebPage' };
  const added = withVisibleFaqs(page, [{ question: 'Q?', answer: 'A' }], PAGE);
  assert.equal(added.length, 2);
  assert.equal((added[1] as Record<string, unknown>)['@type'], 'FAQPage');

  const onlyFaq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [] };
  assert.deepEqual(silence(() => withVisibleFaqs(onlyFaq, [], PAGE)), []);
  assert.deepEqual(withVisibleFaqs(onlyFaq, undefined, PAGE), [onlyFaq]);
  assert.equal(withVisibleFaqs(null, [{ question: 'Q?', answer: 'A' }], PAGE).length, 1, 'generated FAQPage is the fallback');
  assert.deepEqual(withVisibleFaqs(null, [], PAGE), []);
});

test('homepage FAQ data has the 14 visible questions', () => {
  assert.equal(HOME_FAQS.length, 14);
  assert.equal(faqPageJsonLd(HOME_FAQS, 'https://grehasoft.com/')?.mainEntity instanceof Array, true);
});

/* ---------------------------------- special-page graphs ---------------------------------- */

/** Every `{ "@id" }` reference in the documents resolves to a node with properties (as rendered with the sitewide graph). */
function unresolvedIds(...docs: unknown[]): string[] {
  const objects: Record<string, unknown>[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      objects.push(v as Record<string, unknown>);
      Object.values(v).forEach(walk);
    }
  };
  docs.forEach(walk);
  const defined = new Set(objects.filter((o) => typeof o['@id'] === 'string' && Object.keys(o).some((k) => !['@id', '@type', '@context'].includes(k))).map((o) => o['@id']));
  return [...new Set(objects.map((o) => o['@id']).filter((id): id is string => typeof id === 'string' && !defined.has(id)))];
}

test('special-page graphs define a WebPage and every reference resolves (rendered as the pages render them)', () => {
  const graphs = {
    'ai-marketing': buildAiMarketingJsonLd(aiMarketingContent),
    'lead-generation': buildLeadGenerationJsonLd(leadGenerationContent),
    'google-business-profile': buildGoogleBusinessProfileJsonLd(googleBusinessProfileContent),
  };
  for (const [name, graph] of Object.entries(graphs)) {
    const rendered = reconcileSitewideEntities(graph as never, name);
    assert.deepEqual(unresolvedIds(sitewideJsonLd(), rendered), [], name);
    const page = graphNodes(rendered).find((n) => n['@type'] === 'WebPage');
    assert.ok(page && String(page['@id']).endsWith('#webpage'), `${name} has a WebPage node`);
  }
});
