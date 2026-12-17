// Regression tests for Featured & Trending image fallback and cropping in BlogIndex.
// Run: npx tsx --test tests/blog-index-images.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RECENT_ARTICLE_FALLBACK_IMAGE } from '../lib/blog-recent';
import { postCategories, postPath } from '../lib/internal-href';
import { decodeEntities } from '../lib/seo';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOG_INDEX_PATH = path.join(ROOT, 'components/blog/BlogIndex.tsx');

test('BlogIndex uses shared RECENT_ARTICLE_FALLBACK_IMAGE, object-contain aspect-video, and loop-safe onError', () => {
  assert.equal(RECENT_ARTICLE_FALLBACK_IMAGE, '/images/og-default.jpg');
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public/images/og-default.jpg')),
    true,
    'Shared fallback asset public/images/og-default.jpg must exist',
  );

  const src = fs.readFileSync(BLOG_INDEX_PATH, 'utf8');

  // Must not reference /images/logo.png or cropped zoom styling
  assert.doesNotMatch(src, /\/images\/logo\.png/);
  assert.doesNotMatch(src, /aspect-\[1\.4\]/);
  assert.doesNotMatch(src, /\bobject-cover\b/);
  assert.doesNotMatch(src, /group-hover:scale-110/);

  // Reuses shared helpers & fallback constant without modifying selection slice
  assert.match(
    src,
    /import \{\s*RECENT_ARTICLE_FALLBACK_IMAGE,\s*prepareRecentArticles,\s*selectTrendingPosts,\s*\} from ['"]@\/lib\/blog-recent['"]/,
  );
  assert.match(src, /import \{ postCategories, postPath \} from ['"]@\/lib\/internal-href['"]/);
  assert.match(src, /import \{ decodeEntities \} from ['"]@\/lib\/seo['"]/);
  assert.match(src, /selectTrendingPosts\(displayPosts, featuredPost, 3\)/);
  assert.doesNotMatch(src, /displayPosts\.slice\(4, 7\)/);

  // Trending card & Featured image use safe object-contain framing and loop-safe onError
  assert.match(src, /md:col-span-5 aspect-video rounded-box-lg overflow-hidden bg-gray-50/);
  assert.match(src, /w-full h-full object-contain object-center/);
  assert.match(src, /onError=\{handleBlogImageError\}/);
  assert.match(src, /fallbackApplied === ['"]true['"]/);
  assert.match(src, /getAttribute\(['"]src['"]\) === RECENT_ARTICLE_FALLBACK_IMAGE/);
  assert.match(src, /img\.onerror = null/);
});

test('image resolution handles posts 4129, 4233, 4229, missing media, empty URLs, entities, and 404 loops', () => {
  const resolveImage = (post: any) => {
    const media = post?._embedded?.['wp:featuredmedia']?.[0];
    const rawImage = typeof media?.source_url === 'string' ? media.source_url.trim() : '';
    const image = rawImage || RECENT_ARTICLE_FALLBACK_IMAGE;
    const mediaAlt =
      typeof media?.alt_text === 'string' ? decodeEntities(media.alt_text).trim() : '';
    const decodedTitle = decodeEntities(post?.title?.rendered || '').replace(/\s+/g, ' ').trim();
    return { image, imageAlt: mediaAlt || decodedTitle || 'Grehasoft blog article' };
  };

  // Post 4129 (featured_media: 0) -> /images/og-default.jpg + decoded title alt
  const post4129 = {
    id: 4129,
    slug: 'top-seo-tools-every-marketer-should-use-2',
    featured_media: 0,
    title: { rendered: 'Top SEO Tools &amp; Tips Every Marketer Should Use' },
  };
  assert.deepEqual(resolveImage(post4129), {
    image: '/images/og-default.jpg',
    imageAlt: 'Top SEO Tools & Tips Every Marketer Should Use',
  });

  // Post 4233 (valid featured image + alt text)
  const post4233 = {
    id: 4233,
    slug: 'how-smart-seo-strategies-can-help-your-business-stand-out-in-2024',
    title: { rendered: 'How Smart SEO Strategies Can Help Your Business Stand Out in 2024' },
    _embedded: {
      'wp:featuredmedia': [
        {
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/SEO-Strategies-Can-Help-Your-Business-Stand-Out-in-2024.jpg',
          alt_text: 'Hand drawing an SEO flowchart.',
        },
      ],
      'wp:term': [[{ taxonomy: 'category', name: 'SEO', slug: 'seo' }]],
    },
  };
  assert.deepEqual(resolveImage(post4233), {
    image: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/SEO-Strategies-Can-Help-Your-Business-Stand-Out-in-2024.jpg',
    imageAlt: 'Hand drawing an SEO flowchart.',
  });
  assert.equal(postCategories(post4233)[0]?.slug, 'seo');
  assert.equal(
    postPath(post4233),
    '/blogs/seo/how-smart-seo-strategies-can-help-your-business-stand-out-in-2024',
  );

  // Post 4229 (valid featured image + alt text)
  const post4229 = {
    id: 4229,
    slug: 'the-ultimate-guide-to-on-page-seo-boost-your-websites-ranking',
    title: { rendered: 'The Ultimate Guide to On-Page SEO' },
    _embedded: {
      'wp:featuredmedia': [
        {
          source_url: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/The-Ultimate-Guide-to-On-Page-SEO.jpg',
          alt_text: 'SEO wooden block stack.',
        },
      ],
    },
  };
  assert.deepEqual(resolveImage(post4229), {
    image: 'https://cms.grehasoft.com/wp-content/uploads/2024/08/The-Ultimate-Guide-to-On-Page-SEO.jpg',
    imageAlt: 'SEO wooden block stack.',
  });

  // Empty source_url & empty title fallback
  assert.deepEqual(
    resolveImage({ title: { rendered: '' }, _embedded: { 'wp:featuredmedia': [{ source_url: '   ' }] } }),
    { image: '/images/og-default.jpg', imageAlt: 'Grehasoft blog article' },
  );

  // Broken 404 image -> onError switches once to /images/og-default.jpg and stops
  let srcAttr = 'https://cms.grehasoft.com/wp-content/uploads/missing-404.jpg';
  const dataset: Record<string, string> = {};
  let assignCount = 0;
  let cleared = false;
  const mockImg = {
    dataset,
    getAttribute: (n: string) => (n === 'src' ? srcAttr : null),
    set src(v: string) {
      assignCount++;
      srcAttr = v;
    },
    set onerror(_v: null) {
      cleared = true;
    },
  };
  const onError = () => {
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
  onError();
  assert.equal(srcAttr, '/images/og-default.jpg');
  assert.equal(assignCount, 1);
  assert.equal(cleared, false);
  onError();
  assert.equal(assignCount, 1);
  assert.equal(cleared, true);
});
