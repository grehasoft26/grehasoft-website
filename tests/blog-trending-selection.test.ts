// Unit and regression tests for Trending Articles latest-3 selection logic.
// Run: npx tsx --test tests/blog-trending-selection.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { selectTrendingPosts } from '../lib/blog-recent';

const ROOT = path.resolve(import.meta.dirname, '..');

function makePost(id: number, date: string, status: string = 'publish', slug?: string) {
  return {
    id,
    slug: slug || `post-${id}`,
    status,
    date,
    title: { rendered: `Post ${id}` },
    excerpt: { rendered: `<p>Excerpt ${id}</p>` },
  };
}

test('selectTrendingPosts selects the latest 3 published posts sorted descending by date', () => {
  const featured = makePost(100, '2026-12-17T12:00:00');
  // Intentionally unsorted order with older posts before newer ones
  const posts = [
    featured,
    makePost(10, '2026-12-10T09:00:00'),
    makePost(12, '2026-12-16T09:00:00'),
    makePost(11, '2026-12-14T09:00:00'),
    makePost(13, '2026-12-17T10:00:00'),
  ];

  const selected = selectTrendingPosts(posts, featured, 3);
  assert.deepEqual(
    selected.map((p) => p.id),
    [13, 12, 11],
  );
});

test('selectTrendingPosts excludes draft/unpublished posts and excludes the Featured Article', () => {
  const featured = makePost(200, '2026-12-17T12:00:00');
  const posts = [
    featured,
    makePost(201, '2026-12-17T11:50:00', 'draft'),
    makePost(202, '2026-12-17T11:40:00', 'trash'),
    makePost(203, '2026-12-17T11:30:00', 'publish'),
    makePost(204, '2026-12-17T11:20:00', 'publish'),
    makePost(205, '2026-12-17T11:10:00', 'private'),
    makePost(206, '2026-12-17T11:00:00', 'publish'),
    makePost(207, '2026-12-17T10:00:00', 'publish'),
  ];

  const selected = selectTrendingPosts(posts, featured, 3);
  assert.deepEqual(
    selected.map((p) => p.id),
    [203, 204, 206],
  );
  assert.equal(selected.some((p) => p.id === featured.id), false);
});

test('selectTrendingPosts deduplicates repeated posts and shifts cleanly when a newer article publishes', () => {
  const p1 = makePost(1, '2026-12-14T10:00:00');
  const p2 = makePost(2, '2026-12-15T10:00:00');
  const p3 = makePost(3, '2026-12-16T10:00:00');
  const p4 = makePost(4, '2026-12-17T10:00:00');
  const p5 = makePost(5, '2026-12-17T11:00:00'); // new publish becomes Featured

  const before = [p4, p3, p2, p2, p1];
  assert.deepEqual(
    selectTrendingPosts(before, p4, 3).map((p) => p.id),
    [3, 2, 1],
  );

  // Publishing p5 moves p5 -> Featured, p4 -> Trending #1, and pushes p1 down out of Trending
  const after = [p5, p4, p3, p2, p1];
  assert.deepEqual(
    selectTrendingPosts(after, p5, 3).map((p) => p.id),
    [4, 3, 2],
  );
});

test('selectTrendingPosts returns only available eligible posts when fewer than 3 exist', () => {
  const featured = makePost(1, '2026-12-17T12:00:00');
  assert.deepEqual(selectTrendingPosts([featured], featured, 3), []);

  const twoMore = [
    featured,
    makePost(2, '2026-12-16T12:00:00'),
    makePost(3, '2026-12-15T12:00:00', 'draft'),
    makePost(4, '2026-12-14T12:00:00'),
  ];
  assert.deepEqual(
    selectTrendingPosts(twoMore, featured, 3).map((p) => p.id),
    [2, 4],
  );
});

test('BlogIndex preserves Trending styling, fallback handling, and does not use random/ACF/slice(4, 7)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'components/blog/BlogIndex.tsx'), 'utf8');
  assert.match(src, /selectTrendingPosts\(displayPosts, featuredPost, 3\)/);
  assert.doesNotMatch(src, /Math\.random/);
  assert.doesNotMatch(src, /displayPosts\.slice\(4, 7\)/);
  assert.match(src, /RECENT_ARTICLE_FALLBACK_IMAGE/);
  assert.match(src, /TrendingArticleCard/);
});
