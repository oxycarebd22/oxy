"use client";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import {
  getAdminArticle,
  getAdminCategories,
  getAdminAuthors,
  createArticle,
  updateArticle,
  submitArticleForReview,
  approveArticle,
  publishArticle,
  archiveArticle,
  rejectArticle,
  deleteArticle,
  scheduleArticle,
} from "@/lib/services";
import type { ArticleAdmin, Category, Author } from "@/lib/types";
import {
  Plus,
  Save,
  AlertTriangle,
  CheckCircle,
  Clock,
  Calendar,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  ChevronLeft,
  Send,
  Check,
  X,
  Archive,
  Flag,
} from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { renderMarkdownToReact } from "@/lib/markdown";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { cn } from "@/lib/utils";

export function ArticleEditor({
  article,
  categories,
  authors,
  routeParams,
}: ArticleEditorProps) {
  const router = useRouter();
  const params = useParams();
  const isNew = !params.id || params.id === "new";
  const articleId = params.id ? parseInt(params.id as string, 10) : null;

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState<"write" | "preview" | "settings">(
    "write",
  );

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    content_format: "markdown" as "markdown" | "html",
    author_id: "",
    category_id: "",
    featured_image_url: "",
    featured_image_alt: "",
    meta_title: "",
    meta_description: "",
    canonical_url: "",
    og_title: "",
    og_description: "",
    og_image_url: "",
    twitter_card: "summary_large_image" as "summary" | "summary_large_image",
    twitter_title: "",
    twitter_description: "",
    twitter_image_url: "",
    schema_type: "Article",
    word_count: 0,
    reading_time_minutes: 0,
    is_featured: false,
    allow_comments: true,
    tag_ids: [] as number[],
    status: "draft" as
      | "draft"
      | "in_review"
      | "approved"
      | "published"
      | "scheduled"
      | "archived"
      | "rejected",
    scheduled_at: "",
    change_summary: "",
  });

  useEffect(() => {
    if (!isNew && article) {
      setFormData({
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt || "",
        content: article.content,
        content_format: article.content_format as "html" | "markdown",
        author_id: article.author.id.toString(),
        category_id: article.category?.id.toString() || "",
        featured_image_url: article.featured_image_url || "",
        featured_image_alt: article.featured_image_alt || "",
        meta_title: article.meta_title || "",
        meta_description: article.meta_description || "",
        canonical_url: article.canonical_url || "",
        og_title: article.og_title || "",
        og_description: article.og_description || "",
        og_image_url: article.og_image_url || "",
        twitter_card:
          (article.twitter_card as "summary" | "summary_large_image") ||
          "summary_large_image",
        twitter_title: article.twitter_title || "",
        twitter_description: article.twitter_description || "",
        twitter_image_url: article.twitter_image_url || "",
        schema_type: article.schema_type,
        word_count: article.word_count,
        reading_time_minutes: article.reading_time_minutes,
        is_featured: article.is_featured,
        allow_comments: article.allow_comments,
        tag_ids: article.tags.map((t) => t.id),
        status: article.status as
          | "draft"
          | "in_review"
          | "approved"
          | "published"
          | "scheduled"
          | "archived"
          | "rejected",
        scheduled_at: article.scheduled_at
          ? article.scheduled_at.slice(0, 16)
          : "",
        change_summary: "",
      });
      setLoading(false);
    }
  }, [article, isNew]);

  const handleChange = (field: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "content" || field === "title") {
      const words =
        typeof value === "string" ? value.trim().split(/\s+/).length : 0;
      const readingTime = Math.max(1, Math.ceil(words / 200));
      setFormData((prev) => ({
        ...prev,
        word_count: words,
        reading_time_minutes: readingTime,
      }));
    }
  };

  const generateSlug = () => {
    const slug = formData.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    handleChange("slug", slug);
  };

  const validateForm = () => {
    const errors: string[] = [];
    if (!formData.title.trim()) errors.push("Title is required");
    if (!formData.slug.trim()) errors.push("Slug is required");
    if (!formData.content.trim()) errors.push("Content is required");
    if (!formData.author_id) errors.push("Author is required");
    return errors;
  };

  const handleSubmit = async (
    action:
      | "save"
      | "submit"
      | "approve"
      | "publish"
      | "archive"
      | "reject"
      | "schedule"
      | "delete",
  ) => {
    const errors = validateForm();
    if (errors.length > 0) {
      setError(errors.join(", "));
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const actionType = action;

    try {
      if (actionType === "delete") {
        await deleteArticle(articleId!);
        router.push("/admin/articles");
        setSuccess("Article deleted successfully!");
        setSaving(false);
        return;
      }

      let result: ArticleAdmin;

      switch (actionType) {
        case "save":
          if (isNew) {
            result = await createArticle(formData as any);
          } else {
            result = await updateArticle(articleId!, formData as any);
          }
          break;
        case "submit":
          result = await submitArticleForReview(
            articleId!,
            formData.change_summary,
          );
          break;
        case "approve":
          result = await approveArticle(articleId!, formData.change_summary);
          break;
        case "publish":
          result = await publishArticle(articleId!, formData.change_summary);
          break;
        case "archive":
          result = await archiveArticle(articleId!, formData.change_summary);
          router.push("/admin/articles");
          return;
        case "reject":
          result = await rejectArticle(articleId!, formData.change_summary);
          break;
        case "schedule":
          if (!formData.scheduled_at) {
            setError("Please set a scheduled date and time");
            setSaving(false);
            return;
          }
          result = await scheduleArticle(articleId!, formData.scheduled_at);
          break;
        default:
          throw new Error(`Unknown action: ${actionType}`);
      }

      // For non-delete actions, result is guaranteed to be assigned
      const actionLabel =
        actionType === "save" ? (isNew ? "created" : "updated") : actionType;

      setSuccess(`Article ${actionLabel}d successfully!`);
      if (actionType === "save" && isNew) {
        router.push(`/admin/articles/${result.id}`);
      } else {
        setFormData((prev) => ({
          ...prev,
          status: result.status,
          updated_at: result.updated_at,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setSaving(false);
    }
  };

  const canPublish =
    formData.status === "approved" || formData.status === "scheduled";
  const canApprove = formData.status === "in_review";
  const canSubmit = formData.status === "draft";
  const canSchedule = formData.status === "approved";
  const canArchive = formData.status === "published";
  const canReject = formData.status === "in_review";

  const previewContent =
    formData.content_format === "markdown"
      ? renderMarkdownToReact(formData.content)
      : { __html: formData.content };

  return (
    <div className="min-h-screen bg-oxy-navy-950">
      <header className="sticky top-0 z-40 bg-oxy-navy-950/95 backdrop-blur-lg border-b border-oxy-border">
        <div className="oxy-container h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/articles"
              className="p-2 rounded-lg text-oxy-muted hover:text-oxy-text hover:bg-oxy-navy-800"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">
                {isNew ? "New Article" : "Edit Article"}
              </h1>
              <p className="text-xs text-oxy-muted">
                {isNew ? "Create a new article" : `Editing: ${article?.title}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={formData.status as any} size="sm" />
            <span className="text-sm text-oxy-muted capitalize">
              {formData.status.replace("_", " ")}
            </span>
          </div>
        </div>
      </header>

      <div className="oxy-container pb-8">
        {error && (
          <div
            className="mb-6 p-4 rounded-lg bg-red-600/20 border border-red-600/30 flex items-start gap-3"
            role="alert"
          >
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-medium">Error</p>
              <p className="text-sm text-red-400">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div
            className="mb-6 p-4 rounded-lg bg-green-600/20 border border-green-600/30 flex items-center gap-3"
            role="status"
          >
            <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
            <p className="text-green-300">{success}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div
              className="flex border-b border-oxy-border mb-4"
              role="tablist"
            >
              {[
                { id: "write", label: "Write", icon: Edit },
                { id: "preview", label: "Preview", icon: Eye },
                { id: "settings", label: "Settings", icon: Calendar },
              ].map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`${tab.id}-panel`}
                  id={`${tab.id}-tab`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-oxy-cyan-400 text-oxy-cyan-400"
                      : "border-transparent text-oxy-muted hover:text-oxy-text"
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              id="write-panel"
              role="tabpanel"
              aria-labelledby="write-tab"
              hidden={activeTab !== "write"}
            >
              <div className="space-y-6">
                <Input
                  label="Title"
                  value={formData.title}
                  onChange={(e) => {
                    handleChange("title", e.target.value);
                    generateSlug();
                  }}
                  placeholder="Enter article title"
                  error={
                    error.includes("Title") ? "Title is required" : undefined
                  }
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Slug"
                    value={formData.slug}
                    onChange={(e) => handleChange("slug", e.target.value)}
                    placeholder="auto-generated-from-title"
                    error={
                      error.includes("Slug") ? "Slug is required" : undefined
                    }
                  />
                  <Select
                    label="Author"
                    options={authors.map((a) => ({
                      value: a.id.toString(),
                      label: a.name,
                    }))}
                    placeholder="Select author"
                    value={formData.author_id}
                    onChange={(e) => handleChange("author_id", e.target.value)}
                    error={
                      error.includes("Author")
                        ? "Author is required"
                        : undefined
                    }
                  />
                </div>

                <Select
                  label="Category"
                  options={[
                    { value: "", label: "No category" },
                    ...categories.map((c) => ({
                      value: c.id.toString(),
                      label: c.name,
                    })),
                  ]}
                  placeholder="Select category (optional)"
                  value={formData.category_id}
                  onChange={(e) => handleChange("category_id", e.target.value)}
                />

                <Textarea
                  label="Excerpt"
                  value={formData.excerpt}
                  onChange={(e) => handleChange("excerpt", e.target.value)}
                  placeholder="Brief summary for listings and SEO"
                  rows={3}
                />

                <div>
                  <label className="label">Content</label>
                  <div className="relative">
                    <div className="flex gap-2 mb-2">
                      <button
                        type="button"
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          formData.content_format === "markdown"
                            ? "bg-oxy-blue-600/20 text-oxy-blue-400"
                            : "text-oxy-muted hover:bg-oxy-navy-800"
                        }`}
                        onClick={() =>
                          handleChange("content_format", "markdown")
                        }
                      >
                        Markdown
                      </button>
                      <button
                        type="button"
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          formData.content_format === "html"
                            ? "bg-oxy-blue-600/20 text-oxy-blue-400"
                            : "text-oxy-muted hover:bg-oxy-navy-800"
                        }`}
                        onClick={() => handleChange("content_format", "html")}
                      >
                        HTML
                      </button>
                    </div>
                    <textarea
                      value={formData.content}
                      onChange={(e) => handleChange("content", e.target.value)}
                      className="input min-h-[400px] font-mono text-sm resize-y"
                      placeholder={
                        formData.content_format === "markdown"
                          ? "Write your article in Markdown..."
                          : "Write your article in HTML..."
                      }
                      spellCheck={true}
                    />
                    <div className="flex items-center justify-between mt-2 text-xs text-oxy-muted">
                      <span>
                        {formData.word_count} words ·{" "}
                        {formData.reading_time_minutes} min read
                      </span>
                      <span>
                        {formData.content_format === "markdown"
                          ? "Markdown"
                          : "HTML"}{" "}
                        format
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              id="preview-panel"
              role="tabpanel"
              aria-labelledby="preview-tab"
              hidden={activeTab !== "preview"}
            >
              <div className="prose-custom max-w-none p-6 bg-oxy-navy-900/50 border border-oxy-border rounded-xl">
                {formData.content_format === "markdown" ? (
                  <div
                    dangerouslySetInnerHTML={renderMarkdownToReact(
                      formData.content,
                    )}
                  />
                ) : (
                  <div dangerouslySetInnerHTML={{ __html: formData.content }} />
                )}
              </div>
            </div>

            <div
              id="settings-panel"
              role="tabpanel"
              aria-labelledby="settings-tab"
              hidden={activeTab !== "settings"}
            >
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">SEO & Social</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Meta Title"
                    value={formData.meta_title}
                    onChange={(e) => handleChange("meta_title", e.target.value)}
                    placeholder="Defaults to article title"
                    maxLength={60}
                  />
                  <Textarea
                    label="Meta Description"
                    value={formData.meta_description}
                    onChange={(e) =>
                      handleChange("meta_description", e.target.value)
                    }
                    placeholder="Defaults to excerpt"
                    maxLength={160}
                    rows={2}
                  />
                  <Input
                    label="Canonical URL"
                    value={formData.canonical_url}
                    onChange={(e) =>
                      handleChange("canonical_url", e.target.value)
                    }
                    placeholder="https://example.com/articles/slug"
                  />
                  <Input
                    label="OG Title"
                    value={formData.og_title}
                    onChange={(e) => handleChange("og_title", e.target.value)}
                    maxLength={60}
                  />
                  <Textarea
                    label="OG Description"
                    value={formData.og_description}
                    onChange={(e) =>
                      handleChange("og_description", e.target.value)
                    }
                    placeholder="Defaults to excerpt"
                    maxLength={160}
                    rows={2}
                  />
                  <Input
                    label="OG Image URL"
                    value={formData.og_image_url}
                    onChange={(e) =>
                      handleChange("og_image_url", e.target.value)
                    }
                    placeholder="https://example.com/og-image.png"
                  />
                  <Select
                    label="Twitter Card"
                    options={[
                      { value: "summary", label: "Summary" },
                      {
                        value: "summary_large_image",
                        label: "Summary Large Image",
                      },
                    ]}
                    value={formData.twitter_card}
                    onChange={(e) =>
                      handleChange("twitter_card", e.target.value)
                    }
                  />
                  <Input
                    label="Twitter Title"
                    value={formData.twitter_title}
                    onChange={(e) =>
                      handleChange("twitter_title", e.target.value)
                    }
                    maxLength={70}
                  />
                  <Textarea
                    label="Twitter Description"
                    value={formData.twitter_description}
                    onChange={(e) =>
                      handleChange("twitter_description", e.target.value)
                    }
                    maxLength={200}
                    rows={2}
                  />
                  <Input
                    label="Twitter Image URL"
                    value={formData.twitter_image_url}
                    onChange={(e) =>
                      handleChange("twitter_image_url", e.target.value)
                    }
                    placeholder="https://example.com/twitter-image.png"
                  />
                </div>

                <h3 className="text-lg font-semibold">Featured Image</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Image URL"
                    value={formData.featured_image_url}
                    onChange={(e) =>
                      handleChange("featured_image_url", e.target.value)
                    }
                    placeholder="https://example.com/image.jpg"
                  />
                  <Input
                    label="Alt Text"
                    value={formData.featured_image_alt}
                    onChange={(e) =>
                      handleChange("featured_image_alt", e.target.value)
                    }
                    placeholder="Description for accessibility"
                    maxLength={200}
                  />
                </div>

                <h3 className="text-lg font-semibold">Options</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-oxy-border hover:bg-oxy-navy-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_featured}
                      onChange={(e) =>
                        handleChange("is_featured", e.target.checked)
                      }
                      className="h-4 w-4 rounded border-oxy-border text-oxy-blue-600 focus:ring-oxy-blue-500"
                    />
                    <span className="font-medium">Featured Article</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-oxy-border hover:bg-oxy-navy-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allow_comments}
                      onChange={(e) =>
                        handleChange("allow_comments", e.target.checked)
                      }
                      className="h-4 w-4 rounded border-oxy-border text-oxy-blue-600 focus:ring-oxy-blue-500"
                    />
                    <span className="font-medium">Allow Comments</span>
                  </label>
                </div>

                {canSchedule && (
                  <div className="p-4 rounded-lg border border-oxy-border bg-oxy-blue-600/10">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Clock className="h-4 w-4" /> Schedule Publication
                    </h4>
                    <Input
                      label="Publish At"
                      type="datetime-local"
                      value={formData.scheduled_at}
                      onChange={(e) =>
                        handleChange("scheduled_at", e.target.value)
                      }
                    />
                    <p className="text-sm text-oxy-muted mt-1">
                      Article will be automatically published at this time
                      (requires approved status)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <Card>
              <h3 className="font-semibold mb-4">Publish</h3>
              <div className="space-y-3">
                {isNew && (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => handleSubmit("save")}
                    loading={saving}
                    disabled={saving}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save Draft
                  </Button>
                )}

                {!isNew && (
                  <>
                    {canSubmit && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="primary"
                        onClick={() => handleSubmit("submit")}
                        loading={saving}
                        disabled={saving}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Submit for Review
                      </Button>
                    )}

                    {canApprove && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="primary"
                        onClick={() => handleSubmit("approve")}
                        loading={saving}
                        disabled={saving}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                    )}

                    {canPublish && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="primary"
                        onClick={() => handleSubmit("publish")}
                        loading={saving}
                        disabled={saving}
                      >
                        <Flag className="h-4 w-4 mr-2" />
                        Publish
                      </Button>
                    )}

                    {canSchedule && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="secondary"
                        onClick={() => handleSubmit("schedule")}
                        loading={saving}
                        disabled={saving}
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        Schedule
                      </Button>
                    )}

                    {canArchive && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="secondary"
                        onClick={() => handleSubmit("archive")}
                        loading={saving}
                        disabled={saving}
                      >
                        <Archive className="h-4 w-4 mr-2" />
                        Archive
                      </Button>
                    )}

                    {canReject && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="secondary"
                        onClick={() => handleSubmit("reject")}
                        loading={saving}
                        disabled={saving}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    )}

                    {!isNew && (
                      <Button
                        className="w-full"
                        size="lg"
                        variant="danger"
                        onClick={() => {
                          if (
                            confirm(
                              "Delete this article? This cannot be undone.",
                            )
                          )
                            handleSubmit("delete");
                        }}
                        loading={saving}
                        disabled={saving}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    )}
                  </>
                )}

                {!isNew && (
                  <div className="pt-4 border-t border-oxy-border">
                    <Link
                      href={`/articles/${article?.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-oxy-muted hover:text-oxy-cyan-400"
                    >
                      <Eye className="h-4 w-4" />
                      View on Site
                    </Link>
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="font-semibold mb-4">Info</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-oxy-muted">Status</dt>
                  <dd>
                    <StatusBadge status={formData.status as any} size="sm" />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-oxy-muted">Words</dt>
                  <dd className="text-oxy-text">{formData.word_count}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-oxy-muted">Reading Time</dt>
                  <dd className="text-oxy-text">
                    {formData.reading_time_minutes} min
                  </dd>
                </div>
                {!isNew && (
                  <>
                    <div className="flex justify-between">
                      <dt className="text-oxy-muted">Created</dt>
                      <dd className="text-oxy-text">
                        {formatDate(article?.created_at)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-oxy-muted">Updated</dt>
                      <dd className="text-oxy-text">
                        {formatDate(article?.updated_at)}
                      </dd>
                    </div>
                    {article?.published_at && (
                      <div className="flex justify-between">
                        <dt className="text-oxy-muted">Published</dt>
                        <dd className="text-oxy-text">
                          {formatDate(article.published_at)}
                        </dd>
                      </div>
                    )}
                  </>
                )}
              </dl>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ArticleEditorProps {
  article?: ArticleAdmin;
  categories: Category[];
  authors: Author[];
  routeParams?: Promise<{ id?: string }>;
}
