// Navbar light-header route detection tests (HIGH-04).
// Run: npx tsx --test tests/navbar-light-route.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { createRequire, registerHooks } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

let currentPathname = '/';

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('next/navigation') || url.endsWith('next/navigation.js')) {
      return {
        format: 'module',
        source: `
          export function usePathname() { return globalThis.__TEST_NAVBAR_PATHNAME__ ?? '/'; }
        `,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const { default: Navbar, isLightNavbarRoute } = await import('../components/Navbar');

test('isLightNavbarRoute matches /blogs, /blogs/, and nested blog detail URLs', () => {
  assert.equal(isLightNavbarRoute('/blogs'), true);
  assert.equal(isLightNavbarRoute('/blogs/'), true);
  assert.equal(isLightNavbarRoute('/blogs/website-design/example-post'), true);
  assert.equal(isLightNavbarRoute('/blogs/seo/what-does-a-complete-seo-strategy-include'), true);
  assert.equal(isLightNavbarRoute('/blogs/app/how-to-plan-a-mobile-app'), true);
  assert.equal(isLightNavbarRoute('/blogs/digital-marketing/nested/example'), true);
});

test('isLightNavbarRoute excludes category archives, prefix false positives, /blog/, and non-blog routes', () => {
  assert.equal(isLightNavbarRoute('/blogs/category'), false);
  assert.equal(isLightNavbarRoute('/blogs/category/'), false);
  assert.equal(isLightNavbarRoute('/blogs/category/seo'), false);
  assert.equal(isLightNavbarRoute('/blogs/category/website-design'), false);

  assert.equal(isLightNavbarRoute('/blogs-old'), false);
  assert.equal(isLightNavbarRoute('/blogs-archive/example'), false);
  assert.equal(isLightNavbarRoute('/blog'), false);
  assert.equal(isLightNavbarRoute('/blog/'), false);
  assert.equal(isLightNavbarRoute('/blog/example-post'), false);

  assert.equal(isLightNavbarRoute('/'), false);
  assert.equal(isLightNavbarRoute('/about-us'), false);
  assert.equal(isLightNavbarRoute('/services'), false);
  assert.equal(isLightNavbarRoute('/seo'), false);
  assert.equal(isLightNavbarRoute('/portfolio'), false);
  assert.equal(isLightNavbarRoute('/contact-us'), false);
  assert.equal(isLightNavbarRoute('/careers'), false);
  assert.equal(isLightNavbarRoute(''), false);
  assert.equal(isLightNavbarRoute(null), false);
  assert.equal(isLightNavbarRoute(undefined), false);
});

test('Navbar renders light bar, dark desktop links, and dark mobile hamburger icon on blog listing/detail routes at scroll top', () => {
  const sampleMenu = [
    { id: '1', title: 'Home', url: '/', parent: '0' },
    { id: '2', title: 'Blogs', url: '/blogs', parent: '0' },
  ];

  const extractMobileToggleSvg = (html: string) =>
    html.match(/<button[^>]*aria-label="Open menu"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)?.[1] || '';

  for (const lightPath of ['/blogs', '/blogs/', '/blogs/website-design/example-post']) {
    (globalThis as any).__TEST_NAVBAR_PATHNAME__ = lightPath;
    const html = renderToStaticMarkup(React.createElement(Navbar, { initialMenu: sampleMenu }));
    assert.match(html, /bg-white\/90/, `expected light nav bar on ${lightPath}`);
    assert.match(html, /text-dark/, `expected dark link text on ${lightPath}`);

    const menuSvg = extractMobileToggleSvg(html);
    assert.ok(menuSvg, `expected mobile toggle SVG on ${lightPath}`);
    assert.match(menuSvg, /class="[^"]*text-dark w-7 h-7[^"]*"/, `expected dark hamburger icon on ${lightPath}`);
    assert.doesNotMatch(menuSvg, /text-white/, `expected no white hamburger icon on ${lightPath}`);
  }

  for (const darkPath of ['/', '/blogs-old', '/blog/', '/blogs/category/seo', '/contact-us']) {
    (globalThis as any).__TEST_NAVBAR_PATHNAME__ = darkPath;
    const html = renderToStaticMarkup(React.createElement(Navbar, { initialMenu: sampleMenu }));
    assert.match(html, /bg-transparent/, `expected transparent nav bar on ${darkPath}`);
    assert.match(html, /text-white/, `expected white link text on ${darkPath}`);

    const menuSvg = extractMobileToggleSvg(html);
    assert.ok(menuSvg, `expected mobile toggle SVG on ${darkPath}`);
    assert.match(menuSvg, /class="[^"]*text-white w-7 h-7[^"]*"/, `expected white hamburger icon on ${darkPath}`);
  }

  const src = fs.readFileSync(path.join(ROOT, 'components/Navbar.tsx'), 'utf8');
  assert.match(src, /const isLightPage = isLightNavbarRoute\(pathname\);/);
  assert.doesNotMatch(src, /pathname\.includes\('\/blog\/'\)/);
  // Scrolled state uses the same (isScrolled || isLightPage) guard so any route gets text-dark after scrolling.
  assert.match(src, /<Menu className=\{\(isScrolled \|\| isLightPage\) \? "text-dark w-7 h-7" : "text-white w-7 h-7"\} \/>/);
});
