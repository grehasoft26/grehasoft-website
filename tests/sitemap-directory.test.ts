import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPublishedBlogLinks,
  createPublishedPortfolioLinks,
  createPublishedServiceLinks,
  deduplicateSitemapSections,
  type SitemapSection,
} from '../lib/sitemap-directory';

test('published services use decoded WordPress titles and canonical service paths', () => {
  const links = createPublishedServiceLinks([
    {
      status: 'publish',
      slug: 'api-development-integration',
      title: { rendered: 'API Integration Services' },
      acf: { custom_slug: 'api-development-integration' },
    },
    {
      status: 'draft',
      slug: 'unpublished-service',
      title: { rendered: 'Unpublished Service' },
    },
    {
      status: 'publish',
      slug: 'brochure-flyer-design',
      title: { rendered: 'Brochure &#038; Flyer Design' },
    },
    {
      status: 'publish',
      slug: 'static-html-websites',
      title: { rendered: 'Static  Website Development' },
    },
  ]);

  assert.deepEqual(links, [
    { name: 'API Integration Services', href: '/api-integration' },
    { name: 'Brochure & Flyer Design', href: '/brochure-flyer-design' },
    { name: 'Static Website Development', href: '/static-html-websites' },
  ]);
});

test('published blog posts use their canonical category path and decoded title', () => {
  const links = createPublishedBlogLinks([
    {
      status: 'publish',
      slug: 'marketing-strategy',
      title: { rendered: 'Let&#8217;s Talk Marketing' },
      _embedded: {
        'wp:term': [[
          { taxonomy: 'category', slug: 'digital-marketing' },
          { taxonomy: 'category', slug: 'business' },
        ]],
      },
    },
    {
      status: 'publish',
      slug: 'uncategorized-post',
      title: { rendered: 'An uncategorized post' },
    },
    {
      status: 'private',
      slug: 'private-post',
      title: { rendered: 'Private post' },
    },
  ]);

  assert.deepEqual(links, [
    { name: 'Let’s Talk Marketing', href: '/blogs/digital-marketing/marketing-strategy' },
    { name: 'An uncategorized post', href: '/blogs/uncategorized/uncategorized-post' },
  ]);
});

test('published portfolio projects use the canonical portfolio route', () => {
  const links = createPublishedPortfolioLinks([
    {
      status: 'publish',
      slug: 'grehasoft-crm-sales-management-system',
      title: { rendered: 'Grehasoft CRM &amp; Sales Management System' },
    },
    {
      status: 'draft',
      slug: 'draft-project',
      title: { rendered: 'Draft project' },
    },
  ]);

  assert.deepEqual(links, [
    {
      name: 'Grehasoft CRM & Sales Management System',
      href: '/portfolio/grehasoft-crm-sales-management-system',
    },
  ]);
});

test('duplicate URLs are retained only once across sitemap sections', () => {
  const section = (title: string, name: string): SitemapSection => ({
    title,
    icon: 'map',
    iconClassName: 'text-blue-500',
    description: '',
    links: [{ name, href: '/blogs/seo/post' }],
  });

  const result = deduplicateSitemapSections([
    section('First', 'First title'),
    section('Second', 'Second title'),
  ]);

  assert.equal(result.sections[0].links.length, 1);
  assert.equal(result.sections[1].links.length, 0);
  assert.deepEqual(result.duplicateHrefs, ['/blogs/seo/post']);
});

test('invalid published records fail explicitly rather than disappearing from the directory', () => {
  assert.throws(
    () => createPublishedBlogLinks([{ status: 'publish', slug: 'missing-title' }]),
    /missing a title/,
  );
});

test('deduplication preserves section layout flags such as linkColumns and fullWidth', () => {
  const result = deduplicateSitemapSections([
    {
      title: 'Blog Posts',
      icon: 'map',
      iconClassName: 'w-5 h-5 text-blue-500',
      description: 'Published articles and insights.',
      links: [
        { name: 'Post 1', href: '/blogs/seo/post-1' },
        { name: 'Post 2', href: '/blogs/seo/post-2' },
      ],
      linkColumns: 3,
      fullWidth: true,
    },
  ]);

  assert.equal(result.sections[0].linkColumns, 3);
  assert.equal(result.sections[0].fullWidth, true);
  assert.equal(result.sections[0].links.length, 2);
});
