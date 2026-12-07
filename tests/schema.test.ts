// Shared JSON-LD utility tests. Run: npx tsx --test tests/schema.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LOCAL_BUSINESS_ID,
  ORGANIZATION_ID,
  WEBSITE_ID,
  breadcrumbId,
  faqItemsFromLegacyAcf,
  faqItemsFromSections,
  faqPageJsonLd,
  graphNodes,
  legacyFaqSectionItems,
  localBusinessNode,
  normalizeServiceName,
  normalizeServiceSchemaNames,
  parseJsonLd,
  prepareAcfJsonLd,
  reconcileSitewideEntities,
  referenceNestedBreadcrumbs,
  resolveServiceSchema,
  serializeJsonLd,
  serviceId,
  serviceNode,
  servicePageJsonLd,
  sitewideJsonLd,
  webPageId,
  withVisibleFaqs,
} from '../lib/schema';
import {
  buildPageMetadata,
  readWordPressCanonical,
  resolveServiceCanonicalUrl,
  serializeJsonLd as seoSerializeJsonLd,
} from '../lib/seo';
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
  // An exact copy is removed. A different value (e.g. stale ACF opening hours) is overridden by the sitewide value,
  // with a logged warning, so the merged entity never states two values; page-only properties are still kept.
  assert.equal(reconcileSitewideEntities({ '@context': 'https://schema.org', ...stored }), null);
  const warnings: string[] = [];
  const warn = console.warn;
  console.warn = (m: string) => warnings.push(m);
  let changed: unknown;
  try {
    changed = reconcileSitewideEntities({
      '@context': 'https://schema.org',
      ...stored,
      telephone: '+91-0000000000',
      openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', opens: '09:30', closes: '18:30' }],
      hasOfferCatalog: catalog,
    });
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(changed, { '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': LOCAL_BUSINESS_ID, hasOfferCatalog: catalog });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /openingHoursSpecification/);
  assert.match(warnings[0], /telephone/);
});

test('the sitewide business details carry the confirmed hours, email and X profile', () => {
  const business = localBusinessNode();
  assert.deepEqual(business.openingHoursSpecification, [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '18:00' },
  ]);
  assert.equal(business.email, 'info@grehasoft.com');
  const org = graphNodes(sitewideJsonLd())[0];
  assert.equal(org.email, 'info@grehasoft.com');
  assert.ok((org.sameAs as string[]).includes('https://x.com/grehasoft'));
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

test('referenceNestedBreadcrumbs replaces same-page nested BreadcrumbList with an @id reference and removes other-page nested trails', () => {
  const aboutPageUrl = 'https://grehasoft.com/about-us';
  const aboutAcf = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': 'https://grehasoft.com/about-us/#aboutpage',
    url: aboutPageUrl,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://grehasoft.com/' },
        { '@type': 'ListItem', position: 2, name: 'About Us', item: aboutPageUrl },
      ],
    },
  };
  const aboutOut = silence(() => referenceNestedBreadcrumbs(aboutAcf, aboutPageUrl, 'test-about')) as Record<string, unknown>;
  assert.deepEqual(aboutOut.breadcrumb, { '@id': breadcrumbId(aboutPageUrl) });

  const pmsPageUrl = 'https://grehasoft.com/products/pms';
  const otherPageNode = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: 'https://grehasoft.com/products',
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://grehasoft.com/' },
        { '@type': 'ListItem', position: 2, name: 'Products', item: 'https://grehasoft.com/products' },
      ],
    },
  };
  const otherOut = silence(() => referenceNestedBreadcrumbs(otherPageNode, pmsPageUrl, 'test-pms-other')) as Record<string, unknown>;
  assert.equal('breadcrumb' in otherOut, false);
});

test('services layout emits CollectionPage JSON-LD referencing the /services breadcrumb and WebSite', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'app/services/layout.tsx'), 'utf8');
  assert.ok(src.includes("type: 'CollectionPage'"));
  assert.ok(src.includes("absoluteUrl('/services')"));
  assert.ok(src.includes('breadcrumbId('));
  assert.ok(src.includes('<JsonLd'));
});

test('homepage FAQ component keeps all 14 answers in the server-rendered DOM while preserving collapsed state', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'components/FAQ.tsx'), 'utf8');
  assert.ok(!src.includes('{isExpanded && ('));
  assert.ok(src.includes('grid-rows-[0fr] opacity-0'));
  assert.ok(src.includes('grid-rows-[1fr] opacity-100'));
  assert.ok(src.includes('{faq.answer}'));
});

