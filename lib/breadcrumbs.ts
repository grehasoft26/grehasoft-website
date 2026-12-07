import { postCategories } from './internal-href';
import { decodeEntities } from './seo';

/** A breadcrumb item as `PageHeader` takes it ("#" stands for the current page). Home is added by PageHeader. */
export interface BreadcrumbLink {
  name: string;
  href: string;
}

const title = (rendered: unknown, fallback: string) =>
  decodeEntities(typeof rendered === 'string' ? rendered : '').replace(/\s+/g, ' ').trim() || fallback;

/**
 * Blog post trail: Blogs › {Category} › {Post title}. The category is the one in the post's URL (its first category
 * when the route has none), linking to its category page; it is left out when the post has no category.
 */
export function blogPostBreadcrumb(post: any, routeCategory?: string): BreadcrumbLink[] {
  const categories = postCategories(post);
  const category = categories.find((c) => c.slug === routeCategory) ?? categories[0];
  return [
    { name: 'Blogs', href: '/blogs' },
    ...(category ? [{ name: title(category.name, category.slug), href: `/blogs/category/${category.slug}` }] : []),
    { name: title(post?.title?.rendered, 'Blog Post'), href: '#' },
  ];
}

/** Portfolio case study trail: Portfolio › {Project title}. */
export function portfolioBreadcrumb(project: any): BreadcrumbLink[] {
  return [
    { name: 'Portfolio', href: '/portfolio' },
    { name: title(project?.title?.rendered, 'Case Study'), href: '#' },
  ];
}
