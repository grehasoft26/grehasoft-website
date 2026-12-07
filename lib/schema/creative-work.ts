import { absoluteUrl, decodeEntities, plainTextExcerpt } from '../seo';
import { ORGANIZATION_ID } from './organization';
import type { JsonLdNode } from './serialize';
import { webPageId, webPageNode } from './webpage';

const IMAGE_HOSTS = new Set(['grehasoft.com', 'cms.grehasoft.com']);
const text = (value: unknown) => (typeof value === 'string' ? decodeEntities(value).replace(/\s+/g, ' ').trim() : '');

/**
 * JSON-LD of a portfolio case study at `/portfolio/{slug}`: its WebPage and a CreativeWork made by the organization,
 * built only from what the page shows: the project title, its hero subtitle, summary, featured image and category.
 */
export function portfolioProjectJsonLd(project: any): JsonLdNode {
  const url = absoluteUrl(`/portfolio/${project?.slug ?? ''}`);
  const acf = project?.acf ?? {};
  const name = text(project?.title?.rendered);
  const description = plainTextExcerpt(acf.short_desc || project?.excerpt?.rendered || '', 300);
  const featured = project?._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  let image: string | undefined;
  try {
    image = featured && IMAGE_HOSTS.has(new URL(featured).hostname) ? featured : undefined;
  } catch {
    image = undefined;
  }
  const workId = `${url}#creativework`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      webPageNode({ url, ...(name ? { name } : {}), ...(description ? { description } : {}), mainEntityId: workId }),
      {
        '@type': 'CreativeWork',
        '@id': workId,
        url,
        ...(name ? { name } : {}),
        ...(text(acf.hero_subtitle) ? { alternativeHeadline: text(acf.hero_subtitle) } : {}),
        ...(description ? { description } : {}),
        ...(image ? { image } : {}),
        ...(text(acf.subtitle) ? { genre: text(acf.subtitle) } : {}),
        creator: { '@id': ORGANIZATION_ID },
        mainEntityOfPage: { '@id': webPageId(url) },
      },
    ],
  };
}
