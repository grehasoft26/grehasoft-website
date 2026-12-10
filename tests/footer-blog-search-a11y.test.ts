// Footer social links and the blog category search input have accessible names.
// Run: npx tsx --test tests/footer-blog-search-a11y.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
// @ts-expect-error -- react-dom/server has no @types/react-dom installed
import { renderToStaticMarkup } from 'react-dom/server';
import Footer from '../components/Footer';

const footerData = {
  description: 'd', phone: '+918921540183', email: 'info@grehasoft.com', address: 'Kochi',
  facebook: 'https://www.facebook.com/grehasoft/', twitter: 'https://x.com/grehasoft', instagram: 'https://www.instagram.com/grehasoft/',
  linkedin: 'https://www.linkedin.com/company/grehasoft/', pinterest: 'https://in.pinterest.com/grehasoft/', tumblr: 'https://www.tumblr.com/blog/grehasoft',
};

test('every footer social icon link has a "Visit Grehasoft on …" accessible name; icons are decorative', () => {
  const html = renderToStaticMarkup(React.createElement(Footer, { initialData: footerData, initialMenu: [] }));
  for (const [name, url] of [['Facebook', footerData.facebook], ['X', footerData.twitter], ['Instagram', footerData.instagram], ['LinkedIn', footerData.linkedin], ['Pinterest', footerData.pinterest], ['Tumblr', footerData.tumblr]]) {
    const link = (html.match(new RegExp(`<a[^>]*href="${url.replace(/[.?/]/g, '\\$&')}"[^>]*>[\\s\\S]*?</a>`)) || [''])[0];
    assert.ok(link, name);
    assert.ok(link.includes(`aria-label="Visit Grehasoft on ${name} (opens in a new tab)"`), name);
    assert.ok(/<svg[^>]*aria-hidden="true"/.test(link), `${name} icon hidden from assistive tech`);
  }
});

test('blog category search input has an aria-label (not only a placeholder)', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'app/blogs/category/[slug]/page.tsx'), 'utf8');
  const input = (src.match(/<input[\s\S]*?\/>/) || [''])[0];
  assert.ok(input.includes('aria-label="Search blog posts"'));
  assert.ok(input.includes('placeholder="Search blog posts..."'));
});
