// Accessibility regression tests for HIGH-03 controls: Portfolio arrows, Contact Maps iframe, and Navbar mobile submenu toggles.
// Run: npx tsx --test tests/accessibility-controls.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';
import React from 'react';
import { makeNextImageRenderable } from './support/next-image';

makeNextImageRenderable();

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.module.css')) {
      return {
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, key) => String(key) });',
        shortCircuit: true,
      };
    }
    if (url.endsWith('.css')) {
      return { format: 'module', source: 'export default {};', shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { default: Portfolio } = await import('../components/Portfolio');

test('Portfolio navigation buttons render type="button" and descriptive aria-labels with hidden arrow icons', () => {
  const html = renderToStaticMarkup(
    React.createElement(Portfolio, {
      initialProjects: [
        {
          id: 1,
          slug: 'sample-project',
          title: { rendered: 'Sample Project' },
          acf: { subtitle: 'Web App' },
        },
      ],
    }),
  );

  assert.match(html, /<button[^>]*type="button"[^>]*aria-label="Previous portfolio projects"[^>]*portfolio-prev/);
  assert.match(html, /<button[^>]*type="button"[^>]*aria-label="Next portfolio projects"[^>]*portfolio-next/);

  const prevButton = html.match(/<button[^>]*portfolio-prev[\s\S]*?<\/button>/)?.[0] || '';
  const nextButton = html.match(/<button[^>]*portfolio-next[\s\S]*?<\/button>/)?.[0] || '';
  assert.match(prevButton, /<svg[^>]*aria-hidden="true"/);
  assert.match(nextButton, /<svg[^>]*aria-hidden="true"/);
});

test('Contact page Google Maps iframe includes a descriptive title attribute', () => {
  const src = fs.readFileSync(path.join(ROOT, 'app/contact-us/page.tsx'), 'utf8');
  const iframe = src.match(/<iframe[\s\S]*?>/)?.[0] || '';
  assert.ok(iframe, 'Google Maps iframe should be present');
  assert.match(iframe, /title="Google Maps location of Grehasoft"/);
  assert.match(iframe, /src="https:\/\/www\.google\.com\/maps\/embed\?/);
});

test('Navbar mobile submenu toggle buttons expose type, aria-label, aria-expanded, and aria-controls', () => {
  const navbar = fs.readFileSync(path.join(ROOT, 'components/Navbar.tsx'), 'utf8');

  // Top-level mobile submenu button + panel
  assert.match(
    navbar,
    /type="button"\s+aria-label=\{openMenu\[item\.id\] \? `Collapse \$\{item\.title\} submenu` : `Expand \$\{item\.title\} submenu`\}\s+aria-expanded=\{Boolean\(openMenu\[item\.id\]\)\}\s+aria-controls=\{`mobile-submenu-\$\{item\.id\}`\}/,
  );
  assert.match(navbar, /<div id=\{`mobile-submenu-\$\{item\.id\}`\}/);

  // Nested mobile submenu button + panel
  assert.match(
    navbar,
    /type="button"\s+aria-label=\{openSubMenu\[sub\.id\] \? `Collapse \$\{sub\.title\} submenu` : `Expand \$\{sub\.title\} submenu`\}\s+aria-expanded=\{Boolean\(openSubMenu\[sub\.id\]\)\}\s+aria-controls=\{`mobile-sub-submenu-\$\{sub\.id\}`\}/,
  );
  assert.match(navbar, /<div id=\{`mobile-sub-submenu-\$\{sub\.id\}`\}/);
});
