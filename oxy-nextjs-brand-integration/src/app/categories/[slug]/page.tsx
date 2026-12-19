"use client";

import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleCard } from "@/components/article/ArticleCard";
import { Button } from "@/components/ui/Button";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getCategories, getArticles } from "@/lib/services";
import type {
  Site,
  Category,
  ArticleSummary,
  PaginatedResponse,
} from "@/lib/types";
import { ChevronLeft, ChevronRight, BookOpen, Tag } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [slug, setSlug] = useState<string>("");
  const [page, setPage] = useState<string>("1");
  const [site, setSite] = useState<Site | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [articles, setArticles] =
    useState<PaginatedResponse<ArticleSummary> | null>(null);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    params.then((p) => setSlug(p.slug));
    searchParams.then((p) => setPage(p.page || "1"));
  }, [params, searchParams]);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [siteData, categoriesData, articlesData] = await Promise.all([
          getSite(),
          getCategories(),
          getArticles({ category_slug: slug, page_size: 10 }),
        ]);
        const categoryData = categoriesData.find((c) => c.slug === slug);
        if (!categoryData) {
          notFound();
        }
        setSite(siteData);
        setCategory(categoryData);
        setAllCategories(categoriesData);
        setArticles(articlesData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load category",
        );
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [slug]);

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
              name: "Categories",
              url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories`,
            },
            {
              name: slug,
              url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories/${slug}`,
            },
          ]}
        />
        <div className="py-12 lg:py-16 border-b border-oxy-border">
          <div className="oxy-container">
            <h1 className="text-3xl font-bold">Loading...</h1>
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

  if (!site || !category) {
    notFound();
  }

  const parentCategory = category.parent_id
    ? allCategories.find((c) => c.id === category.parent_id)
    : null;

  const breadcrumbs = [
    {
      name: "Home",
      url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    },
    {
      name: "Categories",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories`,
    },
  ];

  if (parentCategory) {
    breadcrumbs.push({
      name: parentCategory.name,
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories/${parentCategory.slug}`,
    });
  }

  breadcrumbs.push({
    name: category.name,
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories/${category.slug}`,
  });

  return (
    <MainLayout>
      <BreadcrumbJsonLd items={breadcrumbs} />

      <section className="py-12 lg:py-16 border-b border-oxy-border">
        <div className="oxy-container">
          <nav className="mb-6" aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-oxy-muted">
              {breadcrumbs.map((crumb, index) => (
                <li key={crumb.name} className="flex items-center gap-2">
                  {index > 0 && <ChevronLeft className="h-4 w-4" />}
                  {index === breadcrumbs.length - 1 ? (
                    <span
                      className="text-oxy-text font-medium"
                      aria-current="page"
                    >
                      {crumb.name}
                    </span>
                  ) : (
                    <Link
                      href={crumb.url}
                      className="hover:text-oxy-cyan-400 transition-colors"
                    >
                      {crumb.name}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex items-center gap-3 mb-4">
            {category.icon && (
              <span className="text-3xl" role="img" aria-hidden="true">
                {category.icon}
              </span>
            )}
            {category.color && (
              <div
                className="h-8 w-8 rounded-full"
                style={{ backgroundColor: category.color }}
              />
            )}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">
                {category.name}
              </h1>
              {parentCategory && (
                <Link
                  href={`/categories/${parentCategory.slug}`}
                  className="text-sm text-oxy-muted hover:text-oxy-cyan-400"
                >
                  ← {parentCategory.name}
                </Link>
              )}
            </div>
          </div>

          {category.description && (
            <p className="text-lg text-oxy-muted max-w-3xl">
              {category.description}
            </p>
          )}
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container">
          {(articles?.items?.length ?? 0) > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles?.items?.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant="default"
                  />
                ))}
              </div>

              {(articles?.pages ?? 1) > 1 && (
                <nav
                  className="mt-12 flex items-center justify-center gap-2"
                  aria-label="Pagination"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-4 text-oxy-muted">
                    Page 1 of {articles?.pages ?? 1}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={(articles?.pages ?? 1) <= 1}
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
                <BookOpen className="h-8 w-8 text-oxy-muted" />
              </div>
              <h2 className="text-xl font-semibold mb-2">
                No articles in this category
              </h2>
              <p className="text-oxy-muted">Check back soon for new content.</p>
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}
