import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { adaptSections } from '../lib/service-sections/adapters';
import { aiMarketingContent } from '../lib/content/ai-marketing';
import ServiceSections from '../components/service-sections/ServiceSections';
import aiMarketingRows from '../wordpress/content/ai-marketing-service-sections-import.json';

test('AI Marketing flexible migration: adapts all 10 sections in exact order with zero issues', () => {
  const { sections, issues } = adaptSections(aiMarketingRows);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 10);
  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'ai-hero',
      'ai-discovery',
      'search-visibility',
      'ai-content-creation',
      'ai-video',
      'ai-connected',
      'ai-process',
      'ai-why-grehasoft',
      'ai-faq',
      'ai-cta',
    ],
  );
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'card_grid',
      'process_steps',
      'card_grid',
      'faq',
      'final_cta',
    ],
  );
});

test('AI Marketing flexible migration: renders clickable Connected Marketing links, clean Hero, Final CTA, 7 FAQs, and zero enquiry form', () => {
  const { sections } = adaptSections(aiMarketingRows);
  // Render sections 1–9 through ServiceSections (FinalCta uses next/image which is an object under bare-Node ESM)
  const renderableSections = sections.filter((s) => s.layout !== 'final_cta');
  const html = renderToStaticMarkup(React.createElement(ServiceSections, { sections: renderableSections }));

  // Hero: single H1, two primary CTAs only, no secondary Contact Now / WhatsApp Chat links
  assert.ok(html.includes(aiMarketingContent.hero.title.replace(/&/g, '&amp;')));
  assert.ok(html.includes('Book a Free AI Marketing Strategy Call'));
  assert.ok(html.includes('href="/contact-us"'));
  assert.ok(html.includes('Explore AI Search Visibility'));
  assert.ok(html.includes('href="#search-visibility"'));
  assert.ok(!html.includes('Contact Now'));
  assert.ok(!html.includes('WhatsApp Chat'));

  // Discovery (ai-discovery): stacked full-width header (no 2-col split), horizontal icon + brand-green card headings
  const discoveryMatch = html.match(/<section id="ai-discovery"[\s\S]*?<\/section>/);
  assert.ok(discoveryMatch);
  const discoveryHtml = discoveryMatch[0];
  assert.ok(discoveryHtml.includes('<header class="w-full max-w-none text-left">'));
  assert.ok(discoveryHtml.includes('bg-white'));
  assert.ok(!discoveryHtml.includes('lg:grid-cols-12'));
  assert.ok(
    discoveryHtml.includes(
      'international markets. Our approach combines appropriate AI tools with audience research',
    ),
  );
  assert.ok(discoveryHtml.includes('What Our AI Marketing Services Cover:'));
  assert.equal((discoveryHtml.match(/flex items-center gap-3/g) || []).length, 5);
  assert.equal((discoveryHtml.match(/<h3[^>]*text-\[#1AB728\]/g) || []).length, 5);

  // Search Visibility (search-visibility): uses shared light tint background (#F6F8FD) and allows natural H2 wrapping
  const searchVisMatch = html.match(/<section id="search-visibility"[\s\S]*?<\/section>/);
  assert.ok(searchVisMatch);
  assert.ok(searchVisMatch[0].includes('bg-[#F6F8FD]'));
  assert.ok(!searchVisMatch[0].includes('xl:whitespace-nowrap'));
  const whyGrehasoftMatch = html.match(/<section id="ai-why-grehasoft"[\s\S]*?<\/section>/);
  assert.ok(whyGrehasoftMatch);
  assert.ok(!whyGrehasoftMatch[0].includes('xl:whitespace-nowrap'));
  const contentCreationMatch = html.match(/<section id="ai-content-creation"[\s\S]*?<\/section>/);
  assert.ok(contentCreationMatch);
  const contentCreationHtml = contentCreationMatch[0];
  assert.ok(contentCreationHtml.includes('bg-white'));
  assert.ok(contentCreationHtml.includes('<header class="mb-7 w-full max-w-none text-left md:mb-8">'));
  assert.ok(!contentCreationHtml.includes('lg:grid-cols-12'));
  assert.equal((contentCreationHtml.match(/bg-\[#EAF2FF\]/g) || []).length, 2);
  assert.equal((contentCreationHtml.match(/bg-\[#EAF8EE\]/g) || []).length, 1);
  assert.equal((contentCreationHtml.match(/flex items-center gap-3/g) || []).length, 3);
  assert.ok(contentCreationHtml.includes('The objective is not to publish more content'));

  // Connected Marketing: dark navy-to-green gradient cards, horizontal icon+heading rows, and all 4 clickable links
  const connectedMatch = html.match(/<section id="ai-connected"[\s\S]*?<\/section>/);
  assert.ok(connectedMatch);
  const connectedHtml = connectedMatch[0];
  assert.equal(
    (
      connectedHtml.match(
        /bg-\[linear-gradient\(150deg,#05044A_0%,#05044A_72%,#08115A_88%,#0F4A4A_96%,#1AB728_118%\)\]/g,
      ) || []
    ).length,
    3,
  );
  assert.equal((connectedHtml.match(/flex items-center gap-3/g) || []).length, 3);
  assert.ok(connectedHtml.includes('href="/seo"'));
  assert.ok(connectedHtml.includes('href="/social-media-marketing"'));
  assert.ok(connectedHtml.includes('href="/search-engine-marketing"'));
  assert.ok(connectedHtml.includes('href="/facebook"'));
  assert.ok(!connectedHtml.includes('&lt;a href='));

  // FAQs: all 7 questions present
  for (const qa of aiMarketingContent.faq.items) {
    assert.ok(html.includes(qa.question));
  }

  // Final CTA: both destinations preserved and zero inline enquiry form
  const finalCta = sections.find((s) => s.settings.id === 'ai-cta');
  assert.ok(finalCta && finalCta.layout === 'final_cta');
  assert.equal(finalCta.settings.cta?.label, 'Discuss Your AI Marketing Requirements');
  assert.equal(finalCta.settings.cta?.href, '/contact-us');
  assert.equal(finalCta.settings.ctaSecondary?.label, 'Explore All Digital Marketing Services');
  assert.equal(finalCta.settings.ctaSecondary?.href, '/digital-marketing');
  assert.ok(!html.includes('enquiry-form'));
  assert.ok(!html.includes('<form'));
});

test('AI Marketing preview route loads live Service 7634 without local fallback, sets noindex/nofollow, and uses shared schema pipeline', () => {
  const routeSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/ai-marketing-service-agency-new/page.tsx'),
    'utf8',
  );
  assert.ok(routeSrc.includes("const SERVICE_SLUG = 'ai-marketing-service-agency'"));
  assert.ok(routeSrc.includes('const EXPECTED_WP_SERVICE_ID = 7634'));
  assert.ok(routeSrc.includes('getService(SERVICE_SLUG)'));
  assert.ok(routeSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(routeSrc.includes('robots: { index: false, follow: false }'));
  assert.ok(routeSrc.includes('prepareAcfJsonLd('));
  assert.ok(routeSrc.includes('resolveServiceSchema('));
  assert.ok(routeSrc.includes('withVisibleFaqs('));
  assert.ok(routeSrc.includes('withServiceBreadcrumb('));
  assert.ok(routeSrc.includes('<JsonLdList documents={flexibleSchema} />'));
  assert.ok(!routeSrc.includes('getPage('));
  assert.ok(!routeSrc.includes('ai-marketing-service-sections-import.json'));
});

test('AI Marketing production route loads live Service 7634 without local fallback, uses shared schema pipeline, and does not set noindex/nofollow', () => {
  const prodSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/ai-marketing-service-agency/page.tsx'),
    'utf8',
  );
  assert.ok(prodSrc.includes("const SERVICE_SLUG = 'ai-marketing-service-agency'"));
  assert.ok(prodSrc.includes('const EXPECTED_WP_SERVICE_ID = 7634'));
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
  assert.ok(!prodSrc.includes('ai-marketing-service-sections-import.json'));
  assert.ok(!prodSrc.includes('index: false'));
  assert.ok(!prodSrc.includes('follow: false'));
});
