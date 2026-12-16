import { postPath, servicePath } from './internal-href';
import { decodeEntities } from './seo';

export type SitemapIcon =
  | 'building'
  | 'browser'
  | 'shopping'
  | 'globe'
  | 'dollar'
  | 'palette'
  | 'code'
  | 'smartphone'
  | 'growth'
  | 'megaphone'
  | 'cloud'
  | 'cpu'
  | 'shield'
  | 'articles'
  | 'portfolio'
  | 'map'
  | 'layers';

export type SitemapLink = {
  name: string;
  href: string;
};

export type SitemapSection = {
  title: string;
  icon: SitemapIcon;
  iconClassName: string;
  description: string;
  links: SitemapLink[];
  linkColumns?: 2 | 3;
  fullWidth?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
};

type WordPressRecord = {
  status?: string;
  slug?: string;
  title?: {
    rendered?: string;
  };
  acf?: {
    parent_slug?: string;
    custom_slug?: string;
  };
  _embedded?: unknown;
};

function getPublishedTitle(record: WordPressRecord, contentType: string): string {
  const title = decodeEntities(record.title?.rendered || '').replace(/\s+/g, ' ').trim();
  if (!title) {
    throw new Error(`Published ${contentType} is missing a title`);
  }
  return title;
}

function getPublishedSlug(record: WordPressRecord, contentType: string): string {
  const slug = record.slug?.trim();
  if (!slug) {
    throw new Error(`Published ${contentType} is missing a slug`);
  }
  return slug;
}

export function createPublishedServiceLinks(services: readonly WordPressRecord[]): SitemapLink[] {
  return services.flatMap((service) => {
    if (service.status !== 'publish') return [];

    const href = servicePath(service.acf?.parent_slug, service.acf?.custom_slug, getPublishedSlug(service, 'service'));
    if (href === '/') {
      throw new Error('Published service is missing a canonical path');
    }

    return [{ name: getPublishedTitle(service, 'service'), href }];
  });
}

export function createPublishedBlogLinks(posts: readonly WordPressRecord[]): SitemapLink[] {
  return posts.flatMap((post) => {
    if (post.status !== 'publish') return [];

    const slug = getPublishedSlug(post, 'blog post');
    return [{ name: getPublishedTitle(post, 'blog post'), href: postPath({ ...post, slug }) }];
  });
}

export function createPublishedPortfolioLinks(projects: readonly WordPressRecord[]): SitemapLink[] {
  return projects.flatMap((project) => {
    if (project.status !== 'publish') return [];

    const slug = getPublishedSlug(project, 'portfolio project');
    return [{ name: getPublishedTitle(project, 'portfolio project'), href: `/portfolio/${slug}` }];
  });
}

export function deduplicateSitemapSections(
  sections: readonly SitemapSection[],
): { sections: SitemapSection[]; duplicateHrefs: string[] } {
  const seen = new Set<string>();
  const duplicateHrefs: string[] = [];
  const uniqueSections = sections.map((section) => ({
    ...section,
    links: section.links.filter((link) => {
      if (seen.has(link.href)) {
        duplicateHrefs.push(link.href);
        return false;
      }

      seen.add(link.href);
      return true;
    }),
  }));

  return { sections: uniqueSections, duplicateHrefs };
}
