// Regression test for horizontal Featured article card vertical alignment on /blogs.
// Run: npx tsx --test tests/blog-featured-alignment.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOG_INDEX_PATH = path.join(ROOT, 'components/blog/BlogIndex.tsx');

test('Featured article card uses flex-col stretch on desktop, self-start image, and mt-auto Read More alignment', () => {
  const src = fs.readFileSync(BLOG_INDEX_PATH, 'utf8');

  // Preserve 2-column grid layout & natural image aspect ratio without fixed pixel heights
  assert.match(src, /className="container-custom grid grid-cols-1 lg:grid-cols-2 gap-12"/);
  assert.match(src, /className="rounded-box-lg self-start"/);

  // Content column uses flex-col stretching to image height with Read More pinned at bottom on desktop
  assert.match(src, /<div className="flex flex-col lg:h-full">/);
  assert.match(
    src,
    /className="text-accent hover:text-primary transition-colors font-bold self-start inline-block mt-4 lg:mt-auto lg:pt-4"/,
  );
  // Consistency with Trending cards on /blogs
  assert.match(src, /text-accent hover:text-primary/);

  // Do not introduce fixed pixel height classes on the featured column
  assert.doesNotMatch(src, /h-\[\d+px\]/);
});
