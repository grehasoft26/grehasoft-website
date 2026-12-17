'use client';

import type { SyntheticEvent } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Settings, Box, Zap, Cloud } from 'lucide-react';

import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import RecentArticlesCarousel from '@/components/blog/RecentArticlesCarousel';
import EyebrowMark from '@/components/ui/EyebrowMark';
import {
  RECENT_ARTICLE_FALLBACK_IMAGE,
  prepareRecentArticles,
  selectTrendingPosts,
} from '@/lib/blog-recent';
import { postCategories, postPath } from '@/lib/internal-href';
import { decodeEntities } from '@/lib/seo';
import gradientStyles from '@/components/KochiIntroSection.module.css';

const DEFAULT_BLOG_IMAGE_ALT = 'Grehasoft blog article';

function resolveBlogImageAndAlt(post: any): { image: string; imageAlt: string } {
  const media = post?._embedded?.['wp:featuredmedia']?.[0];
  const rawImage = typeof media?.source_url === 'string' ? media.source_url.trim() : '';
  const image = rawImage || RECENT_ARTICLE_FALLBACK_IMAGE;

  const mediaAlt =
    typeof media?.alt_text === 'string' ? decodeEntities(media.alt_text).trim() : '';
  const decodedTitle = decodeEntities(post?.title?.rendered || '').replace(/\s+/g, ' ').trim();

  return {
    image,
    imageAlt: mediaAlt || decodedTitle || DEFAULT_BLOG_IMAGE_ALT,
  };
}

function handleBlogImageError(event: SyntheticEvent<HTMLImageElement>) {
  const img = event.currentTarget;
  if (
    img.dataset.fallbackApplied === 'true' ||
    img.getAttribute('src') === RECENT_ARTICLE_FALLBACK_IMAGE
  ) {
    img.onerror = null;
    return;
  }
  img.dataset.fallbackApplied = 'true';
  img.src = RECENT_ARTICLE_FALLBACK_IMAGE;
}

