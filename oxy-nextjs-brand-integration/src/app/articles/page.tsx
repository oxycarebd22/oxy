"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleCard } from "@/components/article/ArticleCard";
import { Button } from "@/components/ui/Button";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getArticles, getCategories } from "@/lib/services";
import { Label } from "@/components/ui/Label";
import type {
  Site,
  Category,
  ArticleSummary,
  PaginatedResponse,
} from "@/lib/types";
import { ChevronLeft, ChevronRight, Filter, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function ArticlesPage() {
  const searchParams = useSearchParams();
  const [site, setSite] = useState<Site | null>(null);
  const [articles, setArticles] =
    useState<PaginatedResponse<ArticleSummary> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [siteData, articlesData, categoriesData] = await Promise.all([
          getSite(),
          getArticles({
            category_slug: searchParams.get("category_slug") || undefined,
            author_slug: searchParams.get("author_slug") || undefined,
            tag_slug: searchParams.get("tag_slug") || undefined,
            featured:
              searchParams.get("featured") === "true" ? true : undefined,
            page: searchParams.get("page")
              ? parseInt(searchParams.get("page")!)
              : undefined,
          }),
          getCategories(),
        ]);
        setSite(siteData);
        setArticles(articlesData);
        setCategories(categoriesData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [searchParams.toString()]);

  if (loading) {
    return (
      <MainLayout>
        <BreadcrumbJsonLd
          items={[
            {
              name: "Home",
              url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            },
            {
              name: "Articles",
              url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/articles`,
            },
          ]}
        />
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Articles</h1>
              <p className="text-oxy-muted mt-1">Loading...</p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <div
          className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300"
          role="alert"
        >
          {error}
        </div>
      </MainLayout>
    );
  }

  if (!site || !articles) {
    return (
      <MainLayout>
        <div>No data</div>
      </MainLayout>
    );
  }

  const currentPage = parseInt(
    new URLSearchParams(window.location.search).get("page") || "1",
    10,
  );

  const buildUrl = (params: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) sp.set(key, value);
    });
    return `/articles${sp.toString() ? `?${sp.toString()}` : ""}`;
  };

  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          {
            name: "Home",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
          },
          {
            name: "Articles",
            url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/articles`,
          },
        ]}
      />

      <section className="py-12 lg:py-16 border-b border-oxy-border">
        <div className="oxy-container">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">Articles</h1>
              <p className="text-oxy-muted mt-2">
                {articles.total} article{articles.total !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Label htmlFor="category-filter" className="sr-only">
                Filter by category
              </Label>
              <select
                id="category-filter"
                className="input py-2 pr-10 min-w-[200px]"
                onChange={(e) =>
                  (window.location.href = buildUrl({
                    ...Object.fromEntries(
                      new URLSearchParams(window.location.search),
                    ),
                    category_slug: e.target.value || undefined,
                    page: undefined,
                  }))
                }
                value={
                  new URLSearchParams(window.location.search).get(
                    "category_slug",
                  ) || ""
                }
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              {(new URLSearchParams(window.location.search).get(
                "category_slug",
              ) ||
                new URLSearchParams(window.location.search).get(
                  "author_slug",
                ) ||
                new URLSearchParams(window.location.search).get("tag_slug") ||
                new URLSearchParams(window.location.search).get(
                  "featured",
                )) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => (window.location.href = "/articles")}
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container">
          {articles.items.length > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.items.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant="default"
                  />
                ))}
              </div>

              {articles.pages > 1 && (
                <nav
                  className="mt-12 flex items-center justify-center gap-2"
                  aria-label="Pagination"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() =>
                      (window.location.href = buildUrl({
                        ...Object.fromEntries(
                          new URLSearchParams(window.location.search),
                        ),
                        page: (currentPage - 1).toString(),
                      }))
                    }
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  <div
                    className="flex items-center gap-1"
                    role="navigation"
                    aria-label="Page numbers"
                  >
                    {Array.from({ length: articles.pages }, (_, i) => i + 1)
                      .filter((page) => {
                        if (articles.pages <= 7) return true;
                        if (page === 1 || page === articles.pages) return true;
                        if (page >= currentPage - 1 && page <= currentPage + 1)
                          return true;
                        return false;
                      })
                      .map((page, index, array) => {
                        const prevPage = array[index - 1];
                        const showEllipsis = prevPage && page - prevPage > 1;
                        return (
                          <span key={page}>
                            {showEllipsis && (
                              <span className="px-2 text-oxy-muted">...</span>
                            )}
                            <Button
                              variant={
                                page === currentPage ? "primary" : "ghost"
                              }
                              size="sm"
                              onClick={() =>
                                (window.location.href = buildUrl({
                                  ...Object.fromEntries(
                                    new URLSearchParams(window.location.search),
                                  ),
                                  page: page.toString(),
                                }))
                              }
                              aria-label={`Page ${page}`}
                              aria-current={
                                page === currentPage ? "page" : undefined
                              }
                            >
                              {page}
                            </Button>
                          </span>
                        );
                      })}
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === articles.pages}
                    onClick={() =>
                      (window.location.href = buildUrl({
                        ...Object.fromEntries(
                          new URLSearchParams(window.location.search),
                        ),
                        page: (currentPage + 1).toString(),
                      }))
                    }
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </nav>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-oxy-navy-800 flex items-center justify-center">
                <Filter className="h-8 w-8 text-oxy-muted" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No articles found</h2>
              <p className="text-oxy-muted mb-6">
                {new URLSearchParams(window.location.search).get(
                  "category_slug",
                ) ||
                new URLSearchParams(window.location.search).get(
                  "author_slug",
                ) ||
                new URLSearchParams(window.location.search).get("tag_slug") ||
                new URLSearchParams(window.location.search).get("featured")
                  ? "Try adjusting your filters or"
                  : "Check back soon for new content."}
              </p>
              {(new URLSearchParams(window.location.search).get(
                "category_slug",
              ) ||
                new URLSearchParams(window.location.search).get(
                  "author_slug",
                ) ||
                new URLSearchParams(window.location.search).get("tag_slug") ||
                new URLSearchParams(window.location.search).get(
                  "featured",
                )) && (
                <Button
                  variant="ghost"
                  onClick={() => (window.location.href = "/articles")}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}
