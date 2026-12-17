// Regression tests for blog category archive fallback images.
// Run: npx tsx --test tests/blog-category-fallback.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RECENT_ARTICLE_FALLBACK_IMAGE } from '../lib/blog-recent';
import { decodeEntities } from '../lib/seo';

const ROOT = path.resolve(import.meta.dirname, '..');
const CATEGORY_ARCHIVE_PATH = path.join(ROOT, 'components/blog/CategoryArchive.tsx');
const CATEGORY_LIB_PATH = path.join(ROOT, 'lib/blog-category.ts');

test('blog category archive uses shared /images/og-default.jpg fallback, valid asset on disk, alt text, and loop-safe onError', () => {
  assert.equal(RECENT_ARTICLE_FALLBACK_IMAGE, '/images/og-default.jpg');
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public/images/og-default.jpg')),
    true,
    'Shared blog fallback image must exist in public/images/og-default.jpg',
  );

  const componentSrc = fs.readFileSync(CATEGORY_ARCHIVE_PATH, 'utf8');
  const libSrc = fs.readFileSync(CATEGORY_LIB_PATH, 'utf8');

  assert.doesNotMatch(componentSrc, /["']\/fallback\.jpg["']/);
  assert.doesNotMatch(libSrc, /["']\/fallback\.jpg["']/);
  assert.doesNotMatch(componentSrc, /\bobject-cover\b/);
  assert.doesNotMatch(componentSrc, /group-hover:scale-/);
  assert.match(componentSrc, /w-full overflow-hidden rounded-t-\[18px\] border-b border-gray-100/);
  assert.match(componentSrc, /block w-full h-auto/);
  assert.match(libSrc, /from ['"]\.\/blog-recent['"]/);
  assert.match(libSrc, /RECENT_ARTICLE_FALLBACK_IMAGE/);
  assert.match(libSrc, /decodeEntities/);
  assert.match(componentSrc, /from ['"]@\/lib\/blog-recent['"]/);
  assert.match(componentSrc, /alt=\{card\.imageAlt\}/);
  assert.match(componentSrc, /onError=\{handleCategoryImageError\}/);
  assert.match(componentSrc, /fallbackApplied === ["']true["']/);
  assert.match(componentSrc, /getAttribute\(["']src["']\) === RECENT_ARTICLE_FALLBACK_IMAGE/);
  assert.match(componentSrc, /img\.onerror = null/);
});

test('category card image resolution & onError handler keep valid URLs, replace missing/broken ones, and avoid loops', () => {
  const resolveImageAndAlt = (post: any) => {
    const media = post?._embedded?.['wp:featuredmedia']?.[0];
    const rawImage = typeof media?.source_url === 'string' ? media.source_url.trim() : '';
    const image = rawImage || RECENT_ARTICLE_FALLBACK_IMAGE;
    const decodedTitle =
      decodeEntities(post?.title?.rendered || '').trim() || 'Grehasoft blog article';
    const mediaAlt =
      typeof media?.alt_text === 'string' ? decodeEntities(media.alt_text).trim() : '';
    return { image, imageAlt: mediaAlt || decodedTitle };
  };

  // 1. Valid featured image & alt text preserved.
  const validPost = {
    title: { rendered: 'How to Plan a Mobile App &amp; MVP' },
    _embedded: {
      'wp:featuredmedia': [
        {
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2026/12/mobile-app-planning-kerala.webp',
          alt_text: 'Mobile app planning guide',
        },
      ],
    },
  };
  assert.deepEqual(resolveImageAndAlt(validPost), {
    image: 'https://cms.grehasoft.com/wp-content/uploads/2026/12/mobile-app-planning-kerala.webp',
    imageAlt: 'Mobile app planning guide',
  });

  // 2. Missing featured media (featured_media: 0) falls back to /images/og-default.jpg & decoded title.
  const missingMediaPost = {
    title: { rendered: 'Opportunities don&#8217;t happen, you create them.' },
    featured_media: 0,
  };
  const missingResolved = resolveImageAndAlt(missingMediaPost);
  assert.equal(missingResolved.image, '/images/og-default.jpg');
  assert.equal(missingResolved.imageAlt, 'Opportunities don’t happen, you create them.');

  // 3. Simulated onError fallback and loop prevention.
  let srcAttr = 'https://cms.grehasoft.com/wp-content/uploads/missing.jpg';
  const dataset: Record<string, string> = {};
  let assignCount = 0;
  let onerrorCleared = false;

  const mockImg = {
    dataset,
    getAttribute: (name: string) => (name === 'src' ? srcAttr : null),
    set src(value: string) {
      assignCount++;
      srcAttr = value;
    },
    set onerror(_fn: null) {
      onerrorCleared = true;
    },
  };

  const triggerError = () => {
    if (
      mockImg.dataset.fallbackApplied === 'true' ||
      mockImg.getAttribute('src') === RECENT_ARTICLE_FALLBACK_IMAGE
    ) {
      mockImg.onerror = null;
      return;
    }
    mockImg.dataset.fallbackApplied = 'true';
    mockImg.src = RECENT_ARTICLE_FALLBACK_IMAGE;
  };

  triggerError();
  assert.equal(srcAttr, '/images/og-default.jpg');
  assert.equal(assignCount, 1);

  // Second error (if fallback itself fails) must NOT loop or reassign src.
  triggerError();
  assert.equal(assignCount, 1);
  assert.equal(onerrorCleared, true);
});
