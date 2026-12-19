"use client";

import AdminLayout from "@/app/admin/layout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import {
  getAdminArticles,
  getAdminCategories,
  getAdminAuthors,
} from "@/lib/services";
import type {
  ArticleAdmin,
  Category,
  Author,
  PaginatedResponse,
} from "@/lib/types";
import {
  Plus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Clock,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In Review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
  { value: "archived", label: "Archived" },
  { value: "rejected", label: "Rejected" },
];

export default function AdminArticlesPage() {
  const searchParams = useSearchParams();
  const [articles, setArticles] =
    useState<PaginatedResponse<ArticleAdmin> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [articlesData, categoriesData, authorsData] = await Promise.all([
          getAdminArticles({
            status: searchParams.get("status") || undefined,
            category_id: searchParams.get("category_id")
              ? parseInt(searchParams.get("category_id")!)
              : undefined,
            author_id: searchParams.get("author_id")
              ? parseInt(searchParams.get("author_id")!)
              : undefined,
            page: searchParams.get("page")
              ? parseInt(searchParams.get("page")!)
              : undefined,
          }),
          getAdminCategories(),
          getAdminAuthors(),
        ]);
        setArticles(articlesData);
        setCategories(categoriesData);
        setAuthors(authorsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [searchParams.toString()]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Articles</h1>
              <p className="text-oxy-muted mt-1">Loading...</p>
            </div>
          </div>
          <Card>
            <div className="py-12 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-oxy-border border-t-oxy-cyan-400 rounded-full mx-auto" />
            </div>
          </Card>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div
            className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300"
            role="alert"
          >
            {error}
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!articles) {
    return (
      <AdminLayout>
        <div>No data</div>
      </AdminLayout>
    );
  }

  const currentPage = parseInt(searchParams.get("page") || "1", 10);

  const buildUrl = (params: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) sp.set(key, value);
    });
    return `/admin/articles${sp.toString() ? `?${sp.toString()}` : ""}`;
  };

  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((c) => ({ value: c.id.toString(), label: c.name })),
  ];

  const authorOptions = [
    { value: "", label: "All Authors" },
    ...authors.map((a) => ({ value: a.id.toString(), label: a.name })),
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Articles</h1>
            <p className="text-oxy-muted mt-1">
              {articles.total} article{articles.total !== 1 ? "s" : ""} total
            </p>
          </div>
          <Link href="/admin/articles/new" className="btn-primary">
            <Plus className="h-4 w-4 mr-2" />
            New Article
          </Link>
        </div>

        <Card>
          <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 border-b border-oxy-border">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-oxy-muted" />
              <input
                type="search"
                placeholder="Search articles..."
                className="input pl-10"
              />
            </div>
            <Select
              options={STATUS_OPTIONS}
              placeholder="Filter by status"
              value={searchParams.get("status") || ""}
              onChange={(e) =>
                (window.location.href = buildUrl({
                  ...Object.fromEntries(searchParams),
                  status: e.target.value || undefined,
                  page: undefined,
                }))
              }
            />
            <Select
              options={categoryOptions}
              placeholder="Filter by category"
              value={searchParams.get("category_id") || ""}
              onChange={(e) =>
                (window.location.href = buildUrl({
                  ...Object.fromEntries(searchParams),
                  category_id: e.target.value || undefined,
                  page: undefined,
                }))
              }
            />
            <Select
              options={authorOptions}
              placeholder="Filter by author"
              value={searchParams.get("author_id") || ""}
              onChange={(e) =>
                (window.location.href = buildUrl({
                  ...Object.fromEntries(searchParams),
                  author_id: e.target.value || undefined,
                  page: undefined,
                }))
              }
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-oxy-border">
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted">
                    Article
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted hidden md:table-cell">
                    Author
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted hidden lg:table-cell">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted hidden md:table-cell">
                    Updated
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-oxy-muted">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {articles.items.map((article) => (
                  <tr
                    key={article.id}
                    className="border-b border-oxy-border/50 hover:bg-oxy-navy-800/50"
                  >
                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="font-medium text-oxy-text hover:text-oxy-cyan-400 block truncate max-w-xs"
                      >
                        {article.title}
                      </Link>
                      <p className="text-xs text-oxy-muted mt-1">
                        Slug: {article.slug}
                      </p>
                    </td>
                    <td className="px-4 py-4 hidden md:table-cell">
                      <Link
                        href={`/admin/authors/${article.author.id}`}
                        className="text-sm text-oxy-text hover:text-oxy-cyan-400"
                      >
                        {article.author.name}
                      </Link>
                    </td>
                    <td className="px-4 py-4 hidden lg:table-cell">
                      {article.category ? (
                        <Link
                          href={`/admin/categories/${article.category.id}`}
                          className="text-sm text-oxy-muted hover:text-oxy-cyan-400"
                        >
                          {article.category.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-oxy-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={article.status as any} size="sm" />
                    </td>
                    <td className="px-4 py-4 hidden md:table-cell text-sm text-oxy-muted">
                      {formatRelativeTime(article.updated_at)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/articles/${article.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-800 transition-colors"
                          aria-label="View on site"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/admin/articles/${article.id}`}
                          className="p-2 rounded-lg text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-800 transition-colors"
                          aria-label="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          className="p-2 rounded-lg text-oxy-muted hover:text-red-400 hover:bg-oxy-navy-800 transition-colors"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {articles.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-4 border-t border-oxy-border">
              <p className="text-sm text-oxy-muted">
                Page {currentPage} of {articles.pages} — {articles.total} total
              </p>
              <nav className="flex items-center gap-2" aria-label="Pagination">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() =>
                    (window.location.href = buildUrl({
                      ...Object.fromEntries(searchParams),
                      page: (currentPage - 1).toString(),
                    }))
                  }
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage === articles.pages}
                  onClick={() =>
                    (window.location.href = buildUrl({
                      ...Object.fromEntries(searchParams),
                      page: (currentPage + 1).toString(),
                    }))
                  }
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