test('normalizeServiceName strips company/agency keywords and location suffixes while preserving service-specific terms', () => {
  assert.equal(normalizeServiceName('SEO Company in Kochi'), 'SEO Services');
  assert.equal(normalizeServiceName('Website Design Company in Kochi'), 'Website Design Services');
  assert.equal(normalizeServiceName('Android App Development Company in Kochi'), 'Android App Development Services');
  assert.equal(normalizeServiceName('Facebook & Meta Ads Agency in Kochi'), 'Facebook & Meta Ads Services');
  assert.equal(normalizeServiceName('LinkedIn Advertising & B2B Lead Generation Services in Kochi, Kerala'), 'LinkedIn Advertising & B2B Lead Generation Services');
  assert.equal(normalizeServiceName('API Integration Services Company in Kochi'), 'API Integration Services');
  assert.equal(normalizeServiceName('Server & Cloud Solutions Company in Kochi'), 'Server & Cloud Solutions');
  assert.equal(normalizeServiceName('Branding Packages Company in Kochi'), 'Branding Packages');
  assert.equal(normalizeServiceName('Pinterest Marketing Services in Kochi'), 'Pinterest Marketing Services');
  assert.equal(normalizeServiceName('SEO Services'), 'SEO Services');
});

test('prepareAcfJsonLd normalizes top-level Service.name while preserving all other Service properties', () => {
  const raw = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${PAGE}#service`,
        name: 'SEO Company in Kochi',
        serviceType: 'Search Engine Optimization',
        description: 'Result-driven SEO services.',
        provider: { '@id': LOCAL_BUSINESS_ID },
        areaServed: [{ '@type': 'City', name: 'Kochi' }],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'SEO Services',
          itemListElement: [{ '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Technical SEO' } }],
        },
      },
    ],
  });
  const doc = prepareAcfJsonLd(raw, 'test-service-name', PAGE);
  const service = graphNodes(doc).find((n) => n['@type'] === 'Service')!;
  assert.equal(service.name, 'SEO Services');
  assert.equal(service.serviceType, 'Search Engine Optimization');
  assert.equal(service.description, 'Result-driven SEO services.');
  assert.deepEqual(service.provider, { '@id': LOCAL_BUSINESS_ID });
  assert.deepEqual(service.areaServed, [{ '@type': 'City', name: 'Kochi' }]);
  assert.ok(service.hasOfferCatalog);
  assert.equal(normalizeServiceSchemaNames(null), null);
});

test('servicePageJsonLd builds consistent WebPage and Service nodes linked to #localbusiness and #breadcrumb', () => {
  const url = 'https://grehasoft.com/website-design';
  const doc = servicePageJsonLd({
    url,
    name: 'Website Design Services',
    serviceType: 'Website Design',
    description: 'Responsive website design services.',
  });
  const nodes = graphNodes(doc);
  const wp = nodes.find((n) => n['@type'] === 'WebPage')!;
  const svc = nodes.find((n) => n['@type'] === 'Service')!;
  assert.equal(wp['@id'], webPageId(url));
  assert.deepEqual(wp.mainEntity, { '@id': serviceId(url) });
  assert.deepEqual(wp.breadcrumb, { '@id': breadcrumbId(url) });
  assert.equal(svc['@id'], serviceId(url));
  assert.equal(svc.name, 'Website Design Services');
  assert.deepEqual(svc.provider, { '@id': LOCAL_BUSINESS_ID });
  assert.deepEqual(svc.mainEntityOfPage, { '@id': webPageId(url) });
  assert.ok(Array.isArray(svc.areaServed) && svc.areaServed.length >= 3);
  assert.deepEqual(serviceNode({ url, name: 'Website Design Company in Kochi' }).name, 'Website Design Services');
});

test('all 7 migrated service previews emit a consistent Service node via servicePageJsonLd', () => {
  const previews = [
    'app/website-design-new/page.tsx',
    'app/website-development-new/page.tsx',
    'app/facebook-new/page.tsx',
    'app/static-html-websites-new/page.tsx',
    'app/wordpress-development-new/page.tsx',
    'app/ecommerce-development-new/page.tsx',
    'app/software-web-apps-new/page.tsx',
  ];
  for (const rel of previews) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.ok(src.includes('servicePageJsonLd('), `${rel} should use servicePageJsonLd`);
    assert.ok(!src.includes('withServiceBreadcrumb([],'), `${rel} should pass its Service schema graph into withServiceBreadcrumb`);
  }
});

