// Phase 2 schema tests: breadcrumbs, WebPage, BlogPosting, CollectionPage and CreativeWork.
// Run: npx tsx --test tests/schema-phase2.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ORGANIZATION_ID,
  withServiceBreadcrumb,
  WEBSITE_ID,
  blogCategoryJsonLd,
  blogPostImage,
  blogPostingJsonLd,
  graphNodes,
  portfolioProjectJsonLd,
  postsInCategory,
  serviceBreadcrumbJsonLd,
  webPageNode,
} from '../lib/schema';
import { blogPostBreadcrumb, portfolioBreadcrumb } from '../lib/breadcrumbs';
import type { ServiceSection } from '../lib/service-sections/types';

const SITE = 'https://grehasoft.com';
const term = (slug: string, name: string) => ({ taxonomy: 'category', slug, name });
const post = (over: Record<string, unknown> = {}) => ({
  slug: 'my-post',
  title: { rendered: 'Top SEO Tools &#8211; 2024' },
  excerpt: { rendered: '<p>Short summary.</p>' },
  date_gmt: '2024-04-25T09:07:18',
  modified_gmt: '2024-05-01T10:00:00',
  _embedded: { 'wp:term': [[term('seo', 'SEO'), term('digital-marketing', 'Digital Marketing')]] },
  ...over,
});

/* ---------------------------------- WebPage ---------------------------------- */

test('webPageNode is part of the WebSite and links its breadcrumb and main entity', () => {
  assert.deepEqual(webPageNode({ url: `${SITE}/x`, name: 'X', breadcrumbId: `${SITE}/x#breadcrumb`, mainEntityId: `${SITE}/x#service` }), {
    '@type': 'WebPage',
    '@id': `${SITE}/x#webpage`,
    url: `${SITE}/x`,
    name: 'X',
    isPartOf: { '@id': WEBSITE_ID },
    breadcrumb: { '@id': `${SITE}/x#breadcrumb` },
    mainEntity: { '@id': `${SITE}/x#service` },
  });
  assert.equal(webPageNode({ url: `${SITE}/y`, type: 'CollectionPage' })['@type'], 'CollectionPage');
});

/* ---------------------------------- breadcrumbs ---------------------------------- */

test('blog post breadcrumb: Blogs › {route category} › {decoded post title}', () => {
  assert.deepEqual(blogPostBreadcrumb(post(), 'digital-marketing'), [
    { name: 'Blogs', href: '/blogs' },
    { name: 'Digital Marketing', href: '/blogs/category/digital-marketing' },
    { name: 'Top SEO Tools – 2024', href: '#' },
  ]);
  assert.equal(blogPostBreadcrumb(post(), 'unknown')[1].name, 'SEO', 'falls back to the first category');
  assert.deepEqual(blogPostBreadcrumb(post({ _embedded: {} })).map((i) => i.name), ['Blogs', 'Top SEO Tools – 2024']);
  assert.ok(!blogPostBreadcrumb(post()).some((i) => i.name === 'Details'));
});

test('portfolio breadcrumb: Portfolio › {decoded project title}', () => {
  assert.deepEqual(portfolioBreadcrumb({ title: { rendered: 'Krysta &amp; Co' } }), [
    { name: 'Portfolio', href: '/portfolio' },
    { name: 'Krysta & Co', href: '#' },
  ]);
  assert.equal(portfolioBreadcrumb({}).at(-1)?.name, 'Case Study');
});

