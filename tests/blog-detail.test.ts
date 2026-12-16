// Run: npx tsx --test tests/blog-detail.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  RELATED_FALLBACK_IMAGE,
  calculateReadingTimeMinutes,
  extractFeaturedImage,
  formatPublishedDate,
  selectRelatedPosts,
} from '../lib/blog-detail';

const ROOT = path.resolve(import.meta.dirname, '..');

test('calculateReadingTimeMinutes calculates reading time from article word count', () => {
  assert.equal(calculateReadingTimeMinutes('<p>Short post.</p>'), 1);

  const words450 = Array.from({ length: 450 }, (_, i) => `word${i}`).join(' ');
  assert.equal(calculateReadingTimeMinutes(`<p>${words450}</p>`), 3);

  const words601 = Array.from({ length: 601 }, (_, i) => `term${i}`).join(' ');
  assert.equal(calculateReadingTimeMinutes(`<h2>Title</h2><p>${words601}</p>`), 4);
});

test('formatPublishedDate produces readable dates and rejects invalid inputs', () => {
  assert.equal(formatPublishedDate('2024-08-26T06:35:48'), 'August 26, 2024');
  assert.equal(formatPublishedDate(''), '');
  assert.equal(formatPublishedDate('not-a-date'), '');
});

test('extractFeaturedImage returns null when missing and preserves WordPress dimensions and alt text', () => {
  assert.equal(extractFeaturedImage({ title: { rendered: 'No Image' }, _embedded: {} }), null);

  const withMedia = extractFeaturedImage({
    title: { rendered: 'SEO &amp; Growth' },
    _embedded: {
      'wp:featuredmedia': [
        {
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/seo.jpg',
          alt_text: 'Custom WordPress alt text',
          media_details: { width: 500, height: 300 },
        },
      ],
    },
  });

  assert.deepEqual(withMedia, {
    url: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/seo.jpg',
    alt: 'Custom WordPress alt text',
    width: 500,
    height: 300,
  });

  const withoutAlt = extractFeaturedImage({
    title: { rendered: 'SEO &amp; Growth' },
    _embedded: {
      'wp:featuredmedia': [{ source_url: 'https://cms.grehasoft.com/wp-content/uploads/seo.jpg' }],
    },
  });
  assert.equal(withoutAlt?.alt, 'SEO & Growth');
  assert.equal(withoutAlt?.width, 1200);
  assert.equal(withoutAlt?.height, 720);
});

test('selectRelatedPosts excludes the current post and prefers matching categories', () => {
  const post = (id: number, slug: string, cat: string) => ({
    id,
    slug,
    _embedded: { 'wp:term': [[{ taxonomy: 'category', slug: cat, name: cat }]] },
  });

  const current = post(1, 'current', 'seo');
  const all = [
    current,
    post(2, 'other-1', 'app'),
    post(3, 'seo-1', 'seo'),
    post(4, 'other-2', 'web'),
    post(5, 'seo-2', 'seo'),
  ];

  const related = selectRelatedPosts(all, current, 3);
  assert.deepEqual(
    related.map((p) => p.slug),
    ['seo-1', 'seo-2', 'other-1'],
  );
  assert.equal(related.some((p) => p.slug === 'current'), false);
});

test('Blog detail page removes TOC sidebar, fixes fallback image, and preserves SEO & breadcrumbs', () => {
  const pageSrc = fs.readFileSync(
    path.join(ROOT, 'app/blogs/[category]/[slug]/page.tsx'),
    'utf8',
  );

  assert.doesNotMatch(pageSrc, /lg:col-span-3/);
  assert.doesNotMatch(pageSrc, /lg:col-span-6/);
  assert.doesNotMatch(pageSrc, /max-w-3xl/);
  assert.doesNotMatch(pageSrc, /3 min read/);
  assert.doesNotMatch(pageSrc, /\/fallback\.jpg/);
  assert.match(pageSrc, /RELATED_FALLBACK_IMAGE/);
  assert.match(pageSrc, /className="bg-white py-8/);
  assert.doesNotMatch(pageSrc, /bg-\[#F3FAF5\]/);
  assert.doesNotMatch(pageSrc, /_border-box/);
  assert.match(
    pageSrc,
    /<article className="max-w-6xl mx-auto bg-white rounded-\[22px\] shadow-\[/,
  );
  assert.match(pageSrc, /rgba\(7,83,246,/);
  assert.match(pageSrc, /rgba\(26,183,40,/);
  assert.equal(fs.existsSync(path.join(ROOT, 'public', RELATED_FALLBACK_IMAGE.slice(1))), true);

  // Ensure Related Insights section is rendered outside the main unified article card
  const articleCloseIdx = pageSrc.indexOf('</article>');
  const relatedSectionIdx = pageSrc.indexOf('related-insights-heading');
  assert.ok(articleCloseIdx > 0 && relatedSectionIdx > articleCloseIdx);

  // Preserved SEO, schema, and compact breadcrumb header
  assert.match(pageSrc, /export async function generateMetadata/);
  assert.match(pageSrc, /buildPageMetadata\(/);
  assert.match(pageSrc, /<JsonLd data=\{postSchema\(post\)\} \/>/);
  assert.match(pageSrc, /compact/);
  assert.match(pageSrc, /breadcrumb=\{blogPostBreadcrumb\(post, category\)\}/);

  const pageHeaderSrc = fs.readFileSync(path.join(ROOT, 'components/PageHeader.tsx'), 'utf8');
  assert.match(pageHeaderSrc, /breadcrumbWrapLast \? 'w-full max-lg:flex-wrap max-lg:gap-y-2' : 'max-w-3xl'/);
  assert.match(pageHeaderSrc, /shrink-0 whitespace-nowrap/);
});