test('WordPress-first canonical resolution prefers valid WP canonical and rejects CMS, HTTP, malformed, or missing values', () => {
  // 1. Valid WordPress canonical wins in priority order:
  //    yoast_canonical -> meta._yoast_wpseo_canonical -> yoast_head_json.canonical -> Next.js fallback
  assert.equal(
    resolveServiceCanonicalUrl('https://grehasoft.com/seo', '/seo', 'test'),
    'https://grehasoft.com/seo',
  );
  assert.equal(
    readWordPressCanonical({
      yoast_canonical: 'https://grehasoft.com/seo',
      meta: { _yoast_wpseo_canonical: 'https://grehasoft.com/other' },
      yoast_head_json: { canonical: 'https://grehasoft.com/third' },
    }),
    'https://grehasoft.com/seo',
  );
  assert.equal(
    readWordPressCanonical({
      yoast_canonical: 'https://cms.grehasoft.com/services/seo/',
      meta: { _yoast_wpseo_canonical: 'https://grehasoft.com/seo' },
    }),
    'https://grehasoft.com/seo',
  );
  assert.equal(
    readWordPressCanonical({ meta: { _yoast_wpseo_canonical: 'https://grehasoft.com/seo' } }),
    'https://grehasoft.com/seo',
  );
  assert.equal(
    readWordPressCanonical({ yoast_head_json: { canonical: 'https://grehasoft.com/seo' } }),
    'https://grehasoft.com/seo',
  );

  // 4 & 5. Missing, null, or API unavailable -> falls back to Next.js canonical
  assert.equal(resolveServiceCanonicalUrl(undefined, '/seo', 'test'), 'https://grehasoft.com/seo');
  assert.equal(resolveServiceCanonicalUrl('', '/seo', 'test'), 'https://grehasoft.com/seo');
  assert.equal(readWordPressCanonical(null), undefined);

  // Rejects CMS host, /services/ path, non-HTTPS, trailing slash, query/hash, malformed
  const rejected = [
    'https://cms.grehasoft.com/services/seo/',
    'https://grehasoft.com/services/seo',
    'http://grehasoft.com/seo',
    'https://grehasoft.com/seo/',
    'https://grehasoft.com/seo?utm=1',
    'https://evil.example/seo',
    'not-a-url',
  ];
  for (const bad of rejected) {
    const resolved = silence(() => resolveServiceCanonicalUrl(bad, '/seo', 'test-reject'));
    assert.equal(resolved, 'https://grehasoft.com/seo', `Should reject "${bad}"`);
  }

  // 8 & 9. Single canonical tag; non-Service pages unchanged when wpCanonical is omitted
  const nonServiceMeta = buildPageMetadata({ path: '/about-us', yoast: { canonical: 'https://cms.grehasoft.com/about-us/' } });
  assert.equal(nonServiceMeta.alternates?.canonical, 'https://grehasoft.com/about-us');

  const serviceMeta = buildPageMetadata({
    path: '/seo',
    wpCanonical: 'https://grehasoft.com/seo',
    canonicalSource: 'service/seo',
  });
  assert.equal(serviceMeta.alternates?.canonical, 'https://grehasoft.com/seo');
});

test('WordPress-first Service schema resolution handles valid WP, missing/malformed WP fallback, Post 5380, and zero duplicates', () => {
  const url = 'https://grehasoft.com/google-business-profile';
  const fallback = reconcileSitewideEntities(buildGoogleBusinessProfileJsonLd(googleBusinessProfileContent), 'gbp-test');

  // 1 & 7. Valid WordPress Service schema replaces ONLY the fallback Service node (no duplicate Service nodes)
  const validWp = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}/#service`,
    name: 'Google Business Profile Optimization Services',
    url,
    description: 'WordPress-authored GBP description.',
    provider: { '@id': LOCAL_BUSINESS_ID },
  });
  const resValid = resolveServiceSchema({
    wpRawSchema: validWp,
    fallbackSchema: fallback,
    expectedCanonicalUrl: url,
    source: 'gbp-valid',
  });
  assert.equal(resValid.source, 'wordpress');
  const validServices = graphNodes(resValid.document).filter((n) => n['@type'] === 'Service');
  assert.equal(validServices.length, 1);
  assert.equal(validServices[0].description, 'WordPress-authored GBP description.');
  assert.ok(graphNodes(resValid.document).some((n) => n['@type'] === 'WebPage'));
  assert.ok(graphNodes(resValid.document).some((n) => n['@type'] === 'FAQPage'));

  // 2. WordPress schema missing -> Next.js fallback used
  const resMissing = resolveServiceSchema({
    wpRawSchema: '',
    fallbackSchema: fallback,
    expectedCanonicalUrl: url,
    source: 'gbp-missing',
  });
  assert.equal(resMissing.source, 'fallback');
  assert.deepEqual(resMissing.document, fallback);

  // 3. WordPress schema malformed or mismatched URL/@id -> Next.js fallback used
  const resMalformed = silence(() =>
    resolveServiceSchema({
      wpRawSchema: '{not valid json',
      fallbackSchema: fallback,
      expectedCanonicalUrl: url,
      source: 'gbp-malformed',
    }),
  );
  assert.equal(resMalformed.source, 'fallback');

  const wrongHostWp = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': 'https://cms.grehasoft.com/services/google-business-profile/#service',
    name: 'GBP',
    url: 'https://cms.grehasoft.com/services/google-business-profile/',
    provider: { '@id': LOCAL_BUSINESS_ID },
  });
  const resWrongHost = silence(() =>
    resolveServiceSchema({
      wpRawSchema: wrongHostWp,
      fallbackSchema: fallback,
      expectedCanonicalUrl: url,
      source: 'gbp-wrong-host',
    }),
  );
  assert.equal(resWrongHost.source, 'fallback');

  // 6. Post 5380 (inventory-management-software) with no WP Service schema and no code fallback -> null (never invented)
  const res5380 = resolveServiceSchema({
    wpRawSchema: '',
    fallbackSchema: null,
    expectedCanonicalUrl: 'https://grehasoft.com/inventory-management-software',
    source: 'service/inventory-management-software',
  });
  assert.equal(res5380.source, 'none');
  assert.equal(res5380.document, null);
});