test('the blog post and portfolio pages use the breadcrumb helpers (no "Details" label)', () => {
  const blog = fs.readFileSync('app/blogs/[category]/[slug]/page.tsx', 'utf8');
  const portfolio = fs.readFileSync('components/portfolio/CaseStudyDetail.tsx', 'utf8');
  assert.match(blog, /breadcrumb=\{blogPostBreadcrumb\(post, category\)\}/);
  assert.match(portfolio, /breadcrumb=\{portfolioBreadcrumb\(data\)\}/);
  assert.doesNotMatch(blog + portfolio, /name: ['"]Details['"]/);
});

const hero = (breadcrumb: { label: string; href: string }[]) =>
  ({ layout: 'service_hero', settings: { background: 'navy' }, h1: 'SEO', breadcrumb }) as unknown as ServiceSection;

test('service breadcrumb mirrors the hero breadcrumb and always ends at the page', () => {
  const list = serviceBreadcrumbJsonLd(
    [hero([{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: 'SEO &amp; Ads', href: '/old-seo-url' }])],
    '/seo',
  ) as Record<string, any>;
  assert.equal(list['@id'], `${SITE}/seo#breadcrumb`);
  assert.deepEqual(list.itemListElement.map((i: any) => [i.position, i.name, i.item]), [
    [1, 'Home', `${SITE}/`],
    [2, 'Services', `${SITE}/services`],
    [3, 'SEO & Ads', `${SITE}/seo`],
  ]);
});

test('service breadcrumb falls back to Home › {title} and is null without anything to show', () => {
  const list = serviceBreadcrumbJsonLd([], '/seo', 'SEO Services') as Record<string, any>;
  assert.deepEqual(list.itemListElement.map((i: any) => i.name), ['Home', 'SEO Services']);
  assert.equal(serviceBreadcrumbJsonLd([hero([])], '/seo'), null);
});

const trailOf = (docs: unknown[]) =>
  docs
    .flatMap((d) => graphNodes(d as never))
    .filter((n) => n['@type'] === 'BreadcrumbList')
    .map((n) => ({ id: n['@id'], names: (n.itemListElement as any[]).map((i) => i.name) }));
const heroSections = [hero([{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: 'SEO', href: '/seo' }])];

test('withServiceBreadcrumb replaces a hand-written BreadcrumbList in place, keeping its @id and every other node', () => {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${SITE}/seo#webpage`, breadcrumb: { '@id': `${SITE}/seo#crumbs` } },
      { '@type': 'Service', '@id': `${SITE}/seo#service`, name: 'SEO Services' },
      { '@type': 'BreadcrumbList', '@id': `${SITE}/seo#crumbs`, itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home' }, { '@type': 'ListItem', position: 2, name: 'SEO' }] },
    ],
  };
  const docs = withServiceBreadcrumb([graph], heroSections, `${SITE}/seo`);
  assert.equal(docs.length, 1);
  assert.deepEqual(trailOf(docs), [{ id: `${SITE}/seo#crumbs`, names: ['Home', 'Services', 'SEO'] }]);
  const nodes = graphNodes(docs[0]);
  assert.deepEqual(nodes.slice(0, 2), graph['@graph'].slice(0, 2), 'other nodes unchanged');
  assert.equal((graph['@graph'][2].itemListElement as unknown[]).length, 2, 'input is not mutated');
});

test('withServiceBreadcrumb adds the trail when there is none, keeps one when there are several, and leaves pages without a trail alone', () => {
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [] };
  const added = withServiceBreadcrumb([faq, null], heroSections, `${SITE}/seo`);
  assert.equal(added.length, 2);
  assert.deepEqual(trailOf(added), [{ id: `${SITE}/seo#breadcrumb`, names: ['Home', 'Services', 'SEO'] }]);

  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [] };
  assert.equal(trailOf(withServiceBreadcrumb([crumbs, { ...crumbs }], heroSections, `${SITE}/seo`)).length, 1);

  assert.deepEqual(withServiceBreadcrumb([faq], [], `${SITE}/seo`), [faq], 'no hero breadcrumb and no fallback');
});

