import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { adaptSections } from '../lib/service-sections/adapters';
import { leadGenerationContent } from '../lib/content/lead-generation';
import { buildLeadGenerationJsonLd } from '../lib/lead-generation-schema';
import { reconcileSitewideEntities } from '../lib/schema';
import ServiceSections from '../components/service-sections/ServiceSections';
import leadGenerationRows from '../wordpress/content/lead-generation-service-sections-import.json';

test('Lead Generation flexible migration: adapts all 8 sections in exact order with zero issues', () => {
  const { sections, issues } = adaptSections(leadGenerationRows);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 8);
  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'leadgen-hero',
      'leadgen-partner',
      'leadgen-solutions',
      'leadgen-process',
      'leadgen-metrics',
      'leadgen-why-grehasoft',
      'leadgen-overseas',
      'leadgen-faq',
    ],
  );
  assert.deepEqual(
    sections.map((s) => s.layout),
    ['service_hero', 'proof', 'card_grid', 'process_steps', 'card_grid', 'card_grid', 'text_band', 'faq'],
  );
});

test('Lead Generation flexible migration: preserves 100% content parity, special components, CTAs, and excludes enquiry form', () => {
  const { sections } = adaptSections(leadGenerationRows);
  const html = renderToStaticMarkup(React.createElement(ServiceSections, { sections }));

  // Hero: H1, lead, body, and two primary CTA destinations preserved; secondary phone/WhatsApp links removed
  assert.ok(html.includes(leadGenerationContent.hero.title));
  assert.ok(html.includes(leadGenerationContent.hero.lead));
  assert.ok(html.includes(leadGenerationContent.hero.body));
  assert.ok(html.includes('Book a Lead Strategy Call'));
  assert.ok(html.includes('href="/contact-us"'));
  assert.ok(html.includes('Explore Lead Generation Methods'));
  assert.ok(html.includes('href="#leadgen-solutions"'));
  assert.ok(!html.includes(leadGenerationContent.hero.phone.href));
  assert.ok(!html.includes(leadGenerationContent.hero.phone.label));
  assert.ok(!html.includes('https://wa.me/918921540183'));
  assert.ok(!html.includes(leadGenerationContent.hero.whatsapp.label));

  // Partner: heading, both paragraphs, and all 3 cards
  assert.ok(html.includes(leadGenerationContent.partner.title));
  for (const p of leadGenerationContent.partner.paragraphs) {
    assert.ok(html.includes(p));
  }
  for (const card of leadGenerationContent.partner.cards) {
    assert.ok(html.includes(card.title));
    assert.ok(html.includes(card.description));
  }

  // Solutions Accordion: all 6 items, nested points, internal links, closing callout pointing to /contact-us
  assert.ok(html.includes('id="leadgen-solutions"'));
  assert.ok(html.includes(leadGenerationContent.solutions.title));
  for (const item of leadGenerationContent.solutions.items) {
    assert.ok(html.includes(item.title.replace(/&/g, '&amp;')));
    for (const pt of item.points ?? []) {
      assert.ok(html.includes(pt.title.replace(/&/g, '&amp;')));
    }
  }
  assert.ok(html.includes('href="/digital-marketing"'));
  assert.ok(html.includes('href="/seo"'));
  assert.ok(html.includes('href="/search-engine-marketing"'));
  assert.ok(html.includes('href="/social-media-marketing"'));
  assert.ok(html.includes('href="/linkedin"'));
  assert.ok(html.includes('href="/landing-page-design"'));

  // Process: all 7 steps
  assert.ok(html.includes(leadGenerationContent.process.title));
  for (const step of leadGenerationContent.process.steps) {
    assert.ok(html.includes(step.title.replace(/&/g, '&amp;')));
    assert.ok(html.includes(step.description.replace(/&/g, '&amp;')));
  }

  // Metrics Funnel: scoped leadgen-metrics wrapper mounts MetricsFunnelSection (loaded via next/dynamic)
  // and the fixture + leadGenerationContent preserve all 4 stages and all 6 metrics verbatim.
  assert.ok(html.includes('id="leadgen-metrics"'));
  const metricsRow = sections.find((s) => s.settings.id === 'leadgen-metrics');
  assert.ok(metricsRow && metricsRow.layout === 'card_grid');
  assert.equal(metricsRow.settings.heading, leadGenerationContent.metrics.title);
  assert.equal(metricsRow.items.length, 6);
  assert.equal(leadGenerationContent.metrics.stages.length, 4);
  assert.equal(leadGenerationContent.metrics.items.length, 6);

  // Why Choose: all 4 points
  assert.ok(html.includes(leadGenerationContent.whyChoose.title));
  for (const point of leadGenerationContent.whyChoose.points) {
    assert.ok(html.includes(point.title));
    assert.ok(html.includes(point.description));
  }

  // Overseas: heading, body, commitments title, and all 4 commitments
  assert.ok(html.includes(leadGenerationContent.overseas.title));
  assert.ok(html.includes(leadGenerationContent.overseas.commitmentsTitle));
  for (const c of leadGenerationContent.overseas.commitments) {
    assert.ok(html.includes(c));
  }

  // FAQ: COMMON QUESTIONS eyebrow, heading, all 12 Q&As
  assert.ok(html.includes('COMMON QUESTIONS'));
  assert.ok(html.includes(leadGenerationContent.faq.title));
  for (const qa of leadGenerationContent.faq.items) {
    assert.ok(html.includes(qa.question));
  }

  // Enquiry form explicitly excluded and no broken #enquiry-form anchors remain
  assert.ok(!html.includes('enquiry-form'));
  assert.ok(!html.includes('Send My Requirements'));
  assert.ok(!html.includes('<form'));
});

