// Run: npx tsx --test tests/blog-recent-carousel.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RECENT_ARTICLE_FALLBACK_IMAGE, prepareRecentArticles } from '../lib/blog-recent';

const ROOT = path.resolve(import.meta.dirname, '..');

function makePost(id: number, overrides: Record<string, any> = {}) {
  return {
    id,
    slug: `post-${id}`,
    status: 'publish',
    date: '2024-08-17T06:35:48',
    title: { rendered: `Post &amp; Title ${id}` },
    excerpt: { rendered: `<p>Excerpt for post ${id}.</p>` },
    _embedded: {
      author: [{ name: 'Grehasoft Team' }],
      'wp:featuredmedia':
        id % 2 === 0
          ? [{ source_url: `https://cms.grehasoft.com/wp-content/uploads/img-${id}.jpg`, alt_text: `Alt ${id}` }]
          : [],
      'wp:term': [[{ taxonomy: 'category', slug: 'seo', name: 'SEO' }]],
    },
    ...overrides,
  };
}

test('prepareRecentArticles excludes Featured post (index 0), keeps all 41 remaining, and deduplicates', () => {
  const all42 = Array.from({ length: 42 }, (_, idx) => makePost(idx + 1));
  // Add a duplicate of post 2 and an unpublished post to confirm filtering.
  const withDupAndDraft = [...all42, makePost(2), makePost(999, { status: 'draft' })];

  const prepared = prepareRecentArticles(withDupAndDraft);

  assert.equal(prepared.length, 41);
  assert.equal(prepared.some((item) => item.id === 1), false);
  assert.equal(prepared[0].id, 2);
  assert.equal(prepared[40].id, 42);
  assert.equal(prepared[0].href, '/blogs/seo/post-2');
  assert.equal(prepared[0].title, 'Post & Title 2');
  assert.equal(prepared[0].description, 'Excerpt for post 2.');
  assert.equal(prepared[0].date, '17 Aug 2024');
  assert.equal(prepared.some((item) => item.id === 999), false);
});

test('prepareRecentArticles uses /images/og-default.jpg when featured media is absent', () => {
  const posts = [makePost(1), makePost(3)]; // post 3 has empty wp:featuredmedia
  const [recent] = prepareRecentArticles(posts);

  assert.equal(recent.image, RECENT_ARTICLE_FALLBACK_IMAGE);
  assert.equal(RECENT_ARTICLE_FALLBACK_IMAGE, '/images/og-default.jpg');
  assert.equal(fs.existsSync(path.join(ROOT, 'public', RECENT_ARTICLE_FALLBACK_IMAGE.slice(1))), true);
});

test('app/blogs/page.tsx uses getAllPostsStrict and preserves ISR, metadata, and JSON-LD', () => {
  const src = fs.readFileSync(path.join(ROOT, 'app/blogs/page.tsx'), 'utf8');

  assert.match(src, /getAllPostsStrict\(\)/);
  assert.doesNotMatch(src, /getLatestPostsStrict/);
  assert.match(src, /export const revalidate = 300;/);
  assert.match(src, /trimPostCards\(posts\)/);
  assert.match(src, /export async function generateMetadata/);
  assert.match(src, /<JsonLd/);
});

test('RecentArticlesCarousel uses Swiper, commonSwiperConfig, reduced-motion, lazy Images, and accessible arrows', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'components/blog/RecentArticlesCarousel.tsx'),
    'utf8',
  );

  assert.match(src, /commonSwiperConfig/);
  assert.match(src, /modules=\{\[Navigation, Autoplay, Keyboard\]\}/);
  assert.match(src, /prefers-reduced-motion: reduce/);
  assert.match(src, /aria-label="Previous articles"/);
  assert.match(src, /aria-label="Next articles"/);
  assert.match(src, /loading=\{index < 3 \? 'eager' : 'lazy'\}/);
  assert.match(src, /\bfill\b/);
  assert.match(src, /aspect-\[5\/3\]/);
  assert.doesNotMatch(src, /isFallbackImage/);
  assert.doesNotMatch(src, /aspect-\[1200\/630\]/);
  assert.match(src, /object-contain/);
  assert.match(src, /bg-white/);
  assert.doesNotMatch(src, /aspect-\[1\.4\]/);
  assert.doesNotMatch(src, /object-cover/);
  assert.doesNotMatch(src, /group-hover:scale-110/);
  assert.doesNotMatch(src, /whileInView/);
  assert.doesNotMatch(src, /\/images\/logo\.png/);
});
