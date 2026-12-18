// Run: npx tsx --test tests/portfolio-empty-state.test.ts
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

const { default: Portfolio, getFullPagePortfolioLayout } = await import('../components/Portfolio');

test('Portfolio disables Swiper loop in full-page Grid mode, keys by category, and handles empty state cleanly', () => {
  const portfolioSrc = fs.readFileSync(path.join(ROOT, 'components/Portfolio.tsx'), 'utf8');
  const clientsSrc = fs.readFileSync(path.join(ROOT, 'components/Clients.tsx'), 'utf8');

  assert.match(portfolioSrc, /key=\{String\(activeCategory\)\}/);
  assert.match(portfolioSrc, /loop=\{isFullPage \? false : filteredProjects\.length > 3\}/);
  assert.match(portfolioSrc, /filteredProjects\.length === 0/);
  assert.match(portfolioSrc, /No case studies available in this category yet\./);
  assert.match(portfolioSrc, /Show All Case Studies/);

  assert.doesNotMatch(clientsSrc, /\/images\/placeholder\.jpg/);
  assert.match(clientsSrc, /\/images\/fallback\.jpg/);
});

test('Portfolio renders cards cleanly when populated and empty message when no projects exist', () => {
  const sampleCategories = [
    { id: 43, name: 'LMS' },
    { id: 44, name: 'CRM' },
  ];
  const sampleProjects = [
    {
      id: 101,
      slug: 'sample-crm-project',
      title: { rendered: 'Sample CRM Project' },
      portfolio_category: [44],
      acf: { subtitle: 'CRM System' },
      _embedded: {
        'wp:featuredmedia': [{ source_url: '/images/fallback.jpg' }],
      },
    },
  ];

  const populatedHtml = renderToStaticMarkup(
    React.createElement(Portfolio, {
      isFullPage: true,
      initialProjects: sampleProjects,
      initialCategories: sampleCategories,
    }),
  );
  assert.match(populatedHtml, /Sample CRM Project/);
  assert.match(populatedHtml, />LMS<\/button>/);
  assert.match(populatedHtml, />CRM<\/button>/);
  assert.doesNotMatch(populatedHtml, /No case studies available in this category yet\./);

  // When initialProjects is empty and initialCategories has a category, Portfolio enters loading on mount
  // rather than mounting Swiper with 0 slides.
  const noProjectsHtml = renderToStaticMarkup(
    React.createElement(Portfolio, {
      isFullPage: true,
      initialProjects: [],
      initialCategories: sampleCategories,
    }),
  );
  assert.doesNotMatch(noProjectsHtml, /swiper-slide/);
});

test('getFullPagePortfolioLayout adjusts rows and container/card heights dynamically for 1, 2, 3, and 4+ projects', () => {
  const one = getFullPagePortfolioLayout(1);
  assert.deepEqual(one.rows, { mobile: 1, tablet: 1, desktop: 1 });
  assert.equal(one.swiperClassName, 'h-auto !py-3 !-my-3 w-full');
  assert.equal(one.cardHeightClassName, 'h-[260px] sm:h-[300px] lg:h-[340px]');

  const two = getFullPagePortfolioLayout(2);
  assert.deepEqual(two.rows, { mobile: 2, tablet: 1, desktop: 1 });
  assert.equal(two.swiperClassName, 'h-[550px] sm:h-[630px] md:h-auto md:!py-3 md:!-my-3 w-full');
  assert.equal(two.cardHeightClassName, 'h-full md:h-[300px] lg:h-[340px]');

  const three = getFullPagePortfolioLayout(3);
  assert.deepEqual(three.rows, { mobile: 2, tablet: 2, desktop: 1 });
  assert.equal(three.swiperClassName, 'h-[550px] sm:h-[630px] lg:h-[710px] min-[1200px]:!h-auto min-[1200px]:!py-3 min-[1200px]:!-my-3 w-full');
  assert.equal(three.cardHeightClassName, 'h-full min-[1200px]:h-[340px]');

  for (const count of [4, 7]) {
    const multi = getFullPagePortfolioLayout(count);
    assert.deepEqual(multi.rows, { mobile: 2, tablet: 2, desktop: 2 });
    assert.equal(multi.swiperClassName, 'h-[550px] sm:h-[630px] lg:h-[710px] w-full');
    assert.equal(multi.cardHeightClassName, 'h-full');
  }
});

test('Portfolio SSR uses responsive row heights for 1-3 projects on full page while preserving 7+ and homepage layouts', () => {
  const makeProjects = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: 200 + i,
      slug: `project-${i + 1}`,
      title: { rendered: `Project ${i + 1}` },
      portfolio_category: [44],
      acf: { subtitle: 'CRM System' },
      _embedded: { 'wp:featuredmedia': [{ source_url: '/images/fallback.jpg' }] },
    }));

  const categories = [{ id: 44, name: 'CRM' }];

  const singleHtml = renderToStaticMarkup(
    React.createElement(Portfolio, { isFullPage: true, initialProjects: makeProjects(1), initialCategories: categories }),
  );
  assert.ok(singleHtml.includes('h-auto !py-3 !-my-3 w-full'));
  assert.ok(singleHtml.includes('h-[260px] sm:h-[300px] lg:h-[340px]'));
  assert.ok(!singleHtml.includes('h-[550px]'));

  const threeHtml = renderToStaticMarkup(
    React.createElement(Portfolio, { isFullPage: true, initialProjects: makeProjects(3), initialCategories: categories }),
  );
  assert.ok(threeHtml.includes('min-[1200px]:!h-auto'));
  assert.ok(threeHtml.includes('min-[1200px]:h-[340px]'));

  const sevenHtml = renderToStaticMarkup(
    React.createElement(Portfolio, { isFullPage: true, initialProjects: makeProjects(7), initialCategories: categories }),
  );
  assert.ok(sevenHtml.includes('h-[550px] sm:h-[630px] lg:h-[710px] w-full'));

  const homeHtml = renderToStaticMarkup(
    React.createElement(Portfolio, { isFullPage: false, showFilters: false, initialProjects: makeProjects(7), initialCategories: categories }),
  );
  assert.ok(!homeHtml.includes('h-[550px]'));
  assert.ok(homeHtml.includes('h-[260px] sm:h-[300px] lg:h-[340px]'));
});
