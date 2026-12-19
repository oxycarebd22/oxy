import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleCard } from "@/components/article/ArticleCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { WebSiteJsonLd, ArticleJsonLd } from "@/components/seo/JsonLd";
import { getSite, getArticles, getCategories } from "@/lib/services";
import type {
  Site,
  Category,
  ArticleSummary,
  ArticleDetail,
} from "@/lib/types";
import {
  ArrowRight,
  BookOpen,
  Code,
  Shield,
  Zap,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Learn • Build • Grow",
  description:
    "Explore Technology, AI, Cybersecurity, and Programming with oxy. Practical guides, tutorials, and deep dives for developers.",
  openGraph: {
    title: "oxy — Learn • Build • Grow",
    description:
      "Explore Technology, AI, Cybersecurity, and Programming with oxy.",
    type: "website",
  },
};

interface HomePageProps {
  site: Site;
  featuredArticles: ArticleSummary[];
  latestArticles: ArticleSummary[];
  categories: Category[];
}

export default async function HomePage() {
  const [site, featuredArticlesData, latestArticlesData, categories] =
    await Promise.all([
      getSite(),
      getArticles({ featured: true, page_size: 3 }),
      getArticles({ page_size: 6 }),
      getCategories(),
    ]);

  const featuredArticles = featuredArticlesData?.items ?? [];
  const latestArticles = latestArticlesData?.items ?? [];
  const safeCategories = categories ?? [];

  const stats = [
    { icon: BookOpen, label: "Articles", value: "50+" },
    { icon: Code, label: "Categories", value: safeCategories.length.toString() },
    { icon: Shield, label: "Security", value: "100%" },
    { icon: Zap, label: "Performance", value: "99+" },
  ];

  return (
    <MainLayout>
      <WebSiteJsonLd site={site} />
      {featuredArticles.length > 0 && (
        <ArticleJsonLd
          article={featuredArticles[0] as ArticleDetail}
          site={site}
        />
      )}

      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="oxy-container">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-oxy-blue-600/20 text-oxy-blue-400 text-sm font-medium mb-6">
              Welcome to oxy
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance mb-6">
              Learn <span className="oxy-gradient-text">•</span> Build{" "}
              <span className="oxy-gradient-text">•</span> Grow
            </h1>
            <p className="text-lg sm:text-xl text-oxy-muted max-w-2xl mx-auto mb-10 leading-relaxed">
              Practical guides on AI engineering, cybersecurity, programming,
              and software architecture. Written by developers, for developers.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/articles" className="btn-primary btn-lg">
                Explore Articles <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/categories" className="btn-ghost btn-lg">
                Browse Categories
              </Link>
            </div>
          </div>
        </div>

        <div
          className="absolute inset-0 -z-10 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-oxy-blue-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-oxy-violet-500/10 rounded-full blur-3xl" />
        </div>
      </section>

      <section className="py-16 lg:py-24 border-y border-oxy-border">
        <div className="oxy-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <Card key={stat.label} variant="hover" className="text-center">
                <stat.icon
                  className="h-10 w-10 mx-auto mb-4 text-oxy-cyan-400"
                  aria-hidden="true"
                />
                <div className="text-3xl font-bold text-oxy-text mb-1">
                  {stat.value}
                </div>
                <div className="text-oxy-muted text-sm">{stat.label}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {featuredArticles.length > 0 && (
        <section className="py-16 lg:py-24">
          <div className="oxy-container">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  Featured Articles
                </h2>
                <p className="text-oxy-muted mt-1">
                  Hand-picked content from our editorial team
                </p>
              </div>
              <Link href="/articles?featured=true" className="btn-ghost">
                View All <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-6">
              {featuredArticles.map((article, index) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant={index === 0 ? "featured" : "default"}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-16 lg:py-24 border-y border-oxy-border">
        <div className="oxy-container">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Latest Articles
              </h2>
              <p className="text-oxy-muted mt-1">
                Fresh content published regularly
              </p>
            </div>
            <Link href="/articles" className="btn-ghost">
              View All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant="default"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold">Categories</h2>
              <p className="text-oxy-muted mt-1">Browse articles by topic</p>
            </div>
            <Link href="/categories" className="btn-ghost">
              View All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="card group"
              >
                <div className="flex items-center gap-3 mb-3">
                  {category.icon && (
                    <span className="text-2xl" role="img" aria-hidden="true">
                      {category.icon}
                    </span>
                  )}
                  {category.color && (
                    <div
                      className="h-3 w-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: category.color }}
                    />
                  )}
                </div>
                <h3 className="font-semibold text-oxy-text group-hover:text-oxy-cyan-400 transition-colors">
                  {category.name}
                </h3>
                {category.description && (
                  <p className="mt-2 text-sm text-oxy-muted line-clamp-2">
                    {category.description}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-oxy-navy-900/50 border-y border-oxy-border">
        <div className="oxy-container text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Stay Updated</h2>
          <p className="text-oxy-muted max-w-xl mx-auto mb-8">
            Get the latest articles delivered straight to your inbox. No spam,
            unsubscribe anytime.
          </p>
          <form
            className="max-w-md mx-auto flex gap-2"
            action="/api/newsletter"
            method="POST"
          >
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              className="input flex-1"
              required
              aria-label="Email address"
            />
            <Button type="submit" size="lg">
              Subscribe
            </Button>
          </form>
          <p className="mt-4 text-sm text-oxy-muted">
            By subscribing, you agree to our{" "}
            <Link href="/privacy" className="underline hover:text-oxy-cyan-400">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </MainLayout>
  );
}
