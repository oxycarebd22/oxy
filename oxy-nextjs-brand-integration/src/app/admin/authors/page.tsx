"use client";

import AdminLayout from "@/app/admin/layout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";
import {
  getAdminAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor,
} from "@/lib/services";
import type { Author } from "@/lib/types";
import {
  Plus,
  Edit,
  Trash2,
  ChevronLeft,
  User,
  Mail,
  Link as LinkIcon,
  Twitter,
  Github,
  Linkedin,
  Globe,
} from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function AdminAuthorsPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    bio: "",
    avatar_url: "",
    twitter_url: "",
    linkedin_url: "",
    github_url: "",
    website_url: "",
    is_active: true,
    user_id: "",
    email: "",
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    async function fetchAuthors() {
      try {
        setLoading(true);
        const data = await getAdminAuthors();
        setAuthors(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load authors");
      } finally {
        setLoading(false);
      }
    }
    fetchAuthors();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      slug: "",
      bio: "",
      avatar_url: "",
      twitter_url: "",
      linkedin_url: "",
      github_url: "",
      website_url: "",
      is_active: true,
      user_id: "",
      email: "",
    });
    setEditingAuthor(null);
    setShowForm(false);
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      if (editingAuthor) {
        await updateAuthor(editingAuthor.id, formData);
      } else {
        await createAuthor(formData);
      }
      resetForm();
      const data = await getAdminAuthors();
      setAuthors(data);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (author: Author) => {
    setEditingAuthor(author);
    setFormData({
      name: author.name,
      slug: author.slug,
      bio: author.bio || "",
      avatar_url: author.avatar_url || "",
      twitter_url: author.twitter_url || "",
      linkedin_url: author.linkedin_url || "",
      github_url: author.github_url || "",
      website_url: author.website_url || "",
      is_active: author.is_active,
      user_id: "",
      email: author.email || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this author? This cannot be undone.")) return;
    try {
      await deleteAuthor(id);
      const data = await getAdminAuthors();
      setAuthors(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Authors</h1>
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Authors</h1>
            <p className="text-oxy-muted mt-1">
              {authors.length} author{authors.length !== 1 ? "s" : ""} total
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingAuthor(null);
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            New Author
          </Button>
        </div>

        {error && (
          <div
            className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300"
            role="alert"
          >
            {error}
          </div>
        )}

        {(showForm || editingAuthor) && (
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {editingAuthor ? "Edit Author" : "New Author"}
              </h2>
              <Button variant="ghost" size="sm" onClick={resetForm}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Cancel
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Author name"
                  required
                />
                <Input
                  label="Slug"
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      slug: e.target.value
                        .toLowerCase()
                        .replace(/[^\w-]/g, "")
                        .replace(/--+/g, "-"),
                    })
                  }
                  placeholder="auto-generated"
                  required
                />
              </div>

              <Textarea
                label="Bio"
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                placeholder="Author biography"
                rows={3}
              />

              <Input
                label="Avatar URL"
                value={formData.avatar_url}
                onChange={(e) =>
                  setFormData({ ...formData, avatar_url: e.target.value })
                }
                placeholder="https://example.com/avatar.jpg"
              />

              <Input
                label="Email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="author@example.com"
              />

              <h4 className="text-sm font-medium text-oxy-muted border-t border-oxy-border pt-4">
                Social Links
              </h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Twitter URL"
                  value={formData.twitter_url}
                  onChange={(e) =>
                    setFormData({ ...formData, twitter_url: e.target.value })
                  }
                  placeholder="https://twitter.com/username"
                />
                <Input
                  label="LinkedIn URL"
                  value={formData.linkedin_url}
                  onChange={(e) =>
                    setFormData({ ...formData, linkedin_url: e.target.value })
                  }
                  placeholder="https://linkedin.com/in/username"
                />
                <Input
                  label="GitHub URL"
                  value={formData.github_url}
                  onChange={(e) =>
                    setFormData({ ...formData, github_url: e.target.value })
                  }
                  placeholder="https://github.com/username"
                />
                <Input
                  label="Website URL"
                  value={formData.website_url}
                  onChange={(e) =>
                    setFormData({ ...formData, website_url: e.target.value })
                  }
                  placeholder="https://example.com"
                />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-lg border border-oxy-border hover:bg-oxy-navy-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-oxy-border text-oxy-blue-600 focus:ring-oxy-blue-500"
                />
                <span className="font-medium">Active</span>
              </label>

              {formError && (
                <div
                  className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300"
                  role="alert"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-oxy-border">
                <Button variant="secondary" type="button" onClick={resetForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={formLoading}
                  disabled={formLoading}
                >
                  {editingAuthor ? "Update" : "Create"} Author
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-oxy-border">
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted">
                    Author
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted hidden md:table-cell">
                    Bio
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-oxy-muted">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {authors.map((author) => (
                  <tr
                    key={author.id}
                    className="border-b border-oxy-border/50 hover:bg-oxy-navy-800/50"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        {author.avatar_url ? (
                          <img
                            src={author.avatar_url}
                            alt=""
                            className="h-10 w-10 rounded-full"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-oxy-blue-600/20 flex items-center justify-center text-lg font-medium text-oxy-blue-400">
                            {author.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <Link
                            href={`/admin/authors/${author.id}`}
                            className="font-medium text-oxy-text hover:text-oxy-cyan-400"
                          >
                            {author.name}
                          </Link>
                          <p className="text-xs text-oxy-muted">
                            Slug: {author.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 hidden md:table-cell">
                      <p className="text-oxy-muted line-clamp-2 max-w-xs">
                        {author.bio || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant={author.is_active ? "success" : "default"}
                        size="sm"
                      >
                        {author.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(author)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(author.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
