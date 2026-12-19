import type { ArticleDetail, Site } from "@/lib/types";
import {
  generateArticleJsonLd,
  generateBreadcrumbJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/seo";

interface ArticleJsonLdProps {
  article: ArticleDetail;
  site: Site;
}

export function ArticleJsonLd({ article, site }: ArticleJsonLdProps) {
  const jsonLd = generateArticleJsonLd(article, site);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

interface BreadcrumbJsonLdProps {
  items: Array<{ name: string; url: string }>;
}

export function BreadcrumbJsonLd({ items }: BreadcrumbJsonLdProps) {
  const jsonLd = generateBreadcrumbJsonLd(items);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

interface WebSiteJsonLdProps {
  site: Site;
}

export function WebSiteJsonLd({ site }: WebSiteJsonLdProps) {
  const jsonLd = generateWebSiteJsonLd(site);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