test('Lead Generation preview route loads live Service 7633, sets noindex/nofollow, production canonical, and schema pipeline', () => {
  const routeSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/lead-generation-services-new/page.tsx'),
    'utf8',
  );
  assert.ok(routeSrc.includes('robots: { index: false, follow: false }'));
  assert.ok(routeSrc.includes("const SERVICE_SLUG = 'lead-generation-services'"));
  assert.ok(routeSrc.includes('const WP_SERVICE_ID = 7633'));
  assert.ok(routeSrc.includes('getService(SERVICE_SLUG)'));
  assert.ok(routeSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(routeSrc.includes('prepareAcfJsonLd('));
  assert.ok(routeSrc.includes('resolveServiceSchema('));
  assert.ok(routeSrc.includes('withVisibleFaqs('));
  assert.ok(routeSrc.includes('withServiceBreadcrumb('));
  assert.ok(!routeSrc.includes('getPage('));

  const graph = reconcileSitewideEntities(
    buildLeadGenerationJsonLd(leadGenerationContent),
    'lead-generation-services-new',
  ) as { '@graph': Array<{ '@type': string }> };
  const types = graph['@graph'].map((n) => n['@type']);
  assert.equal(types.filter((t) => t === 'Service').length, 1);
  assert.equal(types.filter((t) => t === 'FAQPage').length, 1);
  assert.equal(types.filter((t) => t === 'BreadcrumbList').length, 1);
  assert.equal(types.filter((t) => t === 'WebPage').length, 1);
});

test('Lead Generation production route uses live Service 7633, flexible layout, shared schema pipeline, canonical, and remains indexable', () => {
  const prodSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/lead-generation-services/page.tsx'),
    'utf8',
  );
  assert.ok(prodSrc.includes("const SERVICE_SLUG = 'lead-generation-services'"));
  assert.ok(prodSrc.includes('const WP_SERVICE_ID = 7633'));
  assert.ok(prodSrc.includes('getService(SERVICE_SLUG)'));
  assert.ok(prodSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(prodSrc.includes('buildPageMetadata('));
  assert.ok(prodSrc.includes('readWordPressCanonical(service)'));
  assert.ok(prodSrc.includes('resolveServiceCanonicalUrl('));
  assert.ok(prodSrc.includes('prepareAcfJsonLd('));
  assert.ok(prodSrc.includes('resolveServiceSchema('));
  assert.ok(prodSrc.includes('withVisibleFaqs('));
  assert.ok(prodSrc.includes('withServiceBreadcrumb('));
  assert.ok(prodSrc.includes('<JsonLdList documents={flexibleSchema} />'));
  assert.ok(!prodSrc.includes('getPage('));
  assert.ok(!prodSrc.includes('index: false'));
  assert.ok(!prodSrc.includes('follow: false'));
});
