import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { Calendar, Clock, User, Tag, Bookmark } from "lucide-react";
import type { ArticleSummary, ArticleDetail } from "@/lib/types";

interface ArticleCardProps {
  article: ArticleSummary | ArticleDetail;
  variant?: "default" | "featured" | "compact";
  showExcerpt?: boolean;
}

export function ArticleCard({
  article,
  variant = "default",
  showExcerpt = true,
}: ArticleCardProps) {
  const isFeatured = variant === "featured" || article.is_featured;

  if (variant === "compact") {
    return (
      <Link
        href={`/articles/${article.slug}`}
        className="flex gap-3 p-3 rounded-lg bg-oxy-navy-900/50 border border-oxy-border/50 hover:border-oxy-cyan-400/50 hover:bg-oxy-navy-900 transition-all duration-200"
        aria-label={`Read ${article.title}`}
      >
        {article.featured_image_url && (
          <div className="relative h-20 w-28 flex-shrink-0 rounded-lg overflow-hidden">
            <Image
              src={article.featured_image_url}
              alt={article.featured_image_alt || article.title}
              fill
              className="object-cover"
              sizes="112px"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-oxy-text line-clamp-2">
            {article.title}
          </h3>
          <div className="flex items-center gap-3 mt-2 text-xs text-oxy-muted">
            <time dateTime={article.published_at || article.updated_at}>
              {article.published_at
                ? formatRelativeTime(article.published_at)
                : formatRelativeTime(article.updated_at)}
            </time>
            {article.category && (
              <span className="px-1.5 py-0.5 rounded bg-oxy-blue-600/20 text-oxy-blue-400 text-xs">
                {article.category.name}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <article
      className={cn(
        "group",
        isFeatured ? "grid md:grid-cols-12 gap-6 p-6" : "flex flex-col p-6",
      )}
    >
      {(isFeatured || variant === "default") && article.featured_image_url && (
        <Link
          href={`/articles/${article.slug}`}
          className={cn(
            "relative rounded-xl overflow-hidden",
            isFeatured
              ? "md:col-span-5 h-full min-h-[200px]"
              : "aspect-video mb-4",
          )}
          aria-label={`Read ${article.title}`}
        >
          <Image
            src={article.featured_image_url}
            alt={article.featured_image_alt || article.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes={
              isFeatured
                ? "(max-width: 768px) 100vw, 40vw"
                : "(max-width: 768px) 100vw, 50vw"
            }
            loading={isFeatured ? "eager" : "lazy"}
          />
          {article.is_featured && (
            <span className="absolute top-3 left-3 badge-primary">
              Featured
            </span>
          )}
        </Link>
      )}

      <div
        className={cn("flex flex-col", isFeatured ? "md:col-span-7" : "flex-1")}
      >
        <div className="flex items-center gap-3 text-sm text-oxy-muted mb-3">
          <time
            dateTime={article.published_at || article.updated_at}
            className="flex items-center gap-1"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {article.published_at
              ? formatDate(article.published_at)
              : formatDate(article.updated_at)}
          </time>
          {article.category && (
            <Link
              href={`/categories/${article.category.slug}`}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-oxy-blue-600/20 text-oxy-blue-400 hover:bg-oxy-blue-600/30 transition-colors"
            >
              {article.category.name}
            </Link>
          )}
          {article.reading_time_minutes && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.reading_time_minutes} min read
            </span>
          )}
        </div>

        <Link href={`/articles/${article.slug}`} className="block">
          <h2
            className={cn(
              "font-semibold tracking-tight transition-colors",
              isFeatured ? "text-2xl md:text-3xl" : "text-xl",
              "hover:text-oxy-cyan-400",
            )}
          >
            {article.title}
          </h2>
        </Link>

        {showExcerpt && article.excerpt && (
          <p
            className={cn(
              "mt-3 text-oxy-muted leading-relaxed",
              isFeatured ? "text-base" : "text-sm",
            )}
          >
            {article.excerpt}
          </p>
        )}

        <div
          className={cn(
            "mt-4 flex flex-wrap items-center gap-3",
            isFeatured ? "pt-4 border-t border-oxy-border" : "",
          )}
        >
          <Link
            href={`/authors/${article.author.slug}`}
            className="flex items-center gap-2 text-sm text-oxy-muted hover:text-oxy-cyan-400 transition-colors"
          >
            {article.author.avatar_url ? (
              <Image
                src={article.author.avatar_url}
                alt=""
                width={28}
                height={28}
                className="rounded-full"
              />
            ) : (
              <div className="h-7 w-7 rounded-full bg-oxy-blue-600/20 flex items-center justify-center text-xs font-medium text-oxy-blue-400">
                {article.author.name.charAt(0)}
              </div>
            )}
            <span className="font-medium text-oxy-text">
              {article.author.name}
            </span>
          </Link>

          {article.tags && article.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {article.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag.id}
                  className="px-2 py-0.5 rounded text-xs font-medium border"
                  style={{
                    backgroundColor: tag.color
                      ? `${tag.color}20`
                      : "var(--oxy-navy-800)",
                    borderColor: tag.color
                      ? `${tag.color}40`
                      : "var(--oxy-border)",
                    color: tag.color || "var(--oxy-muted)",
                  }}
                >
                  {tag.name}
                </span>
              ))}
              {article.tags.length > 3 && (
                <span className="px-2 py-0.5 rounded text-xs font-medium text-oxy-muted border border-oxy-border">
                  +{article.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
