import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import { getAllPostsStrict, getPostStrict } from '@/lib/backend-api';
import { postCategories, postPath } from '@/lib/internal-href';
import { absoluteUrl, buildPageMetadata, decodeEntities, plainTextExcerpt } from '@/lib/seo';
import { blogPostingJsonLd, prepareAcfJsonLd, type JsonLdDocument } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';
import { blogPostBreadcrumb } from '@/lib/breadcrumbs';
import {
  RELATED_FALLBACK_IMAGE,
  calculateReadingTimeMinutes,
  extractFeaturedImage,
  formatPublishedDate,
  selectRelatedPosts,
} from '@/lib/blog-detail';
import gradientStyles from '@/components/KochiIntroSection.module.css';
import articleStyles from '@/components/blog/BlogPostDetail.module.css';

interface PageProps {
  params: Promise<{
    category: string;
    slug: string;
  }>;
}

// ISR, like the service routes: rendered on first request, regenerated at most
// every 5 minutes. Only a post the backend reports as missing, or a category
// the post does not belong to, produces notFound(); backend failures throw so
// they are never cached as a 404.
export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

/** The post, when it exists and the URL category is one of its categories. */
async function getPostForRoute(category: string, slug: string) {
  const post = await getPostStrict(slug);
  if (!post) return null;
  const inCategory = postCategories(post).some((c) => c.slug === category.toLowerCase());
  return inCategory ? post : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, slug } = await params;
  const post = await getPostForRoute(category, slug);

  if (!post) return {};

  return buildPageMetadata({
    // A post listed in several categories is canonical under its first one.
    path: postPath(post),
    yoast: post.yoast_head_json,
    fallbackTitle: decodeEntities(post.title?.rendered || ''),
    fallbackDescription: plainTextExcerpt(post.excerpt?.rendered || ''),
    type: 'article',
    publishedTime: post.date_gmt ? `${post.date_gmt}Z` : undefined,
    modifiedTime: post.modified_gmt ? `${post.modified_gmt}Z` : undefined,
  });
}

/** The post's own ACF schema when it is valid JSON, otherwise BlogPosting built from the post. */
function postSchema(post: any): JsonLdDocument {
  // A valid ACF schema_json is used as stored; a missing or invalid one (logged by prepareAcfJsonLd) falls back to
  // the generated BlogPosting.
  const acfSchema = prepareAcfJsonLd(post.acf?.schema_json, `blog/${post.slug}`, absoluteUrl(postPath(post)));
  if (acfSchema) return acfSchema;

  return blogPostingJsonLd(post, postPath(post));
}

