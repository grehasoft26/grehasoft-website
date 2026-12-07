import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPortfolio, getPortfolioProjectStrict } from '@/lib/backend-api';
import { absoluteUrl, buildPageMetadata, decodeEntities, plainTextExcerpt } from '@/lib/seo';
import { trimPortfolioDetail, trimPortfolioRelated } from '@/lib/wp-props';
import CaseStudyDetail from '@/components/portfolio/CaseStudyDetail';
import { portfolioProjectJsonLd, prepareAcfJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// ISR, like the service routes: rendered on first request, regenerated at most
// every 5 minutes. Only a project the backend reports as missing produces
// notFound(); backend failures throw so they are never cached as a 404.
export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPortfolioProjectStrict(slug);

  if (!project) return {};

  return buildPageMetadata({
    path: `/portfolio/${project.slug}`,
    yoast: project.yoast_head_json,
    fallbackTitle: decodeEntities(project.title?.rendered || ''),
    // Yoast description first; otherwise the case study's own summary.
    fallbackDescription: plainTextExcerpt(project.acf?.short_desc || project.excerpt?.rendered || ''),
  });
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;

  const project = await getPortfolioProjectStrict(slug);
  if (!project) {
    notFound();
  }

  // "Related works" is secondary: getPortfolio() returns [] if it fails.
  const related = await getPortfolio();
  // The project's own ACF schema when valid; otherwise WebPage + CreativeWork built from the case study.
  const schema = prepareAcfJsonLd(project.acf?.schema_json, `portfolio/${slug}`, absoluteUrl(`/portfolio/${project.slug}`)) ?? portfolioProjectJsonLd(project);

  return (
    <>
      <JsonLd data={schema} />

      <CaseStudyDetail data={trimPortfolioDetail(project)} related={trimPortfolioRelated(related)} />
    </>
  );
}
