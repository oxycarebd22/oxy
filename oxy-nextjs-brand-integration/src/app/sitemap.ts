import { MetadataRoute } from "next";
import { getArticles, getCategories, getAuthors } from "@/lib/services";
import type { ArticleSummary, Category, Author } from "@/lib/types";

const PAGE_SIZE = 100;

async function fetchAllArticles(): Promise<ArticleSummary[]> {
  try {
    const allArticles: ArticleSummary[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const response = await getArticles({ page, page_size: PAGE_SIZE });
      allArticles.push(...response.items);
      hasMore = page < response.pages;
      page += 1;
    }

    return allArticles;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  let allArticles: ArticleSummary[] = [];
  let categories: Category[] = [];
  let authors: Author[] = [];

  try {
    allArticles = await fetchAllArticles();
  } catch {
    allArticles = [];
  }
  try {
    categories = await getCategories();
  } catch {
    categories = [];
  }
  try {
    authors = await getAuthors();
  } catch {
    authors = [];
  }

  const staticPages = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    {
      url: `${siteUrl}/articles`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    {
      url: `${siteUrl}/categories`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    },
    {
      url: `${siteUrl}/authors`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
    {
      url: `${siteUrl}/disclaimer`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
    {
      url: `${siteUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${siteUrl}/advertise`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${siteUrl}/newsletter`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
  ];

  const articleUrls = allArticles.map((article) => ({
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
