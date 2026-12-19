export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface Site {
  id: number;
  site_id: string;
  name: string;
  domain: string;
  description: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  og_image_url: string | null;
  status: "active" | "inactive" | "maintenance";
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Author {
  id: number;
  slug: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  twitter_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  is_active: boolean;
  email: string | null;
}

export interface CreateAuthor extends Omit<Author, "id"> {}

export interface AuthorDetail extends Author {
  articles_count?: number;
}

export interface Category {
  id: number;
  parent_id: number | null;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  display_order: number;
  is_active: boolean;
  meta_title: string | null;
  meta_description: string | null;
}

export interface CreateCategory extends Omit<
  Category,
  "id" | "icon" | "color"
> {
  icon?: string | null;
  color?: string | null;
}

export interface Tag {
  id: number;
  slug: string;
  name: string;
  color: string | null;
}

export interface ArticleSummary {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  word_count: number;
  reading_time_minutes: number;
  is_featured: boolean;
  published_at: string | null;
  updated_at: string;
  author: {
    id: number;
    slug: string;
    name: string;
    avatar_url: string | null;
  };
  category: {
    id: number;
    slug: string;
    name: string;
  } | null;
  tags: Tag[];
}

export interface ArticleDetail extends ArticleSummary {
  content: string;
  content_format: string;
  meta_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image_url: string | null;
  twitter_card: string | null;
  twitter_title: string | null;
  twitter_description: string | null;
  twitter_image_url: string | null;
  schema_type: string;
  allow_comments: boolean;
  tags: Tag[];
}

export interface ArticleAdmin {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  content_format: string;
  status:
    | "draft"
    | "in_review"
    | "approved"
    | "published"
    | "scheduled"
    | "archived"
    | "rejected";
  featured_image_url: string | null;
  featured_image_alt: string | null;
  meta_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image_url: string | null;
  twitter_card: string | null;
  twitter_title: string | null;
  twitter_description: string | null;
  twitter_image_url: string | null;
  schema_type: string;
  word_count: number;
  reading_time_minutes: number;
  is_featured: boolean;
  allow_comments: boolean;
  view_count: number;
  published_at: string | null;
  scheduled_at: string | null;
  reviewed_at: string | null;
  reviewed_by_id: number | null;
  published_by_id: number | null;
  created_at: string;
  updated_at: string;
  author: {
    id: number;
    slug: string;
    name: string;
    avatar_url: string | null;
  };
  category: {
    id: number;
    slug: string;
    name: string;
  } | null;
  tags: Tag[];
}

export interface ArticleCreate {
  author_id: number;
  category_id?: number;
  slug: string;
  title: string;
  excerpt?: string;
  content: string;
  content_format: "markdown" | "html";
  featured_image_url?: string;
  featured_image_alt?: string;
  meta_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image_url?: string;
  twitter_card?: "summary" | "summary_large_image";
  twitter_title?: string;
  twitter_description?: string;
  twitter_image_url?: string;
  schema_type?: string;
  word_count?: number;
  reading_time_minutes?: number;
  is_featured?: boolean;
  allow_comments?: boolean;
  tag_ids?: number[];
}

export interface ArticleUpdate extends Partial<ArticleCreate> {}

export interface ArticleStatusTransition {
  change_summary?: string;
}

export interface User {
  id: number;
  site_id: number;
  username: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: "super_admin" | "admin" | "editor" | "author" | "viewer";
  is_active: boolean;
  is_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user_id: number;
  username: string;
  email: string;
  role: string;
  site_id: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface MediaItem {
  id: number;
  storage_key: string;
  original_filename: string;
  mime_type: string;
  media_type: "image" | "video" | "document" | "audio" | "other";
  file_size: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  alt_text: string | null;
  caption: string | null;
  article_id: number | null;
  created_at: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  database: string;
}
