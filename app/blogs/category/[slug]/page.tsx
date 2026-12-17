"use client";

import { useState, useEffect, use, type SyntheticEvent } from "react";
import { getPosts, getCategories } from '@/lib/backend-api';
import { RECENT_ARTICLE_FALLBACK_IMAGE } from "@/lib/blog-recent";
import { decodeEntities } from "@/lib/seo";
import { motion } from "framer-motion";
import Link from "next/link";
import { Search, ChevronDown, Check } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import CTABottomSection from "@/components/CTABottomSection";
import Footer from "@/components/Footer";

function handleCategoryImageError(event: SyntheticEvent<HTMLImageElement>) {
  const img = event.currentTarget;
  if (
    img.dataset.fallbackApplied === "true" ||
    img.getAttribute("src") === RECENT_ARTICLE_FALLBACK_IMAGE
  ) {
    img.onerror = null;
    return;
  }
  img.dataset.fallbackApplied = "true";
  img.src = RECENT_ARTICLE_FALLBACK_IMAGE;
}

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {

  const { slug } = use(params);

  const [posts, setPosts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);

  // ✅ pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* ================= FETCH ================= */
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // categories
        let allCats = [];
        try {
          allCats = await getCategories();
          setCategories(allCats);
        } catch (catErr: any) {
          console.warn("Failed to fetch categories client-side:", catErr.message);
        }

        const currentCategory = allCats.find((c: any) => c.slug === slug);
        if (!currentCategory) {
          setLoading(false);
          return;
        }

        let categoryIds: number[] = [currentCategory.id];

        if (activeTags.length > 0) {
          const selected = allCats
            .filter((c: any) => activeTags.includes(c.name))
            .map((c: any) => c.id);

          categoryIds = selected;
        }

        try {
          const { posts: postItems, totalPages: pagesCount } = await getPosts({
            page,
            perPage: 6,
            categories: categoryIds.join(","),
            search
          });
          setPosts(postItems);
          setTotalPages(pagesCount);
        } catch (postErr: any) {
          console.warn("Failed to fetch posts client-side:", postErr.message);
          setPosts([]);
          setTotalPages(1);
        }

      } catch (err: any) {
        console.warn("FETCH ERROR:", err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [slug, activeTags, search, page]);

  /* ================= TAG TOGGLE ================= */
  const toggleTag = (tag: string) => {
    setPage(1); // reset pagination
    setActiveTags((prev) =>
      prev.includes(tag)
        ? prev.filter((t) => t !== tag)
        : [...prev, tag]
    );
  };

  const fallbackCategoryTitle = slug
    ? slug
        .split('-')
        .filter(Boolean)
        .map((w) => (w.toLowerCase() === 'seo' ? 'SEO' : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ')
    : 'Category';
  const pageTitle =
    categories.find((c: any) => c.slug === slug)?.name || fallbackCategoryTitle;

  return (
    <main className="min-h-screen bg-white">

      <PageHeader
        title={pageTitle}
        description={`Explore the latest insights in ${pageTitle}`}
        breadcrumbSchema={false}
        breadcrumb={[
          { name: "Blogs", href: "/blogs" },
          { name: pageTitle, href: "#" }
        ]}
      />

      <section className="section-padding bg-white">
        <div className="container-custom">

          {/* ================= SEARCH ================= */}
          <div className="flex flex-col md:flex-row gap-6 mb-12">
            <div className="flex-1 relative">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-text-gray" />
              <input
                type="text"
                aria-label="Search blog posts"
                placeholder="Search blog posts..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                className="w-full pl-14 pr-6 py-4 rounded-box-sm bg-gray-50 border border-gray-100 focus:border-primary outline-none"
              />
            </div>

            <div className="min-w-[200px]">
              <div className="px-6 py-4 rounded-box-sm bg-gray-50 border border-gray-100 flex justify-between">
                Newest <ChevronDown />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

            {/* ================= SIDEBAR ================= */}
            <aside className="lg:col-span-3 space-y-12">

              <div>
                <h3 className="text-xl font-bold mb-6">Tags</h3>

                <div className="flex flex-col gap-4">
                  {categories.map((cat: any) => (
                    <label
                      key={cat.id}
                      onClick={() => toggleTag(cat.name)}
                      className="flex items-center gap-3 cursor-pointer"
                    >
                      <div className={`w-5 h-5 rounded-box-xs border flex items-center justify-center ${
                        activeTags.includes(cat.name)
                          ? "bg-primary border-primary"
                          : "border-gray-300"
                      }`}>
                        {activeTags.includes(cat.name) && (
                          <Check className="w-3 text-white" />
                        )}
                      </div>

                      <span className={`font-medium ${
                        activeTags.includes(cat.name)
                          ? "text-primary"
                          : "text-text-gray"
                      }`}>
                        {cat.name}
                      </span>
                    </label>
                  ))}
                </div>

              </div>

            </aside>

            {/* ================= POSTS ================= */}
            <div className="lg:col-span-9 flex flex-col gap-10">

              {/* ✅ LOADING */}
              {loading && <p className="text-gray-500">Loading...</p>}

              {/* ❌ EMPTY */}
              {!loading && posts.length === 0 && (
                <p className="text-gray-500">No posts found.</p>
              )}

              {posts.map((post: any, i: number) => {
                const media = post._embedded?.["wp:featuredmedia"]?.[0];
                const rawImage =
                  typeof media?.source_url === "string"
                    ? media.source_url.trim()
                    : "";
                const image = rawImage || RECENT_ARTICLE_FALLBACK_IMAGE;
                const decodedTitle =
                  decodeEntities(post?.title?.rendered || "").trim() ||
                  "Grehasoft blog article";
                const mediaAlt =
                  typeof media?.alt_text === "string"
                    ? decodeEntities(media.alt_text).trim()
                    : "";
                const imageAlt = mediaAlt || decodedTitle;

                const postCats =
                  post._embedded?.["wp:term"]?.[0]
                    ?.filter((t: any) => t.taxonomy === "category")
                    ?.map((t: any) => t.name) || [];
const categorySlug =
  post._embedded?.["wp:term"]?.[0]
    ?.find((t: any) => t.taxonomy === "category")
    ?.slug || "uncategorized";
                return (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="grid md:grid-cols-12 gap-8 group cursor-pointer"
                  >

                    <div className="md:col-span-4 rounded-box-lg overflow-hidden">
                      <img
                        src={image}
                        alt={imageAlt}
                        loading="lazy"
                        decoding="async"
                        onError={handleCategoryImageError}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                    </div>

                    <div className="md:col-span-8">

                      <div className="flex flex-wrap gap-2 mb-4">
                        {postCats.map((cat: string, j: number) => (
                          <span key={j} className="text-xs bg-gray-100 px-3 py-1 rounded-full">
                            {cat}
                          </span>
                        ))}
                      </div>

                      <h2
                        className="text-2xl font-bold mb-4 group-hover:text-primary"
                        dangerouslySetInnerHTML={{ __html: post.title.rendered }}
                      />

                      <p
                        className="text-text-gray mb-6 line-clamp-3"
                        dangerouslySetInnerHTML={{ __html: post.excerpt.rendered }}
                      />

                      <Link href={`/blogs/${categorySlug}/${post.slug}`} className="text-primary font-bold">
                        Read More →
                      </Link>

                    </div>

                  </motion.div>
                );
              })}

              {/* ================= PAGINATION ================= */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-3 mt-10">

                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="px-4 py-2 border rounded-box-sm disabled:opacity-50"
                  >
                    Prev
                  </button>

                  <span className="px-4 py-2">
                    {page} / {totalPages}
                  </span>

                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                    className="px-4 py-2 border rounded-box-sm disabled:opacity-50"
                  >
                    Next
                  </button>

                </div>
              )}

            </div>

          </div>

        </div>
      </section>

      <CTABottomSection />
    
    </main>
  );
}