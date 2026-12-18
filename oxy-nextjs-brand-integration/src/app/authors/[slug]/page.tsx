import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";
import { ArticleCard } from "@/components/article/ArticleCard";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getAuthors, getArticles } from "@/lib/services";
import type { Site, Author, ArticleSummary, PaginatedResponse } from "@/lib/types";
import { ChevronLeft, Calendar, Clock, User, Mail, Twitter, Github, Linkedin, Globe } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

interface AuthorPageProps {
  site: Site;
  author: Author;
  articles: PaginatedResponse<ArticleSummary>;
  allAuthors: Author[];
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const authors = await getAuthors();
  const author = authors.find((a) => a.slug === slug);
  const site = await getSite();

  if (!author) {
    return { title: "Author Not Found" };
  }

  return {
    title: author.name,
    description: author.bio || `Read articles by ${author.name} on ${site.name}`,
    openGraph: {
      title: author.name,
      description: author.bio || "",
      type: "profile",
      images: author.avatar_url ? [author.avatar_url] : [],
    },
  };
}

export default async function AuthorPage({ site, author, articles, allAuthors }: AuthorPageProps) {
  if (!author) {
    notFound();
  }

  const breadcrumbs = [
    { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
    { name: "Authors", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/authors` },
    { name: author.name, url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/authors/${author.slug}` },
  ];

  return (
    <MainLayout>
      <BreadcrumbJsonLd items={breadcrumbs} />

      <section className="py-12 lg:py-16 border-b border-oxy-border">
        <div className="oxy-container max-w-4xl">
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

          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-shrink-0">
              {author.avatar_url ? (
                <Image
                  src={author.avatar_url}
                  alt={author.name}
                  width={128}
                  height={128}
                  className="rounded-full border-4 border-oxy-border"
                />
              ) : (
                <div className="h-32 w-32 rounded-full bg-oxy-blue-600/20 flex items-center justify-center border-4 border-oxy-border">
                  <span className="text-4xl font-bold text-oxy-blue-400">{author.name.charAt(0)}</span>
                </div>
              )}
            </div>

            <div className="flex-1">
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">{author.name}</h1>
              {author.bio && <p className="text-lg text-oxy-muted mb-6">{author.bio}</p>}

              <div className="flex flex-wrap gap-6 text-sm text-oxy-muted">
                {author.twitter_url && (
                  <a href={author.twitter_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-oxy-cyan-400 transition-colors">
                    <Twitter className="h-4 w-4" /> Twitter
                  </a>
                )}
                {author.github_url && (
                  <a href={author.github_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-oxy-cyan-400 transition-colors">
                    <Github className="h-4 w-4" /> GitHub
                  </a>
                )}
                {author.linkedin_url && (
                  <a href={author.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-oxy-cyan-400 transition-colors">
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                )}
                {author.website_url && (
                  <a href={author.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-oxy-cyan-400 transition-colors">
                    <Globe className="h-4 w-4" /> Website
                  </a>
                )}
                {author.email && (
                  <a href={`mailto:${author.email}`} className="flex items-center gap-1.5 hover:text-oxy-cyan-400 transition-colors">
                    <Mail className="h-4 w-4" /> Email
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container max-w-4xl">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold">Articles by {author.name}</h2>
            <span className="text-oxy-muted">{articles.total} article{articles.total !== 1 ? "s" : ""}</span>
          </div>

          {articles.items.length > 0 ? (
            <div className="space-y-6">
              {articles.items.map((article) => (
                <ArticleCard key={article.id} article={article} variant="compact" />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-oxy-navy-800 flex items-center justify-center">
                <User className="h-8 w-8 text-oxy-muted" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No articles yet</h2>
              <p className="text-oxy-muted">Check back soon for new content from {author.name}.</p>
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}