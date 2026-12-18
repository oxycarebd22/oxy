import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleCard } from "@/components/article/ArticleCard";
import { Button } from "@/components/ui/Button";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getCategories, getArticles } from "@/lib/services";
import type { Site, Category, ArticleSummary, PaginatedResponse } from "@/lib/types";
import { ChevronLeft, ChevronRight, BookOpen, Tag } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface CategoryPageProps {
  site: Site;
  category: Category;
  articles: PaginatedResponse<ArticleSummary>;
  allCategories: Category[];
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);
  const site = await getSite();

  if (!category) {
    return { title: "Category Not Found" };
  }

  return {
    title: category.name,
    description: category.description || category.meta_description || `Browse ${category.name} articles on ${site.name}`,
    openGraph: {
      title: category.name,
      description: category.description || category.meta_description || "",
      type: "website",
    },
  };
}

export default async function CategoryPage({ site, category, articles, allCategories }: CategoryPageProps) {
  if (!category) {
    notFound();
  }

  const parentCategory = category.parent_id
    ? allCategories.find((c) => c.id === category.parent_id)
    : null;

  const breadcrumbs = [
    { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
    { name: "Categories", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories` },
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

  const currentPage = 1; // Will be handled by searchParams in real implementation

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
                    <span className="text-oxy-text font-medium" aria-current="page">{crumb.name}</span>
                  ) : (
                    <Link href={crumb.url} className="hover:text-oxy-cyan-400 transition-colors">{crumb.name}</Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex items-center gap-3 mb-4">
            {category.icon && <span className="text-3xl" role="img" aria-hidden="true">{category.icon}</span>}
            {category.color && <div className="h-8 w-8 rounded-full" style={{ backgroundColor: category.color }} />}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">{category.name}</h1>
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

          {category.description && <p className="text-lg text-oxy-muted max-w-3xl">{category.description}</p>}
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container">
          {articles.items.length > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.items.map((article) => (
                  <ArticleCard key={article.id} article={article} variant="default" />
                ))}
              </div>

              {articles.pages > 1 && (
                <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
                  <Button variant="secondary" size="sm" disabled aria-label="Previous page">
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-4 text-oxy-muted">
                    Page 1 of {articles.pages}
                  </span>
                  <Button variant="secondary" size="sm" disabled={articles.pages <= 1} aria-label="Next page">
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
              <h2 className="text-xl font-semibold mb-2">No articles in this category</h2>
              <p className="text-oxy-muted">Check back soon for new content.</p>
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}