export default async function BlogDetails({ params }: PageProps) {
  const { category, slug } = await params;

  const post = await getPostForRoute(category, slug);
  if (!post) {
    notFound();
  }

  // Prev / Next and related posts are secondary: if the list cannot be loaded
  // the article still renders without them.
  let allPosts: any[] = [];
  try {
    allPosts = await getAllPostsStrict();
  } catch (error) {
    console.warn('Failed to fetch posts for navigation:', error);
  }

  const contentHtml = post.content?.rendered || '';
  const heroImage = extractFeaturedImage(post);
  const readingMinutes = calculateReadingTimeMinutes(contentHtml);
  const formattedDate = formatPublishedDate(post.date);
  const author = post._embedded?.author?.[0]?.name || 'Grehasoft Team';
  const categoryObj = postCategories(post).find((c) => c.slug === category.toLowerCase());
  const categoryLabel = decodeEntities(categoryObj?.name || category.replace(/-/g, ' '));

  const currentIndex = allPosts.findIndex((p: any) => p.slug === post.slug);
  const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
  const nextPost =
    currentIndex !== -1 && currentIndex < allPosts.length - 1
      ? allPosts[currentIndex + 1]
      : null;
  const relatedPosts = selectRelatedPosts(allPosts, post, 3);

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={postSchema(post)} />

      {/* HEADER */}
      <PageHeader
        title="Blog Details"
        description="Explore insights and updates"
        titleTag="p"
        compact
        breadcrumb={blogPostBreadcrumb(post, category)}
        breadcrumbWrapLast
      />

      {/* UNIFIED WHITE BLOG DETAIL CARD WITH BRAND-COLORED AMBIENT SHADOW */}
      <div className="bg-white py-8 sm:py-10 md:py-14">
        <div className="container-custom">
          <article className="max-w-6xl mx-auto bg-white rounded-[22px] shadow-[-6px_14px_38px_rgba(7,83,246,0.075),8px_20px_48px_rgba(26,183,40,0.055),0_2px_14px_rgba(5,4,74,0.045)] p-5 sm:p-8 lg:p-12">
            {/* Featured image: uses available card width and maintains natural aspect ratio; omitted gracefully if missing. */}
            {heroImage && (
              <div className="mb-7 sm:mb-9 lg:mb-10 overflow-hidden rounded-[16px] sm:rounded-[20px] border border-[#E6F0E9] bg-[#F8FCF9]">
                <Image
                  src={heroImage.url}
                  alt={heroImage.alt}
                  width={heroImage.width}
                  height={heroImage.height}
                  priority
                  sizes="(max-width: 639px) calc(100vw - 72px), (max-width: 1023px) calc(100vw - 112px), 1056px"
                  className="w-full h-auto block"
                />
              </div>
            )}

            {/* Left-Aligned Title & Metadata using full available card width */}
            <header className="w-full text-left">
              <Link
                href={`/blogs/category/${category.toLowerCase()}`}
                className="inline-flex items-center px-3.5 py-1 bg-[#0753f6]/10 text-[#0753f6] rounded-full text-xs font-semibold uppercase tracking-wide hover:bg-[#0753f6]/15 transition-colors"
              >
                {categoryLabel}
              </Link>

              <h1 className="mt-4 mb-5 text-[1.75rem] md:text-4xl lg:text-[2.625rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#05044a] text-left">
                <span
                  className={gradientStyles.detailH1GradientText}
                  dangerouslySetInnerHTML={{ __html: post.title?.rendered || '' }}
                />
              </h1>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-text-gray border-b border-[#E6F0E9] pb-6 text-left">
                <span className="inline-flex items-center gap-1.5 min-w-0 break-words font-medium text-[#05044a]">
                  <User className="w-4 h-4 shrink-0 text-[#0753f6]" aria-hidden="true" />
                  {author}
                </span>

                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Clock className="w-4 h-4 shrink-0 text-[#1ab728]" aria-hidden="true" />
                  {readingMinutes} min read
                </span>

                {formattedDate && (
                  <time
                    dateTime={post.date}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium"
                  >
                    <Calendar className="w-4 h-4 shrink-0 text-[#0753f6]" aria-hidden="true" />
                    {formattedDate}
                  </time>
                )}
              </div>
            </header>

            {/* Wider Left-Aligned Article Body */}
            <div className="w-full mt-8 md:mt-10 text-left">
              <div
                className={articleStyles.articleBody}
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />

              {/* Previous / Next Navigation inside unified card */}
              {(prevPost || nextPost) && (
                <nav
                  aria-label="Article navigation"
                  className="mt-12 pt-8 border-t border-[#E6F0E9] grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  {prevPost ? (
                    <Link
                      href={postPath(prevPost)}
                      className="group flex flex-col justify-between p-4 rounded-xl border border-[#DCECE0] bg-[#F8FCF9] hover:border-[#0753f6]/40 hover:bg-[#0753f6]/[0.03] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0753f6]">
                        <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                        Prev blog
                      </span>
                      <span className="mt-1.5 text-sm font-semibold text-[#05044a] group-hover:text-[#0753f6] line-clamp-2">
                        {decodeEntities(prevPost.title?.rendered || '')}
                      </span>
                    </Link>
                  ) : (
                    <div className="hidden sm:block" />
                  )}

                  {nextPost ? (
                    <Link
                      href={postPath(nextPost)}
                      className="group flex flex-col justify-between sm:items-end sm:text-right p-4 rounded-xl border border-[#DCECE0] bg-[#F8FCF9] hover:border-[#0753f6]/40 hover:bg-[#0753f6]/[0.03] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0753f6]">
                        Next blog
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <span className="mt-1.5 text-sm font-semibold text-[#05044a] group-hover:text-[#0753f6] line-clamp-2">
                        {decodeEntities(nextPost.title?.rendered || '')}
                      </span>
                    </Link>
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                </nav>
              )}
            </div>
          </article>

          {/* RELATED INSIGHTS (Outside Unified Card — 3-Column Grid) */}
          {relatedPosts.length > 0 && (
            <section aria-labelledby="related-insights-heading" className="mt-12 md:mt-16 max-w-6xl mx-auto">
              <div className="flex items-center justify-between gap-4 mb-7">
                <h2 id="related-insights-heading" className="text-2xl md:text-3xl font-bold text-[#05044a]">
                  <span className={gradientStyles.h2GradientText}>Related Insights</span>
                </h2>
                <Link
                  href="/blogs"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0753f6] hover:text-[#05044a] transition-colors"
                >
                  All Articles
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.map((related) => {
                  const relImage = extractFeaturedImage(related);
                  const relDate = formatPublishedDate(related.date);
                  const relTitle = decodeEntities(related.title?.rendered || '');
                  return (
                    <Link
                      key={related.id}
                      href={postPath(related)}
                      className="group flex flex-col bg-white rounded-[20px] border border-[#DCECE0] overflow-hidden shadow-[0_8px_24px_-12px_rgba(5,4,74,0.06)] hover:shadow-[0_14px_32px_-12px_rgba(7,83,246,0.14)] transition-all"
                    >
                      <div className="aspect-[5/3] w-full overflow-hidden bg-[#F8FCF9]">
                        <Image
                          src={relImage?.url || RELATED_FALLBACK_IMAGE}
                          alt={relImage?.alt || relTitle}
                          width={relImage?.width || 1200}
                          height={relImage?.height || 630}
                          sizes="(max-width: 767px) 100vw, 370px"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          {relDate && (
                            <p className="text-xs font-medium text-gray-400 mb-2">
                              {relDate}
                            </p>
                          )}
                          <h3 className="font-bold text-base leading-snug text-[#05044a] group-hover:text-[#0753f6] transition-colors line-clamp-2">
                            {relTitle}
                          </h3>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0753f6]">
                          Read More
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      <CTABottomSection />
    </main>
  );
}
