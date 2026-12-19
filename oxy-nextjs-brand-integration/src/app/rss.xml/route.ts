import { getArticles } from "@/lib/services";
import type { ArticleSummary } from "@/lib/types";

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const siteName = "oxy";

  let items: ArticleSummary[] = [];
  try {
    const response = await getArticles({ page_size: 100 });
    items = Array.isArray(response?.items) ? response.items : [];
  } catch {
    items = [];
  }

  const rssItems = items
    .map(
      (article) => `
    <item>
      <title><![CDATA[${article.title}]]></title>
      <link>${siteUrl}/articles/${article.slug}</link>
      <guid isPermaLink="true">${siteUrl}/articles/${article.slug}</guid>
      <description><![CDATA[${article.excerpt || ""}]]></description>
      <content:encoded><![CDATA[${article.excerpt || ""}]]></content:encoded>
      <pubDate>${new Date(article.published_at || article.updated_at).toUTCString()}</pubDate>
      <author>${article.author.name}</author>
      ${article.category ? `<category>${article.category.name}</category>` : ""}
      ${(article.tags ?? []).map((tag) => `<category>${tag.name}</category>`).join("")}
    </item>
  `,
    )
    .join("");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${siteName} — Latest Articles</title>
    <link>${siteUrl}</link>
    <description>Explore Technology, AI, Cybersecurity, and Programming with ${siteName}.</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
    <generator>oxy RSS Generator</generator>
    ${rssItems}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
