import { MetadataRoute } from "next";
import { getArticles, getCategories, getAuthors } from "@/lib/services";
import type { ArticleSummary, Category, Author } from "@/lib/types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const [articles, categories, authors] = await Promise.all([
    getArticles({ page_size: 1000 }),
    getCategories(),
    getAuthors(),
  ]);

  const staticPages = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "daily" as const, priority: 1 },
    { url: `${siteUrl}/articles`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${siteUrl}/categories`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.6 },
    { url: `${siteUrl}/authors`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.6 },
    { url: `${siteUrl}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 },
    { url: `${siteUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 },
    { url: `${siteUrl}/privacy`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${siteUrl}/terms`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${siteUrl}/disclaimer`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.2 },
  ];

  const articleUrls = articles.items.map((article) => ({
    url: `${siteUrl}/articles/${article.slug}`,
    lastModified: new Date(article.updated_at),
    changeFrequency: "weekly" as const,
    priority: article.is_featured ? 0.9 : 0.7,
  }));

  const categoryUrls = categories.map((category) => ({
    url: `${siteUrl}/categories/${category.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const authorUrls = authors.map((author) => ({
    url: `${siteUrl}/authors/${author.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [...staticPages, ...articleUrls, ...categoryUrls, ...authorUrls];
}