test('every production service route builds the BreadcrumbList with the same hero-based helper', () => {
  const route = fs.readFileSync('app/[slug]/page.tsx', 'utf8');
  assert.match(route, /withServiceBreadcrumb\(\s*withVisibleFaqs\(acfSchema, faqItemsFromSections\(flexible\.sections\), pageUrl, `service\/\$\{slug\}`\),\s*flexible\.sections,\s*pageUrl,\s*service\?\.title\?\.rendered,?\s*\)/);
  // Service pages that have their own static production route instead of app/[slug].
  const staticServiceRoutes = ['ai-marketing-service-agency', 'google-business-profile', 'lead-generation-services'];
  for (const dir of staticServiceRoutes) {
    const src = fs.readFileSync(`app/${dir}/page.tsx`, 'utf8');
    assert.match(
      src,
      /withServiceBreadcrumb\(\s*withVisibleFaqs\(\w+, faqItemsFromSections\(sections\), canonical, SCHEMA_SOURCE\),\s*sections,\s*canonical,/,
      dir,
    );
    assert.match(src, /<JsonLdList documents=\{flexibleSchema\} \/>/, dir);
    assert.doesNotMatch(src, /serializeJsonLd\(/, `${dir} renders its graph only through the helper`);
  }
  assert.doesNotMatch(route, /serializeJsonLd\(/, 'app/[slug] renders its graph only through the helper');
});

/* ---------------------------------- BlogPosting ---------------------------------- */

test('BlogPosting references the sitewide organization as author and publisher', () => {
  const node = blogPostingJsonLd(post(), '/blogs/seo/my-post');
  assert.equal(node['@id'], `${SITE}/blogs/seo/my-post#article`);
  assert.equal(node.headline, 'Top SEO Tools – 2024');
  assert.equal(node.datePublished, '2024-04-25T09:07:18Z');
  assert.deepEqual(node.author, { '@id': ORGANIZATION_ID });
  assert.deepEqual(node.publisher, { '@id': ORGANIZATION_ID });
  assert.equal('image' in node, false, 'no image is invented');
});

test('BlogPosting image: featured image, then Yoast og:image, then the first content image; production hosts only', () => {
  const featured = { 'wp:featuredmedia': [{ source_url: 'https://cms.grehasoft.com/a.jpg' }] };
  const og = { og_image: [{ url: 'https://cms.grehasoft.com/og.jpg' }] };
  const content = { rendered: '<p>x</p><img class="a" src="https://cms.grehasoft.com/c.png" alt="">' };
  assert.equal(blogPostImage(post({ _embedded: featured, yoast_head_json: og, content })), 'https://cms.grehasoft.com/a.jpg');
  assert.equal(blogPostImage(post({ yoast_head_json: og, content })), 'https://cms.grehasoft.com/og.jpg');
  assert.equal(blogPostImage(post({ content })), 'https://cms.grehasoft.com/c.png');
  assert.equal(blogPostImage(post({ content: { rendered: '<img src="https://example.hostingersite.com/x.jpg">' } })), undefined);
});

/* ---------------------------------- CollectionPage ---------------------------------- */

test('blog category: CollectionPage with the ItemList of its posts and Home › Blogs › Category', () => {
  const posts = [post(), post({ slug: 'other', title: { rendered: 'Other' }, _embedded: { 'wp:term': [[term('logo-design', 'Logo Design')]] } })];
  const inSeo = postsInCategory(posts, 'seo');
  assert.deepEqual(inSeo.map((p) => p.slug), ['my-post']);

  const nodes = graphNodes(blogCategoryJsonLd({ name: 'SEO', slug: 'seo', description: '<p>All about SEO.</p>' }, inSeo));
  const [page, list, crumbs] = nodes as Record<string, any>[];
  assert.equal(page['@type'], 'CollectionPage');
  assert.equal(page['@id'], `${SITE}/blogs/category/seo#webpage`);
  assert.equal(page.description, 'All about SEO.');
  assert.deepEqual(page.isPartOf, { '@id': WEBSITE_ID });
  assert.deepEqual(page.mainEntity, { '@id': list['@id'] });
  assert.equal(list.numberOfItems, 1);
  assert.deepEqual(list.itemListElement[0], { '@type': 'ListItem', position: 1, url: `${SITE}/blogs/seo/my-post`, name: 'Top SEO Tools – 2024' });
  assert.deepEqual(crumbs.itemListElement.map((i: any) => [i.name, i.item]), [
    ['Home', `${SITE}/`],
    ['Blogs', `${SITE}/blogs`],
    ['SEO', `${SITE}/blogs/category/seo`],
  ]);
  assert.deepEqual(page.breadcrumb, { '@id': crumbs['@id'] });

  const empty = graphNodes(blogCategoryJsonLd({ name: 'Empty', slug: 'empty' }, []));
  assert.deepEqual(empty.map((n) => n['@type']), ['CollectionPage', 'BreadcrumbList']);
});

/* ---------------------------------- CreativeWork ---------------------------------- */

test('portfolio project: WebPage + CreativeWork from the case study fields, created by the organization', () => {
  const nodes = graphNodes(
    portfolioProjectJsonLd({
      slug: 'haleholidays',
      title: { rendered: 'Hale Holidays' },
      acf: { subtitle: 'Web Development', hero_subtitle: 'Travel &amp; Tourism Website', short_desc: '<p>Responsive tourism platform.</p>' },
      _embedded: { 'wp:featuredmedia': [{ source_url: 'https://cms.grehasoft.com/hale.png' }] },
    }),
  ) as Record<string, any>[];
  const [page, work] = nodes;
  assert.equal(page['@id'], `${SITE}/portfolio/haleholidays#webpage`);
  assert.deepEqual(page.mainEntity, { '@id': `${SITE}/portfolio/haleholidays#creativework` });
  assert.deepEqual(work, {
    '@type': 'CreativeWork',
    '@id': `${SITE}/portfolio/haleholidays#creativework`,
    url: `${SITE}/portfolio/haleholidays`,
    name: 'Hale Holidays',
    alternativeHeadline: 'Travel & Tourism Website',
    description: 'Responsive tourism platform.',
    image: 'https://cms.grehasoft.com/hale.png',
    genre: 'Web Development',
    creator: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: { '@id': `${SITE}/portfolio/haleholidays#webpage` },
  });
  const bare = graphNodes(portfolioProjectJsonLd({ slug: 'x', title: { rendered: 'X' }, _embedded: { 'wp:featuredmedia': [{ source_url: '/images/fallback.jpg' }] } }))[1];
  assert.equal('image' in bare, false, 'only production image URLs');
});
