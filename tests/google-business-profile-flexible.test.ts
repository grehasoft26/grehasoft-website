import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import { adaptSections } from '../lib/service-sections/adapters';
import { googleBusinessProfileContent } from '../lib/content/google-business-profile';
import { buildGoogleBusinessProfileJsonLd } from '../lib/google-business-profile-schema';
import {
  faqItemsFromSections,
  prepareAcfJsonLd,
  resolveServiceSchema,
  withServiceBreadcrumb,
  withVisibleFaqs,
} from '../lib/schema';
import ServiceSections from '../components/service-sections/ServiceSections';
import gbpRows from '../wordpress/content/google-business-profile-service-sections-import.json';

test('Google Business Profile flexible migration: adapts all 9 sections in exact order with zero issues', () => {
  const { sections, issues } = adaptSections(gbpRows);
  assert.deepEqual(issues, []);
  assert.equal(sections.length, 9);
  assert.deepEqual(
    sections.map((s) => s.settings.id),
    [
      'gbp-hero',
      'gbp-visibility',
      'gbp-services',
      'gbp-process',
      'gbp-eligible',
      'gbp-why-grehasoft',
      'gbp-seo-strategy',
      'gbp-faq',
      'gbp-cta',
    ],
  );
  assert.deepEqual(
    sections.map((s) => s.layout),
    [
      'service_hero',
      'text_band',
      'card_grid',
      'process_steps',
      'card_grid',
      'card_grid',
      'text_band',
      'faq',
      'final_cta',
    ],
  );
});

