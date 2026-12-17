// Unit and structural tests for redesigned blog category archive layout.
// Run: npx tsx --test tests/blog-category-archive.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_PAGE_SIZE,
  buildCategoryCardData,
  buildPaginationItems,
  formatCategoryTitleFromSlug,
  resolveCategoryFilterIds,
} from '../lib/blog-category';

const ROOT = path.resolve(import.meta.dirname, '..');

test('formatCategoryTitleFromSlug handles all, seo acronyms, and hyphenated slugs', () => {
  assert.equal(formatCategoryTitleFromSlug(), 'All Articles');
  assert.equal(formatCategoryTitleFromSlug('all'), 'All Articles');
  assert.equal(formatCategoryTitleFromSlug('seo'), 'SEO');
  assert.equal(formatCategoryTitleFromSlug('website-design'), 'Website Design');
});

test('resolveCategoryFilterIds resolves all, matched slug, and unknown slug', () => {
  const categories = [
    { id: 4, name: 'App', slug: 'app' },
    { id: 9, name: 'Website Design', slug: 'website-design' },
  ];

  assert.deepEqual(resolveCategoryFilterIds('all', categories), {
    categoryIdsParam: '',
    hasMatch: true,
  });
  assert.deepEqual(resolveCategoryFilterIds('website-design', categories), {
    categoryIdsParam: '9',
    hasMatch: true,
  });
  assert.deepEqual(resolveCategoryFilterIds('non-existent', categories), {
    categoryIdsParam: '',
    hasMatch: false,
  });
});

test('buildPaginationItems builds exact pages and compact ellipsis tokens', () => {
  assert.deepEqual(buildPaginationItems(1, 0), []);
  assert.deepEqual(buildPaginationItems(1, 1), [1]);
  assert.deepEqual(buildPaginationItems(3, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(buildPaginationItems(1, 10), [1, 2, 'ellipsis', 10]);
  assert.deepEqual(buildPaginationItems(5, 10), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  assert.deepEqual(buildPaginationItems(10, 10), [1, 'ellipsis', 9, 10]);
});

test('buildCategoryCardData normalizes featured media, fallback, decoded entities, categories, and redirect aliases', () => {
  const postWithMedia = {
    id: 501,
    slug: '779-2',
    title: { rendered: 'Complete SEO &amp; Strategy Guide' },
    excerpt: { rendered: '<p>Learn how <strong>SEO</strong> drives qualified traffic.</p>' },
    _embedded: {
      'wp:featuredmedia': [
        {
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2026/12/seo.webp',
          alt_text: 'SEO &amp; strategy illustration',
        },
      ],
      'wp:term': [[{ id: 2, taxonomy: 'category', name: 'App', slug: 'app' }]],
    },
  };

  assert.deepEqual(buildCategoryCardData(postWithMedia), {
    id: 501,
    slug: '779-2',
    href: '/blogs/seo/what-does-a-complete-seo-strategy-include',
    title: 'Complete SEO & Strategy Guide',
    excerpt: 'Learn how SEO drives qualified traffic.',
    categories: ['App'],
    image: 'https://cms.grehasoft.com/wp-content/uploads/2026/12/seo.webp',
    imageAlt: 'SEO & strategy illustration',
  });

  const postWithoutMedia = {
    id: 502,
    slug: 'no-image-post',
    title: { rendered: 'Opportunities don&#8217;t happen, you create them.' },
    excerpt: { rendered: '' },
    _embedded: {
      'wp:term': [[{ id: 3, taxonomy: 'category', name: 'Digital Marketing', slug: 'digital-marketing' }]],
    },
  };

  const fallbackCard = buildCategoryCardData(postWithoutMedia);
  assert.equal(fallbackCard.image, '/images/og-default.jpg');
  assert.equal(fallbackCard.imageAlt, 'Opportunities don’t happen, you create them.');
  assert.equal(fallbackCard.href, '/blogs/digital-marketing/no-image-post');
  assert.deepEqual(fallbackCard.categories, ['Digital Marketing']);
});

test('CategoryArchive source satisfies horizontal chips, 2-column grid, vertical cards, and pagination requirements', () => {
  assert.equal(CATEGORY_PAGE_SIZE, 6);

  const componentSrc = fs.readFileSync(
    path.join(ROOT, 'components/blog/CategoryArchive.tsx'),
    'utf8',
  );
  // Top horizontal chip filter bar with All option & #0753f6 active highlight
  assert.match(componentSrc, /id="category-listing"/);
  assert.match(componentSrc, /aria-label="Filter articles by category"/);
  assert.match(componentSrc, />[\s\n]*All[\s\n]*<\/button>/);
  assert.match(componentSrc, /aria-label="Search blog posts"/);
  assert.match(componentSrc, /overflow-x-auto pb-2 md:pb-0 md:overflow-visible/);
  assert.match(componentSrc, /flex-nowrap md:flex-wrap/);
  assert.match(componentSrc, /bg-\[#0753f6\] text-white border-\[#0753f6\]/);
  assert.doesNotMatch(componentSrc, /lg:col-span-3|lg:col-span-9/);

  // Two-column responsive card grid with natural-aspect full-width vertical card images
  assert.match(componentSrc, /grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8/);
  assert.match(componentSrc, /w-full overflow-hidden rounded-t-\[18px\] border-b border-gray-100/);
  assert.match(componentSrc, /block w-full h-auto/);
  assert.doesNotMatch(componentSrc, /<article[\s\S]*aspect-video/);
  assert.match(componentSrc, /after:absolute after:inset-0/);

  // Pagination below grid preserving perPage: CATEGORY_PAGE_SIZE
  assert.match(componentSrc, /perPage: CATEGORY_PAGE_SIZE/);
  assert.match(componentSrc, /aria-label="Category pagination"/);
  assert.match(componentSrc, /listingTopRef\.current\?\.scrollIntoView/);

  const pageSrc = fs.readFileSync(
    path.join(ROOT, 'app/blogs/category/[slug]/page.tsx'),
    'utf8',
  );
  assert.match(pageSrc, /CategoryArchive/);
});
