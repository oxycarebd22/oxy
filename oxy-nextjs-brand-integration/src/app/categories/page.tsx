import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/Card";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getCategories } from "@/lib/services";
import type { Site, Category } from "@/lib/types";
import { BookOpen, ChevronRight } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse articles by category on Technology, AI, Cybersecurity, and Programming.",
};

export default async function CategoriesPage() {
  const [site, categories] = await Promise.all([getSite(), getCategories()]);

  const topLevelCategories = categories.filter((c) => !c.parent_id);
  const subCategories = categories.filter((c) => c.parent_id);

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
        ]}
      />

      <section className="py-12 lg:py-16 border-b border-oxy-border">
        <div className="oxy-container">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">Categories</h1>
          <p className="text-oxy-muted max-w-2xl">
            Explore articles organized by topic. From AI engineering to
            cybersecurity fundamentals.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {topLevelCategories.map((category) => {
              const children = subCategories.filter(
                (c) => c.parent_id === category.id,
              );
              return (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  className="card group"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-oxy-blue-600/20 flex items-center justify-center">
                      {category.icon ? (
                        <span
                          className="text-2xl"
                          role="img"
                          aria-hidden="true"
                        >
                          {category.icon}
                        </span>
                      ) : (
                        <BookOpen className="h-6 w-6 text-oxy-blue-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-oxy-text group-hover:text-oxy-cyan-400 transition-colors">
                        {category.name}
                      </h3>
                      {category.description && (
                        <p className="mt-1 text-sm text-oxy-muted line-clamp-2">
                          {category.description}
                        </p>
                      )}
                      {children.length > 0 && (
                        <p className="mt-2 text-xs text-oxy-muted">
                          {children.length} subcategory
                          {children.length !== 1 ? "ies" : "y"}
                        </p>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-oxy-muted group-hover:text-oxy-cyan-400 transition-colors" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
