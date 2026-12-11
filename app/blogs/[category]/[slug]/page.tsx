import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Clock, Eye } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import { getAllPostsStrict, getPostStrict } from '@/lib/backend-api';
import { postCategories, postPath } from '@/lib/internal-href';
import { absoluteUrl, buildPageMetadata, decodeEntities, plainTextExcerpt } from '@/lib/seo';
import { blogPostingJsonLd, prepareAcfJsonLd, type JsonLdDocument } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';
import { blogPostBreadcrumb } from '@/lib/breadcrumbs';
import gradientStyles from '@/components/KochiIntroSection.module.css';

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

/** Adds section ids to h2/h3 headings and lists them for the Contents box. */
function prepareContent(html: string) {
  const contents: { id: string; text: string }[] = [];
  const contentHtml = html.replace(/<(h[23])\b([^>]*)>([\s\S]*?)<\/\1>/gi, (_match, tag: string, attrs: string, inner: string) => {
    const id = `section-${contents.length}`;
    contents.push({ id, text: decodeEntities(inner.replace(/<[^>]*>/g, '')).trim() });
    return `<${tag}${attrs.replace(/\s+id\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, '')} id="${id}">${inner}</${tag}>`;
  });
  return { contentHtml, contents };
}

/** The post's own ACF schema when it is valid JSON, otherwise BlogPosting built from the post. */
function postSchema(post: any): JsonLdDocument {
  // A valid ACF schema_json is used as stored; a missing or invalid one (logged by prepareAcfJsonLd) falls back to
  // the generated BlogPosting.
  const acfSchema = prepareAcfJsonLd(post.acf?.schema_json, `blog/${post.slug}`, absoluteUrl(postPath(post)));
  if (acfSchema) return acfSchema;

  return blogPostingJsonLd(post, postPath(post));
}

const featuredImage = (post: any) => post?._embedded?.['wp:featuredmedia']?.[0]?.source_url;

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

  const { contentHtml, contents } = prepareContent(post.content?.rendered || '');
  const postData = {
    title: post.title?.rendered || '',
    contentHtml,
    contents,
    author: post._embedded?.author?.[0]?.name || 'Admin',
    date: post.date ? new Date(post.date).toDateString() : '',
  };

  // 🔥 PREV / NEXT LOGIC
  const currentIndex = allPosts.findIndex((p: any) => p.slug === post.slug);
  const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
  const nextPost =
    currentIndex !== -1 && currentIndex < allPosts.length - 1
      ? allPosts[currentIndex + 1]
      : null;
  const relatedPosts = allPosts.slice(0, 3);

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={postSchema(post)} />

      {/* HEADER */}
      <PageHeader
        title="Blog Details"
        description="Explore insights and updates"
        titleTag="p"
        breadcrumb={blogPostBreadcrumb(post, category)}
        breadcrumbWrapLast
      />

      {/* TITLE SECTION */}
      <section className="section-padding">
        <div className="container-custom">

          {/* Title in the homepage brand gradient (.gradientText): an inline span, so every wrapped line gets the full
              navy -> blue -> green gradient. Phones use the site's mobile section-H2 scale (SECTION_H2_CLASS: 28px, weight
              900, line height 1.12, tracking -0.02em, balanced); from 768px the 48px title is unchanged. */}
          <h1 className="text-5xl font-bold text-dark mb-6 max-md:text-[1.75rem] max-md:font-black max-md:leading-[1.12] max-md:tracking-[-0.02em] text-balance">
            <span className={gradientStyles.gradientText} dangerouslySetInnerHTML={{ __html: postData.title }} />
          </h1>
           <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-medium capitalize">
    {category.replace(/-/g, ' ')}
  </span>
          {/* Phones: the author on its own full-width row, then reading time, views and date on a second row. The row
              wraps instead of overflowing; short values never break mid-phrase. From 768px it stays one row when it fits. */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-text-gray border-b pb-6 mt-3">
            <span className="min-w-0 break-words max-md:basis-full">{postData.author}</span>

            <div className="flex items-center gap-2 whitespace-nowrap">
              <Clock className="w-4 h-4 shrink-0" />
              3 min read
            </div>

            <div className="flex items-center gap-2 whitespace-nowrap">
              <Eye className="w-4 h-4 shrink-0" />
              --
            </div>

            <span className="ml-auto font-medium whitespace-nowrap">{postData.date}</span>
          </div>

        </div>
      </section>

      {/* CONTENT SECTION */}
      <section className="section-padding pt-0">
        <div className="container-custom">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

            {/* LEFT - CONTENTS */}
            <div className="lg:col-span-3">
              <div className="sticky top-32 bg-gray-50 p-6 rounded-box-lg">
                <h3 className="font-bold mb-4">Contents</h3>

                {postData.contents.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block text-sm py-2 text-gray-600 hover:text-primary"
                  >
                    {item.text}
                  </a>
                ))}
              </div>
            </div>

            {/* CENTER - CONTENT */}
            <div className="lg:col-span-6">
              {/* Article section headings (h2-h6 from WordPress) in Grehasoft green, scoped to the article body only. */}
              <div
                className="prose max-w-none [&_:is(h2,h3,h4,h5,h6)]:text-accent"
                dangerouslySetInnerHTML={{ __html: postData.contentHtml }}
              />

              {/* 🔥 PREV / NEXT */}
              <div className="flex justify-between mt-12">

                {prevPost ? (
                  <Link
  href={postPath(prevPost)}
  className="text-dark font-medium hover:text-primary"
>
  ← Prev blog
</Link>
                ) : (
                  <div />
                )}

                {nextPost ? (
                  <Link
                    href={postPath(nextPost)}
                    className="text-dark font-medium hover:text-primary"
                  >
                    Next blog →
                  </Link>
                ) : (
                  <div />
                )}

              </div>
            </div>

            {/* RIGHT - RELATED */}
            <div className="lg:col-span-3">
              <h3 className="font-bold mb-6">Related Insights</h3>

              {relatedPosts.map((related) => (
    <Link
      key={related.id}
      href={postPath(related)}
    >
                  <div className="mb-6 cursor-pointer group">
                    <img
                      src={featuredImage(related) || '/fallback.jpg'}
                      alt={decodeEntities(related.title?.rendered || '')}
                      className="rounded-box-sm mb-3"
                    />
                    <p
                      className="font-semibold text-sm group-hover:text-primary"
                      dangerouslySetInnerHTML={{
                        __html: related.title?.rendered || '',
                      }}
                    />
                    <span className="text-primary text-sm">Read More →</span>
                  </div>
                </Link>
              ))}

            </div>

          </div>

        </div>
      </section>

      <CTABottomSection />

    </main>
  );
}
