import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React, { cache } from 'react';
import { getAllPostsStrict, getCategoriesStrict } from '@/lib/backend-api';
import { buildPageMetadata, decodeEntities, getRobotsMetadata } from '@/lib/seo';
import { blogCategoryJsonLd, postsInCategory } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

// ISR, like the other blog routes: rendered on first request (nothing
// prerendered at build) and regenerated at most every 5 minutes. Only a
// missing category produces notFound(); backend failures throw so ISR keeps
// serving the last good page instead of crashing SSR or caching a false 404.
export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

// The category page itself is a client component (search and tag filters);
// this server layout gives it metadata and returns a real 404 for categories
// that do not exist. A backend failure throws instead of becoming a 404.
// It also renders the page's JSON-LD (CollectionPage, the category's posts and
// its breadcrumb), which the client page cannot: its title loads after render.

const getCategory = cache(async (slug: string) => {
  const categories = await getCategoriesStrict();
  return categories.find((c: any) => c.slug === slug.toLowerCase()) || null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);

  if (!category) return {};

  return {
    ...buildPageMetadata({
      path: `/blogs/category/${category.slug}`,
      yoast: category.yoast_head_json,
      fallbackTitle: decodeEntities(category.name || ''),
    }),
    robots: getRobotsMetadata({ noindex: true }),
  };
}

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getCategory(slug);

  if (!category) {
    notFound();
  }

  const posts = postsInCategory(await getAllPostsStrict(), category.slug);

  return (
    <>
      <JsonLd data={blogCategoryJsonLd(category, posts)} />
      {children}
    </>
  );
}
