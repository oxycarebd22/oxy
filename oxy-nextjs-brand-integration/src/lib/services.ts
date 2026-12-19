import { api } from "@/lib/api";
import type {
  ArticleSummary,
  ArticleDetail,
  ArticleAdmin,
  Category,
  CreateCategory,
  Author,
  CreateAuthor,
  Site,
  PaginatedResponse,
  Tag,
  MediaItem,
} from "@/lib/types";

export async function getSite(): Promise<Site> {
  return api.get<Site>("/sites/current");
}

export async function getArticles(params?: {
  category_slug?: string;
  author_slug?: string;
  tag_slug?: string;
  featured?: boolean;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<ArticleSummary>> {
  const searchParams = new URLSearchParams();
  if (params?.category_slug)
    searchParams.set("category_slug", params.category_slug);
  if (params?.author_slug) searchParams.set("author_slug", params.author_slug);
  if (params?.tag_slug) searchParams.set("tag_slug", params.tag_slug);
  if (params?.featured !== undefined)
    searchParams.set("featured", params.featured.toString());
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size)
    searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return api.get<PaginatedResponse<ArticleSummary>>(
    `/articles${query ? `?${query}` : ""}`,
  );
}

export async function getArticle(slug: string): Promise<ArticleDetail> {
  return api.get<ArticleDetail>(`/articles/${slug}`);
}

export async function getCategories(): Promise<Category[]> {
  return api.get<Category[]>("/categories");
}

export async function getAuthors(): Promise<Author[]> {
  return api.get<Author[]>("/authors");
}

export async function getAuthor(slug: string): Promise<Author> {
  return api.get<Author>(`/authors/${slug}`);
}

export async function getTags(): Promise<Tag[]> {
  return api.get<Tag[]>("/tags");
}

export async function getHealth(): Promise<{
  status: string;
  database: string;
}> {
  return api.get<{ status: string; database: string }>("/health");
}

export async function getAdminArticles(params?: {
  status?: string;
  category_id?: number;
  author_id?: number;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<ArticleAdmin>> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.category_id)
    searchParams.set("category_id", params.category_id.toString());
  if (params?.author_id)
    searchParams.set("author_id", params.author_id.toString());
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size)
    searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return api.get<PaginatedResponse<ArticleAdmin>>(
    `/admin/articles${query ? `?${query}` : ""}`,
  );
}

export async function getAdminArticle(id: number): Promise<ArticleAdmin> {
  return api.get<ArticleAdmin>(`/admin/articles/${id}`);
}

export async function createArticle(data: ArticleAdmin): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>("/admin/articles", data);
}

export async function updateArticle(
  id: number,
  data: Partial<ArticleAdmin>,
): Promise<ArticleAdmin> {
  return api.patch<ArticleAdmin>(`/admin/articles/${id}`, data);
}

export async function submitArticleForReview(
  id: number,
  changeSummary?: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/submit-review`, {
    change_summary: changeSummary,
  });
}

export async function approveArticle(
  id: number,
  changeSummary?: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/approve`, {
    change_summary: changeSummary,
  });
}

export async function publishArticle(
  id: number,
  changeSummary?: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/publish`, {
    change_summary: changeSummary,
  });
}

export async function archiveArticle(
  id: number,
  changeSummary?: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/archive`, {
    change_summary: changeSummary,
  });
}

export async function rejectArticle(
  id: number,
  changeSummary?: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/reject`, {
    change_summary: changeSummary,
  });
}

export async function scheduleArticle(
  id: number,
  scheduledAt: string,
): Promise<ArticleAdmin> {
  return api.post<ArticleAdmin>(`/admin/articles/${id}/schedule`, {
    scheduled_at: scheduledAt,
  });
}

export async function deleteArticle(id: number): Promise<void> {
  return api.delete<void>(`/admin/articles/${id}`);
}

export async function getAdminCategories(): Promise<Category[]> {
  return api.get<Category[]>("/admin/categories");
}

export async function createCategory(data: CreateCategory): Promise<Category> {
  return api.post<Category>("/admin/categories", data);
}

export async function updateCategory(
  id: number,
  data: Partial<Category>,
): Promise<Category> {
  return api.patch<Category>(`/admin/categories/${id}`, data);
}

export async function deleteCategory(id: number): Promise<void> {
  return api.delete<void>(`/admin/categories/${id}`);
}

export async function getAdminAuthors(): Promise<Author[]> {
  return api.get<Author[]>("/admin/authors");
}

export async function createAuthor(data: CreateAuthor): Promise<Author> {
  return api.post<Author>("/admin/authors", data);
}

export async function updateAuthor(
  id: number,
  data: Partial<Author>,
): Promise<Author> {
  return api.patch<Author>(`/admin/authors/${id}`, data);
}

export async function deleteAuthor(id: number): Promise<void> {
  return api.delete<void>(`/admin/authors/${id}`);
}

export async function uploadMedia(
  file: File,
  articleId?: number,
  altText?: string,
  caption?: string,
): Promise<MediaItem> {
  const formData = new FormData();
  formData.append("file", file);
  if (articleId) formData.append("article_id", articleId.toString());
  if (altText) formData.append("alt_text", altText);
  if (caption) formData.append("caption", caption);

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/admin/media/upload`,
    {
      method: "POST",
      headers: {
        "X-Site-Key": process.env.NEXT_PUBLIC_SITE_KEY ?? "ai-tech",
      },
      body: formData,
    },
  );

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ detail: "Upload failed" }));
    throw new Error(error.detail ?? `HTTP ${response.status}`);
  }

  return response.json();
}

export async function getMedia(params?: {
  article_id?: number;
  media_type?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<MediaItem>> {
  const searchParams = new URLSearchParams();
  if (params?.article_id)
    searchParams.set("article_id", params.article_id.toString());
  if (params?.media_type) searchParams.set("media_type", params.media_type);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size)
    searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return api.get<PaginatedResponse<MediaItem>>(
    `/admin/media${query ? `?${query}` : ""}`,
  );
}

export async function deleteMedia(id: number): Promise<void> {
  return api.delete<void>(`/admin/media/${id}`);
}

export async function login(username: string, password: string) {
  return api.post<{
    access_token: string;
    refresh_token: string;
    token_type: string;
    user_id: number;
    username: string;
    email: string;
    role: string;
    site_id: number;
  }>("/auth/login", { username, password });
}

export async function refreshToken(refreshToken: string) {
  return api.post<{
    access_token: string;
    refresh_token: string;
    token_type: string;
    user_id: number;
    username: string;
    email: string;
    role: string;
    site_id: number;
  }>("/auth/refresh", { refresh_token: refreshToken });
}

export async function getCurrentUser() {
  return api.get<{
    id: number;
    site_id: number;
    username: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    role: string;
    is_active: boolean;
    is_verified: boolean;
    last_login_at: string | null;
    created_at: string;
    updated_at: string;
  }>("/auth/me");
}

export async function submitContact(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  return api.post<{ message: string }>("/contact", data);
}

export async function subscribeNewsletter(email: string) {
  return api.post<{ message: string }>("/newsletter", { email });
}
