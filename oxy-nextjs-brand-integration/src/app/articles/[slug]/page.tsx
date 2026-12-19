import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleContent } from "@/components/article/ArticleContent";
import { ArticleJsonLd, BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getArticle, getCategories } from "@/lib/services";
import type { Site, ArticleDetail, Category } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Calendar, Clock, User, Tag, Share2, ChevronLeft } from "lucide-react";
import Link from "next/link";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  const site = await getSite();

  if (!article) {
    return { title: "Article Not Found" };
  }

  return {
    title: article.title,
    description:
      article.excerpt ||
      article.meta_description ||
      `Read ${article.title} on ${site.name}`,
    openGraph: {
      title: article.og_title || article.title,
      description:
        article.og_description ||
        article.excerpt ||
        article.meta_description ||
        "",
      type: "article",
      publishedTime: article.published_at || undefined,
      modifiedTime: article.updated_at,
      authors: [article.author.name],
      images: article.og_image_url ? [article.og_image_url] : [],
    },
    twitter: {
      card:
        (article.twitter_card as
          "summary" | "summary_large_image" | "player" | "app") ||
        "summary_large_image",
      title: article.twitter_title || article.title,
      description: article.twitter_description || article.excerpt || "",
      images: article.twitter_image_url ? [article.twitter_image_url] : [],
    },
    other: {
      "article:published_time": article.published_at || "",
      "article:modified_time": article.updated_at,
      "article:author": article.author.name,
      "article:section": article.category?.name || "",
      "article:tag": article.tags.map((t) => t.name).join(","),
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const [article, site, categories] = await Promise.all([
    getArticle(slug),
    getSite(),
    getCategories(),
  ]);

  if (!article) {
    notFound();
  }

  const breadcrumbs = [
    {
      name: "Home",
      url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    },
    {
      name: "Articles",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/articles`,
    },
    {
      name: article.title,
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/articles/${article.slug}`,
    },
  ];

  if (article.category) {
    breadcrumbs.splice(2, 0, {
      name: article.category.name,
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/categories/${article.category.slug}`,
    });
  }

  return (
    <MainLayout>
      <ArticleJsonLd article={article} site={site} />
      <BreadcrumbJsonLd items={breadcrumbs} />

      <article className="py-12 lg:py-16">
        <div className="oxy-container max-w-4xl">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-oxy-muted">
              {breadcrumbs.map((crumb, index) => (
                <li key={crumb.name} className="flex items-center gap-2">
                  {index > 0 && <ChevronLeft className="h-4 w-4" />}
                  {index === breadcrumbs.length - 1 ? (
                    <span
                      className="text-oxy-text font-medium truncate max-w-[200px]"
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

          <header className="mb-10">
            {article.category && (
              <Link
                href={`/categories/${article.category.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-oxy-blue-600/20 text-oxy-blue-400 text-sm font-medium mb-4 hover:bg-oxy-blue-600/30 transition-colors"
              >
                {article.category.name}
              </Link>
            )}

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance mb-6">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="text-xl text-oxy-muted leading-relaxed mb-8 max-w-3xl">
                {article.excerpt}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-6 text-sm text-oxy-muted">
              <div className="flex items-center gap-2">
                {article.author.avatar_url ? (
                  <Image
                    src={article.author.avatar_url}
                    alt=""
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-oxy-blue-600/20 flex items-center justify-center text-sm font-medium text-oxy-blue-400">
                    {article.author.name.charAt(0)}
                  </div>
                )}
                <div>
                  <Link
                    href={`/authors/${article.author.slug}`}
                    className="font-medium text-oxy-text hover:text-oxy-cyan-400"
                  >
                    {article.author.name}
                  </Link>
                  <div className="text-xs">
                    {formatDate(article.published_at)}
                  </div>
                </div>
              </div>

              {article.published_at && (
                <time
                  dateTime={article.published_at}
                  className="flex items-center gap-1.5"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  {formatDate(article.published_at)}
                </time>
              )}

              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" aria-hidden="true" />
                {article.reading_time_minutes} min read
              </span>
            </div>

            {article.tags.length > 0 && (
              <div
                className="mt-6 flex flex-wrap gap-2"
                role="list"
                aria-label="Tags"
              >
                {article.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-3 py-1 rounded-full text-sm font-medium border"
                    style={{
                      backgroundColor: tag.color
                        ? `${tag.color}20`
                        : "var(--oxy-navy-800)",
                      borderColor: tag.color
                        ? `${tag.color}40`
                        : "var(--oxy-border)",
                      color: tag.color || "var(--oxy-muted)",
                    }}
                    role="listitem"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </header>

          {article.featured_image_url && (
            <figure className="mb-12 rounded-xl overflow-hidden">
              <Image
                src={article.featured_image_url}
                alt={article.featured_image_alt || article.title}
                width={1200}
                height={630}
                className="w-full h-auto"
                priority
                sizes="(max-width: 768px) 100vw, 800px"
              />
              {article.featured_image_alt && (
                <figcaption className="mt-2 text-sm text-oxy-muted text-center">
                  {article.featured_image_alt}
                </figcaption>
              )}
            </figure>
          )}

          <div className="prose-custom max-w-none">
            <ArticleContent
              content={article.content}
              contentFormat={article.content_format as "html" | "markdown"}
            />
          </div>

          {article.allow_comments && (
            <section className="mt-16 pt-8 border-t border-oxy-border">
              <h2 className="text-2xl font-bold mb-4">Comments</h2>
              <p className="text-oxy-muted">
                Comments are powered by a third-party service. Please enable
                JavaScript to view them.
              </p>
            </section>
          )}

          <footer className="mt-16 pt-8 border-t border-oxy-border">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-oxy-muted" aria-hidden="true" />
                <span className="text-sm text-oxy-muted">Share:</span>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL}/articles/${article.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-oxy-navy-800 text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-700 transition-colors"
                  aria-label="Share on Twitter"
                >
                  <svg
                    className="h-5 w-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL}/articles/${article.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-oxy-navy-800 text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-700 transition-colors"
                  aria-label="Share on LinkedIn"
                >
                  <svg
                    className="h-5 w-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 24 22.222 0h.003z" />
                  </svg>
                </a>
              </div>

              <Link
                href="/articles"
                className="text-sm text-oxy-muted hover:text-oxy-cyan-400 transition-colors"
              >
                ← Back to Articles
              </Link>
            </div>
          </footer>
        </div>
      </article>
    </MainLayout>
  );
}

import Image from "next/image";