// Posts are fetched on the server (app/blogs/page.tsx) so they are in the initial HTML.
export default function BlogIndex({ posts }: { posts: any[]; categories?: any[] }) {
  const displayPosts = posts;

  const featuredPost = displayPosts[0];
  const featuredMedia = featuredPost ? resolveBlogImageAndAlt(featuredPost) : null;

  const recentArticles = prepareRecentArticles(displayPosts);

  const catchUpPosts = selectTrendingPosts(displayPosts, featuredPost, 3).map((post: any) => {
    const { image, imageAlt } = resolveBlogImageAndAlt(post);
    const categories = postCategories(post);
    return {
      title: post.title?.rendered || 'Untitled Article',
      description: (post.excerpt?.rendered || '').replace(/<[^>]+>/g, ''),
      image,
      imageAlt,
      slug: post.slug,
      href: postPath(post),
      category: categories[0]?.name || 'Blog',
      categorySlug: categories[0]?.slug || 'uncategorized',
    };
  });

  const insiderTips = [
    { title: "Efficiency Enhancements", icon: Settings },
    { title: "Inventory Management", icon: Box },
    { title: "Enterprise Security", icon: Zap },
    { title: "Cloud Performance", icon: Cloud }
  ];


    
  return (
    <main className="min-h-screen bg-white">

      <PageHeader
        title="Grehasoft Blog - IT & Digital Marketing Insights"
        description="Stay updated with the latest SEO, web development, and 
technology trends from our team in Kochi"
        breadcrumb={[{ name: 'Blogs', href: '/blogs' }]}
        // Homepage H1 scale (36 / 48 / 52px at <768 / 768 / 1024px), the hub hero typography also used on About,
        // Awards, Brand Story, Careers and Products. Compact hero spacing; the description uses the full content width.
        titleSize="hub"
        compact
        descriptionFullWidth
      />

      {/* FEATURED */}
      {featuredPost && (
        <section className="section-padding">
          <div className="container-custom grid grid-cols-1 lg:grid-cols-2 gap-12">

            <img
              src={featuredMedia!.image}
              alt={featuredMedia!.imageAlt}
              onError={handleBlogImageError}
              className="rounded-box-lg self-start"
            />

            <div className="flex flex-col lg:h-full">
              <div>
                {/* Featured title in the H2 brand gradient (.h2GradientText): an inline span, so every wrapped line
                    gets the full navy -> blue -> green gradient. */}
                <h2 className="text-4xl font-bold mb-6">
                  <span
                    className={gradientStyles.h2GradientText}
                    dangerouslySetInnerHTML={{ __html: featuredPost.title?.rendered || "" }}
                  />
                </h2>
                {/* div, not p: WordPress excerpts contain their own <p>. */}
                <div dangerouslySetInnerHTML={{ __html: featuredPost.excerpt?.rendered || "" }} />
              </div>

              <Link
                href={postPath(featuredPost)}
                className="text-accent hover:text-primary transition-colors font-bold self-start inline-block mt-4 lg:mt-auto lg:pt-4"
              >
                Read More →
              </Link>
            </div>

          </div>
        </section>
      )}

      {/* RECENT ARTICLES CAROUSEL */}
      {recentArticles.length > 0 && <RecentArticlesCarousel articles={recentArticles} />}

      {/* CATEGORY */}
      {/* <section className="section-padding">
        <div className="container-custom flex flex-wrap gap-3 justify-center">
          {displayCategories.map((cat: any) => (
            <Link
              key={cat.id}
              href={`/blogs/category/${cat.slug}`}
              className="px-6 py-2.5 rounded-full border border-gray-200 hover:border-primary hover:text-primary transition"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section> */}

      {/* TRENDING */}
      <section className="section-padding bg-white">
         <div className="container-custom">
         <div className="mb-16 md:mb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
              {/* Left Side: Headline & Decorative Graphic */}
              <div className="lg:col-span-5 lg:sticky lg:top-32">
                <span className="text-[#1AB728] font-bold uppercase tracking-widest text-xs mb-4 block"><span className="inline-flex items-center gap-2.5"><EyebrowMark />Trending</span></span>
                <h2 className="text-5xl font-bold text-dark mb-8 leading-tight">
                  <span className={gradientStyles.h2GradientText}>Trending Articles You Need To Read</span>
                </h2>
                <p className="text-text-gray font-medium mb-12 leading-relaxed">
                  Stay Ahead of the Curve and Dive Deep into the Must-Read Trending Articles that Keep You Informed and Inspired.
                </p>
                
                {/* Decorative Illustration */}
                <Image
                  src="/images/blogs-trending-illustration.webp"
                  alt=""
                  width={1254}
                  height={1254}
                  sizes="(min-width: 768px) 400px, 320px"
                  className="w-full max-w-[320px] md:max-w-[400px] h-auto mx-auto object-contain"
                />
              </div>

            {/* Right Side: Vertical List */}
             <div className="lg:col-span-7 flex flex-col gap-12">
                {catchUpPosts.map((post, i) => (
                  <TrendingArticleCard key={i} post={post} index={i} />
                ))}
              </div>
</div>
          </div>

          {/* INSIDER */}
          {/* Stacked on phones, two columns on tablets, four from 1024px. */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 pb-2 md:pb-0">
            {insiderTips.map((tip, i) => (
              <TipCard key={i} tip={tip} />
            ))}
          </div>
        </div>
      </section>

      <CTABottomSection />
     
    </main>
  );
}

/* ================= COMPONENTS ================= */

function TrendingArticleCard({ post, index }: { post: any; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center group cursor-pointer"
    >
      <div className="md:col-span-5 aspect-video rounded-box-lg overflow-hidden bg-gray-50 shadow-md group-hover:shadow-xl transition-shadow duration-300 flex items-center justify-center">
        <img
          src={post.image}
          alt={post.imageAlt}
          loading="lazy"
          decoding="async"
          onError={handleBlogImageError}
          className="w-full h-full object-contain object-center"
        />
      </div>
      <div className="md:col-span-7">
        <span className="inline-block px-4 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold mb-4 uppercase tracking-wider">
          {post.category}
        </span>
        <h3 className="text-2xl font-bold text-dark mb-4 group-hover:text-primary transition-colors leading-tight">
          {post.title}
        </h3>
        <p className="text-text-gray text-sm mb-6 line-clamp-2 leading-relaxed">
          {post.description}
        </p>
        <Link href={post.href} className="inline-flex items-center gap-2 text-accent hover:text-primary font-bold group-hover:gap-3 transition-all">
          Read More <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  );
}
function TipCard({ tip }: any) {
  const Icon = tip.icon;
  return (
    // Dark navy card warming into green at the corner: the same gradient and border as the dark service-page cards
    // (CardGrid). Green icon beside a white heading, centred vertically so cards in a row stay balanced when a
    // heading wraps.
    <div className="flex h-full items-center gap-3.5 px-5 py-4 rounded-box-lg border border-white/10 bg-[linear-gradient(150deg,#05044A_0%,#05044A_72%,#08115A_88%,#0F4A4A_96%,#1AB728_118%)]">
      <Icon className="w-6 h-6 shrink-0 text-accent" />
      <h3 className="min-w-0 font-bold text-white">{tip.title}</h3>
    </div>
  );
}