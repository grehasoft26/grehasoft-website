'use client';

import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Search, X } from 'lucide-react';
import { getCategories, getPosts } from '@/lib/backend-api';
import {
  CATEGORY_PAGE_SIZE,
  buildCategoryCardData,
  buildPaginationItems,
  formatCategoryTitleFromSlug,
  resolveCategoryFilterIds,
  type BlogCategoryOption,
} from '@/lib/blog-category';
import { RECENT_ARTICLE_FALLBACK_IMAGE } from '@/lib/blog-recent';
import { decodeEntities } from '@/lib/seo';
import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';

function handleCategoryImageError(event: SyntheticEvent<HTMLImageElement>) {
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

interface CategoryArchiveProps {
  slug: string;
}

export default function CategoryArchive({ slug }: CategoryArchiveProps) {
  const normalizedInitialSlug = (slug || 'all').toLowerCase();

  const [selectedSlug, setSelectedSlug] = useState<string>(normalizedInitialSlug);
  const [categories, setCategories] = useState<BlogCategoryOption[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [posts, setPosts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const listingTopRef = useRef<HTMLDivElement>(null);

  // Sync route slug changes while preserving smooth local switching afterward.
  useEffect(() => {
    setSelectedSlug((slug || 'all').toLowerCase());
    setPage(1);
  }, [slug]);

  // Load categories once on mount.
  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const allCats = await getCategories();
        if (cancelled) return;
        const normalized: BlogCategoryOption[] = Array.isArray(allCats)
          ? allCats
              .filter((c: any) => c && c.slug)
              .map((c: any) => ({
                id: Number(c.id),
                name: decodeEntities(c.name || c.slug).trim(),
                slug: String(c.slug).toLowerCase(),
              }))
          : [];
        setCategories(normalized);
      } catch (err: any) {
        console.warn('Failed to fetch categories client-side:', err?.message || err);
      } finally {
        if (!cancelled) setCategoriesLoaded(true);
      }
    }
    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load paginated posts for current filter, search, and page.
  useEffect(() => {
    if (!categoriesLoaded) return;

    const { categoryIdsParam, hasMatch } = resolveCategoryFilterIds(selectedSlug, categories);
    if (!hasMatch) {
      setPosts([]);
      setTotalPages(1);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadPosts() {
      setLoading(true);
      try {
        const { posts: postItems, totalPages: pagesCount } = await getPosts({
          page,
          perPage: CATEGORY_PAGE_SIZE,
          categories: categoryIdsParam,
          search,
        });
        if (cancelled) return;
        setPosts(Array.isArray(postItems) ? postItems : []);
        setTotalPages(Math.max(1, Number(pagesCount) || 1));
      } catch (err: any) {
        if (cancelled) return;
        console.warn('Failed to fetch posts client-side:', err?.message || err);
        setPosts([]);
        setTotalPages(1);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPosts();
    return () => {
      cancelled = true;
    };
  }, [categoriesLoaded, categories, selectedSlug, page, search]);

  const activeCategory = categories.find((c) => c.slug === selectedSlug);
  const pageTitle =
    selectedSlug === 'all'
      ? 'All Articles'
      : activeCategory?.name || formatCategoryTitleFromSlug(selectedSlug);

  const cards = useMemo(() => posts.map((p) => buildCategoryCardData(p)), [posts]);
  const paginationItems = useMemo(() => buildPaginationItems(page, totalPages), [page, totalPages]);

  const handleSelectCategory = (nextSlug: string) => {
    if (nextSlug === selectedSlug) return;
    setPage(1);
    setSelectedSlug(nextSlug);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    setPage(nextPage);
    listingTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="min-h-screen bg-white">
      <PageHeader
        title={pageTitle}
        description={
          selectedSlug === 'all'
            ? 'Explore the latest insights across all categories'
            : `Explore the latest insights in ${pageTitle}`
        }
        breadcrumbSchema={false}
        breadcrumb={[
          { name: 'Blogs', href: '/blogs' },
          { name: pageTitle, href: '#' },
        ]}
      />

      <section className="section-padding bg-white">
        <div ref={listingTopRef} id="category-listing" className="container-custom scroll-mt-24">
          {/* Top Search & Horizontal Category Filter Bar */}
          <div className="mb-8 md:mb-10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="relative flex-1 max-w-xl">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-gray pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search blog posts"
                  placeholder="Search blog posts..."
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  className="w-full pl-12 pr-10 py-3.5 rounded-box-sm bg-gray-50 border border-gray-200 text-dark placeholder:text-gray-400 focus:bg-white focus:border-[#0753f6] focus:ring-2 focus:ring-[#0753f6]/15 outline-none transition-all"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setPage(1);
                      setSearch('');
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-dark hover:bg-gray-200/60 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Pills: horizontally scrollable on mobile without page overflow, wrapped on md+ */}
            <div
              role="group"
              aria-label="Filter articles by category"
              className="w-full max-w-full min-w-0 overflow-x-auto pb-2 md:pb-0 md:overflow-visible [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex flex-nowrap md:flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={selectedSlug === 'all'}
                  onClick={() => handleSelectCategory('all')}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0753f6] focus-visible:ring-offset-2 ${
                    selectedSlug === 'all'
                      ? 'bg-[#0753f6] text-white border-[#0753f6] shadow-[0_6px_16px_-6px_rgba(7,83,246,0.55)]'
                      : 'bg-gray-50 text-dark border-gray-200 hover:bg-white hover:border-[#0753f6]/50 hover:text-[#0753f6]'
                  }`}
                >
                  All
                </button>

                {categories.map((cat) => {
                  const isActive = selectedSlug === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectCategory(cat.slug)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0753f6] focus-visible:ring-offset-2 ${
                        isActive
                          ? 'bg-[#0753f6] text-white border-[#0753f6] shadow-[0_6px_16px_-6px_rgba(7,83,246,0.55)]'
                          : 'bg-gray-50 text-dark border-gray-200 hover:bg-white hover:border-[#0753f6]/50 hover:text-[#0753f6]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-box-lg border border-gray-100 bg-white overflow-hidden shadow-[0_4px_20px_rgba(5,4,74,0.05)] animate-pulse"
                >
                  <div className="aspect-video w-full bg-gray-100" />
                  <div className="p-5 sm:p-6 space-y-3">
                    <div className="h-5 w-24 rounded-full bg-gray-100" />
                    <div className="h-6 w-4/5 rounded bg-gray-100" />
                    <div className="h-4 w-full rounded bg-gray-100" />
                    <div className="h-4 w-2/3 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && cards.length === 0 && (
            <div className="rounded-box-lg border border-gray-200 bg-gray-50/70 px-6 py-12 text-center">
              <p className="text-base sm:text-lg font-semibold text-dark mb-2">
                No posts found.
              </p>
              <p className="text-sm text-text-gray mb-5">
                Try another keyword or browse all published categories.
              </p>
              {(selectedSlug !== 'all' || search.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                    setSelectedSlug('all');
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-[#0753f6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0645cf] transition-colors cursor-pointer"
                >
                  View All Articles
                </button>
              )}
            </div>
          )}

          {/* Two-Column Responsive Article Card Grid */}
          {!loading && cards.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {cards.map((card) => (
                <article
                  key={card.id}
                  className="group relative flex flex-col h-full min-w-0 bg-white rounded-box-lg border border-gray-100 shadow-[0_4px_20px_rgba(5,4,74,0.06)] transition-all duration-300 md:hover:-translate-y-1 hover:shadow-[0_14px_32px_-12px_rgba(5,4,74,0.14)] hover:border-[#0753f6]/25 overflow-hidden"
                >
                  {/* 1. Featured Image (natural aspect ratio, full card width, clipped to rounded card top) */}
                  <div className="w-full overflow-hidden rounded-t-[18px] border-b border-gray-100">
                    <img
                      src={card.image}
                      alt={card.imageAlt}
                      loading="lazy"
                      decoding="async"
                      onError={handleCategoryImageError}
                      className="block w-full h-auto"
                    />
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-col flex-1 p-5 sm:p-6">
                    {/* 2. Category Badges */}
                    {card.categories.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {card.categories.map((catName, idx) => (
                          <span
                            key={`${catName}-${idx}`}
                            className="inline-flex items-center px-3 py-1 rounded-full bg-[#0753f6]/8 text-[#0753f6] text-xs font-semibold"
                          >
                            {catName}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* 3. Blog Title */}
                    <h2 className="text-lg sm:text-xl font-bold leading-snug text-dark mb-3 group-hover:text-[#0753f6] transition-colors">
                      {card.title}
                    </h2>

                    {/* 4. Short Excerpt */}
                    {card.excerpt && (
                      <p className="text-text-gray text-sm leading-relaxed mb-5 line-clamp-3">
                        {card.excerpt}
                      </p>
                    )}

                    {/* 5. Read More Link (expands click area across full card cleanly) */}
                    <Link
                      href={card.href}
                      className="mt-auto inline-flex items-center gap-2 text-[#0753f6] hover:text-accent font-bold text-sm transition-colors after:absolute after:inset-0 focus:outline-none focus-visible:underline"
                    >
                      Read More
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <nav
              aria-label="Category pagination"
              className="mt-10 md:mt-12 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 bg-white text-sm font-semibold text-dark hover:border-[#0753f6]/50 hover:text-[#0753f6] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Prev
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {paginationItems.map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 py-2 text-sm font-medium text-gray-400 select-none"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      aria-label={`Page ${item}`}
                      aria-current={item === page ? 'page' : undefined}
                      onClick={() => handlePageChange(item)}
                      className={`min-w-10 h-10 px-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                        item === page
                          ? 'bg-[#0753f6] text-white border-[#0753f6] shadow-[0_6px_16px_-6px_rgba(7,83,246,0.55)]'
                          : 'bg-white text-dark border-gray-200 hover:border-[#0753f6]/50 hover:text-[#0753f6]'
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 bg-white text-sm font-semibold text-dark hover:border-[#0753f6]/50 hover:text-[#0753f6] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </section>

      <CTABottomSection />
    </main>
  );
}
