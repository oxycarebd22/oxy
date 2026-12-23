import type { ArticleDetail, Site } from "@/lib/types";

export function generateArticleJsonLd(article: ArticleDetail, site: Site) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const articleUrl = `${siteUrl}/articles/${article.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": article.schema_type || "Article",
    headline: article.title,
    description: article.excerpt || article.meta_description,
    image:
      article.og_image_url ||
      article.featured_image_url ||
      `${siteUrl}/brand/oxy-og-1200x630.png`,
    datePublished: article.published_at,
    dateModified: article.updated_at,
    author: {
      "@type": "Person",
      name: article.author.name,
      url: `${siteUrl}/authors/${article.author.slug}`,
      image: article.author.avatar_url,
    },
    publisher: {
      "@type": "Organization",
      name: site.name,
      logo: {
        "@type": "ImageObject",
        url: site.logo_url || `${siteUrl}/brand/oxy-logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    ...((article.tags?.length ?? 0) > 0 && {
      keywords: article.tags.map((t) => t.name).join(", "),
    }),
    ...((article.tags?.length ?? 0) > 0 && {
      articleSection: article.tags.map((t) => t.name),
    }),
  };
}

export function generateBreadcrumbJsonLd(
  items: Array<{ name: string; url: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function generateWebSiteJsonLd(site: Site) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function generateOrganizationJsonLd(site: Site) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: siteUrl,
    logo: site.logo_url || `${siteUrl}/brand/oxy-logo.png`,
    sameAs: [
      site.description ? "" : "", // Add social URLs when available
    ].filter(Boolean),
  };
}
