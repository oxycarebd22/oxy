"use client";

import AdminLayout from "@/app/admin/layout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/services";
import type { Category } from "@/lib/types";
import {
  Plus,
  Edit,
  Trash2,
  ChevronLeft,
  BookOpen,
  FolderOpen,
  MoreVertical,
} from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    parent_id: "",
    display_order: 0,
    is_active: true,
    meta_title: "",
    meta_description: "",
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    async function fetchCategories() {
      try {
        setLoading(true);
        const data = await getAdminCategories();
        setCategories(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load categories",
        );
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      slug: "",
      description: "",
      parent_id: "",
      display_order: 0,
      is_active: true,
      meta_title: "",
      meta_description: "",
    });
    setEditingCategory(null);
    setShowForm(false);
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      const submitData = {
        ...formData,
        parent_id: formData.parent_id ? parseInt(formData.parent_id) : null,
      };

      if (editingCategory) {
        await updateCategory(editingCategory.id, submitData);
      } else {
        await createCategory(submitData);
      }
      resetForm();
      const data = await getAdminCategories();
      setCategories(data);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      parent_id: category.parent_id?.toString() || "",
      display_order: category.display_order,
      is_active: category.is_active,
      meta_title: category.meta_title || "",
      meta_description: category.meta_description || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category? This cannot be undone.")) return;
    try {
      await deleteCategory(id);
      const data = await getAdminCategories();
      setCategories(data);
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
              <h1 className="text-3xl font-bold">Categories</h1>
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

  const topLevelCategories = categories.filter((c) => !c.parent_id);
  const subCategories = categories.filter((c) => c.parent_id);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Categories</h1>
            <p className="text-oxy-muted mt-1">
              {categories.length} categor{categories.length === 1 ? "y" : "ies"}{" "}
              total
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingCategory(null);
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            New Category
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

        {(showForm || editingCategory) && (
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {editingCategory ? "Edit Category" : "New Category"}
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
                  placeholder="Category name"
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
                label="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Category description"
                rows={3}
              />

              <Select
                label="Parent Category"
                options={[
                  { value: "", label: "None (Top Level)" },
                  ...topLevelCategories
                    .filter((c) => c.id !== editingCategory?.id)
                    .map((c) => ({ value: c.id.toString(), label: c.name })),
                ]}
                value={formData.parent_id}
                onChange={(e) =>
                  setFormData({ ...formData, parent_id: e.target.value })
                }
                placeholder="Select parent (optional)"
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Display Order"
                  type="number"
                  value={formData.display_order}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      display_order: parseInt(e.target.value) || 0,
                    })
                  }
                  min="0"
                />
                <Input
                  label="Meta Title"
                  value={formData.meta_title}
                  onChange={(e) =>
                    setFormData({ ...formData, meta_title: e.target.value })
                  }
                  placeholder="SEO title (max 60 chars)"
                  maxLength={60}
                />
                <Input
                  label="Meta Description"
                  value={formData.meta_description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      meta_description: e.target.value,
                    })
                  }
                  placeholder="SEO description (max 160 chars)"
                  maxLength={160}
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
                  {editingCategory ? "Update" : "Create"} Category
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
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted hidden md:table-cell">
                    Parent
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-oxy-muted">
                    Order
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
                {topLevelCategories.map((category) => (
                  <React.Fragment key={category.id}>
                    <tr className="border-b border-oxy-border/50 hover:bg-oxy-navy-800/50">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <BookOpen className="h-5 w-5 text-oxy-blue-400" />
                          <div>
                            <Link
                              href={`/admin/categories/${category.id}`}
                              className="font-medium text-oxy-text hover:text-oxy-cyan-400"
                            >
                              {category.name}
                            </Link>
                            <p className="text-xs text-oxy-muted">
                              Slug: {category.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 hidden md:table-cell">—</td>
                      <td className="px-4 py-4 text-sm text-oxy-muted">
                        {category.display_order}
                      </td>
                      <td className="px-4 py-4">
                        <Badge
                          variant={category.is_active ? "success" : "default"}
                          size="sm"
                        >
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(category)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(category.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {subCategories
                      .filter((c) => c.parent_id === category.id)
                      .map((sub) => (
                        <tr
                          key={sub.id}
                          className="border-b border-oxy-border/50 hover:bg-oxy-navy-800/50 pl-8"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <FolderOpen className="h-5 w-5 text-oxy-muted" />
                              <Link
                                href={`/admin/categories/${sub.id}`}
                                className="font-medium text-oxy-text hover:text-oxy-cyan-400"
                              >
                                {sub.name}
                              </Link>
                            </div>
                          </td>
                          <td className="px-4 py-4 hidden md:table-cell text-sm text-oxy-muted">
                            {category.name}
                          </td>
                          <td className="px-4 py-4 text-sm text-oxy-muted">
                            {sub.display_order}
                          </td>
                          <td className="px-4 py-4">
                            <Badge
                              variant={sub.is_active ? "success" : "default"}
                              size="sm"
                            >
                              {sub.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(sub)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(sub.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}

import React from "react";
