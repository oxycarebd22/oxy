import { Metadata } from "next";
import { ArticleEditor } from "@/components/article/ArticleEditor";
import { getAdminCategories, getAdminAuthors } from "@/lib/services";
import type { Category, Author } from "@/lib/types";

export const metadata: Metadata = {
  title: "New Article",
  description: "Create a new article",
};

export default async function NewArticlePage() {
  const [categories, authors] = await Promise.all([
    getAdminCategories(),
    getAdminAuthors(),
  ]);

  return (
    <ArticleEditor
      categories={categories}
      authors={authors}
      routeParams={Promise.resolve({})}
    />
  );
}
