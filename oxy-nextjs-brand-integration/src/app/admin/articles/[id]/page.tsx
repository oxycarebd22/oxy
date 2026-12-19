import { Metadata } from "next";
import { ArticleEditor } from "@/components/article/ArticleEditor";
import {
  getAdminArticle,
  getAdminCategories,
  getAdminAuthors,
} from "@/lib/services";
import type { ArticleAdmin, Category, Author } from "@/lib/types";

export const metadata: Metadata = {
  title: "Edit Article",
  description: "Edit an existing article",
};

interface ArticleEditorPageProps {
  params: Promise<{ id?: string }>;
}

export default async function ArticleEditorPage({
  params,
}: ArticleEditorPageProps) {
  const { id } = await params;
  const articleId = id ? parseInt(id, 10) : null;

  const [categories, authors] = await Promise.all([
    getAdminCategories(),
    getAdminAuthors(),
  ]);

  if (!articleId) {
    return (
      <ArticleEditor
        categories={categories}
        authors={authors}
        routeParams={params}
      />
    );
  }

  const article = await getAdminArticle(articleId);

  return (
    <ArticleEditor
      article={article}
      categories={categories}
      authors={authors}
      routeParams={params}
    />
  );
}
