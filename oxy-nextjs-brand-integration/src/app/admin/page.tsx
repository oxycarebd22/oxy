"use client";

import AdminLayout from "@/app/admin/layout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import {
  getAdminArticles,
  getAdminCategories,
  getAdminAuthors,
} from "@/lib/services";
import type { ArticleAdmin, Category, Author } from "@/lib/types";
import {
  Plus,
  FileText,
  Users,
  BookOpen,
  Image as ImageIcon,
  ChevronRight,
  Clock,
  Calendar,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
} from "lucide-react";
import Link from "next/link";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const [recentArticles, setRecentArticles] = useState<ArticleAdmin[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [articles, categoriesData, authorsData] = await Promise.all([
          getAdminArticles({ page_size: 5 }),
          getAdminCategories(),
          getAdminAuthors(),
        ]);
        setRecentArticles(articles.items);
        setCategories(categoriesData);
        setAuthors(authorsData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard data",
        );
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Dashboard</h1>
              <p className="text-oxy-muted mt-1">Loading...</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-oxy-muted">Articles</p>
                  <p className="text-3xl font-bold mt-1">-</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-oxy-blue-600/20 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-oxy-blue-400" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-oxy-muted">Categories</p>
                  <p className="text-3xl font-bold mt-1">-</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-oxy-cyan-600/20 flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-oxy-cyan-400" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-oxy-muted">Authors</p>
                  <p className="text-3xl font-bold mt-1">-</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-oxy-violet-600/20 flex items-center justify-center">
                  <Users className="h-6 w-6 text-oxy-violet-400" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-oxy-muted">Media</p>
                  <p className="text-3xl font-bold mt-1">-</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-yellow-600/20 flex items-center justify-center">
                  <ImageIcon className="h-6 w-6 text-yellow-400" />
                </div>
              </div>
            </Card>
          </div>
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

  const stats = [
    {
      label: "Articles",
      value: recentArticles.length.toString(),
      icon: FileText,
      color: "text-oxy-blue-400",
      bg: "bg-oxy-blue-600/20",
    },
    {
      label: "Categories",
      value: categories.length.toString(),
      icon: BookOpen,
      color: "text-oxy-cyan-400",
      bg: "bg-oxy-cyan-600/20",
    },
    {
      label: "Authors",
      value: authors.length.toString(),
      icon: Users,
      color: "text-oxy-violet-400",
      bg: "bg-oxy-violet-600/20",
    },
    {
      label: "Media",
      value: "0",
      icon: ImageIcon,
      color: "text-yellow-400",
      bg: "bg-yellow-600/20",
    },
  ];

  const statusCounts = recentArticles.reduce(
    (acc, article) => {
      acc[article.status] = (acc[article.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-oxy-muted mt-1">
              Welcome back! Here&apos;s an overview of your content.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/articles/new" className="btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              New Article
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label} variant="hover">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-oxy-muted">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div
                  className={cn(
                    "h-12 w-12 rounded-xl flex items-center justify-center",
                    stat.bg,
                  )}
                >
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Recent Articles</h2>
              <Link href="/admin/articles" className="btn-ghost btn-sm">
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </div>

            {recentArticles.length > 0 ? (
              <div className="space-y-4">
                {recentArticles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/admin/articles/${article.id}`}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-oxy-navy-800 transition-colors group"
                  >
                    {article.featured_image_url && (
                      <div className="h-16 w-16 flex-shrink-0 rounded-lg overflow-hidden">
                        <img
                          src={article.featured_image_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-oxy-text group-hover:text-oxy-cyan-400 truncate">
                        {article.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-oxy-muted">
                        <StatusBadge status={article.status as any} size="sm" />
                        <span>{formatRelativeTime(article.updated_at)}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-oxy-muted group-hover:text-oxy-cyan-400" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto text-oxy-muted mb-4" />
                <h3 className="font-semibold mb-2">No articles yet</h3>
                <p className="text-oxy-muted mb-4">
                  Create your first article to get started
                </p>
                <Link href="/admin/articles/new" className="btn-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Article
                </Link>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Status Overview</h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  status: "published",
                  label: "Published",
                  color: "text-green-400",
                  bg: "bg-green-600/20",
                },
                {
                  status: "draft",
                  label: "Drafts",
                  color: "text-oxy-muted",
                  bg: "bg-oxy-navy-800",
                },
                {
                  status: "in_review",
                  label: "In Review",
                  color: "text-yellow-400",
                  bg: "bg-yellow-600/20",
                },
                {
                  status: "approved",
                  label: "Approved",
                  color: "text-oxy-blue-400",
                  bg: "bg-oxy-blue-600/20",
                },
              ].map((item) => (
                <div
                  key={item.status}
                  className="p-4 rounded-lg"
                  style={{ backgroundColor: item.bg }}
                >
                  <p
                    className="text-2xl font-bold"
                    style={{ color: item.color }}
                  >
                    {statusCounts[item.status] || 0}
                  </p>
                  <p className="text-sm text-oxy-muted mt-1">{item.label}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Quick Actions</h2>
            </div>
            <div className="space-y-3">
              <Link
                href="/admin/articles/new"
                className="btn-secondary w-full justify-start"
              >
                <Plus className="h-4 w-4 mr-2" />
                Write New Article
              </Link>
              <Link
                href="/admin/categories/new"
                className="btn-secondary w-full justify-start"
              >
                <BookOpen className="h-4 w-4 mr-2" />
                Add Category
              </Link>
              <Link
                href="/admin/authors/new"
                className="btn-secondary w-full justify-start"
              >
                <Users className="h-4 w-4 mr-2" />
                Add Author
              </Link>
              <Link
                href="/admin/media"
                className="btn-secondary w-full justify-start"
              >
                <ImageIcon className="h-4 w-4 mr-2" />
                Upload Media
              </Link>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Categories</h2>
            </div>
            <div className="space-y-2">
              {categories.slice(0, 8).map((category) => (
                <Link
                  key={category.id}
                  href={`/admin/categories/${category.id}`}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-oxy-navy-800 transition-colors"
                >
                  <span className="text-sm font-medium text-oxy-text">
                    {category.name}
                  </span>
                  <span className="text-xs text-oxy-muted">0 articles</span>
                </Link>
              ))}
              {categories.length > 8 && (
                <Link
                  href="/admin/categories"
                  className="btn-ghost w-full justify-center"
                >
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Authors</h2>
            </div>
            <div className="space-y-2">
              {authors.slice(0, 8).map((author) => (
                <Link
                  key={author.id}
                  href={`/admin/authors/${author.id}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-oxy-navy-800 transition-colors"
                >
                  <div className="h-8 w-8 rounded-full bg-oxy-blue-600/20 flex items-center justify-center text-sm font-medium text-oxy-blue-400">
                    {author.name.charAt(0)}
                  </div>
                  <span className="text-sm font-medium text-oxy-text flex-1 truncate">
                    {author.name}
                  </span>
                </Link>
              ))}
              {authors.length > 8 && (
                <Link
                  href="/admin/authors"
                  className="btn-ghost w-full justify-center"
                >
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

import { cn } from "@/lib/utils";