test('Google Business Profile flexible migration: renders clean Hero, clickable SEO Strategy links, 8 FAQs, Final CTA, and zero enquiry form', () => {
  const { sections } = adaptSections(gbpRows);
  // Render sections 1–8 via ServiceSections (FinalCta uses next/image which is an object under bare-Node ESM)
  const renderableSections = sections.filter((s) => s.layout !== 'final_cta');
  const html = renderToStaticMarkup(React.createElement(ServiceSections, { sections: renderableSections }));

  // Hero: clean standard ServiceHero with exactly 2 approved CTAs, no Contact now / Chat on WhatsApp
  const heroMatch = html.match(/<section id="gbp-hero"[\s\S]*?<\/section>/);
  assert.ok(heroMatch);
  const heroHtml = heroMatch[0];
  assert.ok(heroHtml.includes(googleBusinessProfileContent.hero.title));
  assert.ok(heroHtml.includes('Get a Google Business Profile Audit'));
  assert.ok(heroHtml.includes('href="/contact-us"'));
  assert.ok(heroHtml.includes('Explore Our Services'));
  assert.ok(heroHtml.includes('href="/services"'));
  assert.ok(!heroHtml.includes('Contact now'));
  assert.ok(!heroHtml.includes('Chat on WhatsApp'));

  // Visibility (gbp-visibility): stacked full-width layout (no 2-col split or bordered card) with 2 merged paragraphs
  const visibilityMatch = html.match(/<section id="gbp-visibility"[\s\S]*?<\/section>/);
  assert.ok(visibilityMatch);
  const visibilityHtml = visibilityMatch[0];
  assert.ok(!visibilityHtml.includes('lg:grid-cols-12'));
  assert.ok(!visibilityHtml.includes('rounded-[22px]'));
  assert.ok(visibilityHtml.includes('policy-compliant management. A well-maintained Google Business Profile'));
  assert.equal((visibilityHtml.match(/<p>/g) || []).length, 2);

  // Services (gbp-services): respects WordPress tint background (#F6F8FD) and uses full-width stacked header
  const servicesMatch = html.match(/<section id="gbp-services"[\s\S]*?<\/section>/);
  assert.ok(servicesMatch);
  assert.ok(servicesMatch[0].includes('bg-[#F6F8FD]'));
  assert.ok(servicesMatch[0].includes('<header class="mb-8 w-full max-w-none text-left md:mb-10">'));
  assert.ok(!servicesMatch[0].includes('lg:grid-cols-12'));

  // Eligible Businesses (gbp-eligible): full-width stacked header + 5 cards with horizontal icon & #1AB728 headings
  const eligibleMatch = html.match(/<section id="gbp-eligible"[\s\S]*?<\/section>/);
  assert.ok(eligibleMatch);
  const eligibleHtml = eligibleMatch[0];
  assert.ok(eligibleHtml.includes('<header class="mb-7 w-full max-w-none text-left md:mb-8">'));
  assert.ok(!eligibleHtml.includes('lg:grid-cols-12'));
  assert.equal((eligibleHtml.match(/flex items-center gap-3/g) || []).length, 5);
  assert.equal((eligibleHtml.match(/<h3[^>]*text-\[#1AB728\]/g) || []).length, 5);

  // Why Choose Grehasoft (gbp-why-grehasoft): full-width stacked header + 5 alternating green (#EAF8EE) / blue (#EAF2FF) cards
  const whyMatch = html.match(/<section id="gbp-why-grehasoft"[\s\S]*?<\/section>/);
  assert.ok(whyMatch);
  const whyHtml = whyMatch[0];
  assert.ok(whyHtml.includes('<header class="mb-7 w-full max-w-none text-left md:mb-8">'));
  assert.ok(!whyHtml.includes('lg:grid-cols-12'));
  assert.equal((whyHtml.match(/bg-\[#EAF8EE\]/g) || []).length, 3);
  assert.equal((whyHtml.match(/bg-\[#EAF2FF\]/g) || []).length, 2);
  assert.equal((whyHtml.match(/flex items-center gap-3/g) || []).length, 5);

  // SEO Strategy: full-width stacked header, 1 continuous merged paragraph (no bordered card), and both clickable links
  const seoStratMatch = html.match(/<section id="gbp-seo-strategy"[\s\S]*?<\/section>/);
  assert.ok(seoStratMatch);
  const seoStratHtml = seoStratMatch[0];
  assert.ok(!seoStratHtml.includes('lg:grid-cols-12'));
  assert.ok(!seoStratHtml.includes('rounded-[22px]'));
  assert.equal((seoStratHtml.match(/<p>/g) || []).length, 1);
  assert.ok(seoStratHtml.includes('organic search visibility. If your business needs support with both'));
  assert.ok(seoStratHtml.includes('complement one another. Explore our '));
  assert.ok(seoStratHtml.includes('href="/seo"'));
  assert.ok(seoStratHtml.includes('href="/contact-us"'));
  assert.ok(!seoStratHtml.includes('&lt;a href='));

  // FAQs: all 8 questions present
  assert.equal(googleBusinessProfileContent.faq.items.length, 8);
  for (const qa of googleBusinessProfileContent.faq.items) {
    assert.ok(html.includes(qa.question));
  }

  // Final CTA: 2 paragraphs (intro + body), 2 CTAs, zero enquiry form
  const finalCta = sections.find((s) => s.settings.id === 'gbp-cta');
  assert.ok(finalCta && finalCta.layout === 'final_cta');
  assert.equal(finalCta.settings.intro, googleBusinessProfileContent.enquiry.paragraphs[0]);
  assert.equal(finalCta.body, googleBusinessProfileContent.enquiry.paragraphs[1]);
  assert.equal(finalCta.settings.cta?.label, 'Get a Google Business Profile Audit');
  assert.equal(finalCta.settings.cta?.href, '/contact-us');
  assert.equal(finalCta.settings.ctaSecondary?.label, 'Explore Our Services');
  assert.equal(finalCta.settings.ctaSecondary?.href, '/services');
  assert.ok(!html.includes('enquiry-form'));
  assert.ok(!html.includes('<form'));
});

test('Google Business Profile preview route fetches live Service 7635 without local fallback, sets noindex/nofollow, and reconciles schema without duplicates', () => {
  const routeSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/google-business-profile-new/page.tsx'),
    'utf8',
  );
  assert.ok(routeSrc.includes("const SERVICE_SLUG = 'google-business-profile'"));
  assert.ok(routeSrc.includes('const EXPECTED_WP_SERVICE_ID = 7635'));
  assert.ok(routeSrc.includes('getService(SERVICE_SLUG)'));
  assert.ok(routeSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(routeSrc.includes('robots: { index: false, follow: false }'));
  assert.ok(routeSrc.includes('prepareAcfJsonLd('));
  assert.ok(routeSrc.includes('resolveServiceSchema('));
  assert.ok(routeSrc.includes('withVisibleFaqs('));
  assert.ok(routeSrc.includes('withServiceBreadcrumb('));
  assert.ok(routeSrc.includes('<JsonLdList documents={flexibleSchema} />'));
  assert.ok(!routeSrc.includes('getPage('));
  assert.ok(!routeSrc.includes('google-business-profile-service-sections-import.json'));

  // Production route uses live Service 7635 without local fallback or route-level noindex/nofollow
  const prodSrc = fs.readFileSync(
    path.join(process.cwd(), 'app/google-business-profile/page.tsx'),
    'utf8',
  );
  assert.ok(prodSrc.includes("const SERVICE_SLUG = 'google-business-profile'"));
  assert.ok(prodSrc.includes('const EXPECTED_WP_SERVICE_ID = 7635'));
  assert.ok(prodSrc.includes('getService(SERVICE_SLUG)'));
  assert.ok(prodSrc.includes('resolveFlexibleLayoutForService(service)'));
  assert.ok(prodSrc.includes('buildPageMetadata('));
  assert.ok(prodSrc.includes('prepareAcfJsonLd('));
  assert.ok(prodSrc.includes('resolveServiceSchema('));
  assert.ok(prodSrc.includes('withVisibleFaqs('));
  assert.ok(prodSrc.includes('withServiceBreadcrumb('));
  assert.ok(prodSrc.includes('<JsonLdList documents={flexibleSchema} />'));
  assert.ok(!prodSrc.includes('getPage('));
  assert.ok(!prodSrc.includes('google-business-profile-service-sections-import.json'));
  assert.ok(!prodSrc.includes('index: false'));
  assert.ok(!prodSrc.includes('follow: false'));

  // Shared schema pipeline emits Service + FAQPage + BreadcrumbList with zero duplicates
  const { sections } = adaptSections(gbpRows);
  const builtGraph = buildGoogleBusinessProfileJsonLd(googleBusinessProfileContent)['@graph'] as Array<Record<string, unknown>>;
  const wpSchemaRaw = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { ...builtGraph.find((n) => n['@type'] === 'Service'), provider: { '@id': 'https://grehasoft.com/#localbusiness' } },
      builtGraph.find((n) => n['@type'] === 'FAQPage'),
    ],
  });
  const canonical = 'https://grehasoft.com/google-business-profile';
  const prepared = prepareAcfJsonLd(wpSchemaRaw, 'service/google-business-profile-new', canonical);
  const resolved = resolveServiceSchema({
    wpRawSchema: prepared,
    fallbackSchema: null,
    expectedCanonicalUrl: canonical,
    source: 'service/google-business-profile-new',
  });
  assert.equal(resolved.source, 'wordpress');
  const docs = withServiceBreadcrumb(
    withVisibleFaqs(resolved.document, faqItemsFromSections(sections), canonical, 'service/google-business-profile-new'),
    sections,
    canonical,
    'Google Business Profile',
  );
  const types = docs.flatMap((d: any) => (Array.isArray(d['@graph']) ? d['@graph'].map((n: any) => n['@type']) : [d['@type']]));
  assert.equal(types.filter((t: string) => t === 'Service').length, 1);
  assert.equal(types.filter((t: string) => t === 'FAQPage').length, 1);
  assert.equal(types.filter((t: string) => t === 'BreadcrumbList').length, 1);
});
