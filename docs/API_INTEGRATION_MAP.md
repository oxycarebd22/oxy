# OXY API Integration Map

**Project:** OXY AdSense Publishing Network  
**Base URL:** `http://127.0.0.1:8000/api/v1`  
**Auth:** Bearer access token (set via cookie-read client-side), `X-Site-Key: ai-tech` header required for site-scoped endpoints.

---

## Public Endpoints

| Feature | Endpoint | Method | Payload | Auth | Model | Notes |
|---------|----------|--------|---------|------|-------|-------|
| Health | `/health` | GET | — | No | — | Liveness |
| API health | `/api/v1/health` | GET | — | No | — | + database status |
| Site | `/api/v1/sites/current` | GET | — | No | Site | Default site `ai-tech` |
| Categories list | `/api/v1/categories` | GET | — | No | Category[] | |
| Authors list | `/api/v1/authors` | GET | — | No | Author[] | |
| Articles list | `/api/v1/articles` | GET | query: category_slug, author_slug, tag_slug, featured, page, page_size | No | Paginated<ArticleSummary> | max page_size 100 |
| Article detail | `/api/v1/articles/{slug}` | GET | — | No | ArticleDetail | |

## Authentication Endpoints

| Feature | Endpoint | Method | Payload | Auth | Model | Notes |
|---------|----------|--------|---------|------|-------|-------|
| Login | `/api/v1/auth/login` | POST | {username, password} | No (+X-Site-Key) | TokenResponse | rate-limited 5/min |
| Refresh | `/api/v1/auth/refresh` | POST | {refresh_token} | No (+X-Site-Key) | TokenResponse | rotates refresh token |
| Logout | `/api/v1/auth/logout` | POST | {access_token?, refresh_token?} | No (+X-Site-Key) | {message} | blacklists tokens |
| Me | `/api/v1/auth/me` | GET | — | Bearer | UserResponse | |
| Update me | `/api/v1/auth/me` | PATCH | UserUpdate | Bearer | UserResponse | password hashed |

## Admin Endpoints (require admin role + Bearer + X-Site-Key)

| Feature | Endpoint | Method | Payload | Model | Notes |
|---------|----------|--------|---------|-------|-------|
| List users | `/api/v1/auth` | GET | query page, page_size | Paginated<UserListResponse> | |
| Create user | `/api/v1/auth` | POST | UserCreate | UserResponse | rate-limited 3/min |
| Get user | `/api/v1/auth/{user_id}` | GET | — | UserResponse | |
| Update user | `/api/v1/auth/{user_id}` | PATCH | UserUpdate | UserResponse | |
| Delete user | `/api/v1/auth/{user_id}` | DELETE | — | 204 | |
| List articles | `/api/v1/admin/articles` | GET | query status, category_id, author_id, page, page_size | Paginated<ArticleAdmin> | |
| Get article | `/api/v1/admin/articles/{id}` | GET | — | ArticleAdmin | |
| Create article | `/api/v1/admin/articles` | POST | ArticleAdmin | ArticleAdmin | |
| Update article | `/api/v1/admin/articles/{id}` | PATCH | Partial<ArticleAdmin> | ArticleAdmin | |
| Submit review | `/api/v1/admin/articles/{id}/submit-review` | POST | {change_summary?} | ArticleAdmin | workflow |
| Approve | `/api/v1/admin/articles/{id}/approve` | POST | {change_summary?} | ArticleAdmin | workflow |
| Publish | `/api/v1/admin/articles/{id}/publish` | POST | {change_summary?} | ArticleAdmin | workflow |
| Archive | `/api/v1/admin/articles/{id}/archive` | POST | {change_summary?} | ArticleAdmin | workflow |
| Reject | `/api/v1/admin/articles/{id}/reject` | POST | {change_summary?} | ArticleAdmin | workflow |
| Schedule | `/api/v1/admin/articles/{id}/schedule` | POST | {scheduled_at} | ArticleAdmin | workflow |
| Delete article | `/api/v1/admin/articles/{id}` | DELETE | — | 204 | |
| Admin tags | `/api/v1/admin/articles/{id}/tags` | — | — | — | admin_tags_router |
| List categories | `/api/v1/admin/categories` | GET | — | Category[] | |
| Create category | `/api/v1/admin/categories` | POST | CreateCategory | Category | |
| Update category | `/api/v1/admin/categories/{id}` | PATCH | Partial<Category> | Category | |
| Delete category | `/api/v1/admin/categories/{id}` | DELETE | — | 204 | |
| List authors | `/api/v1/admin/authors` | GET | — | Author[] | |
| Create author | `/api/v1/admin/authors` | POST | CreateAuthor | Author | |
| Update author | `/api/v1/admin/authors/{id}` | PATCH | Partial<Author> | Author | |
| Delete author | `/api/v1/admin/authors/{id}` | DELETE | — | 204 | |
| Upload media | `/api/v1/admin/media/upload` | POST | FormData (file, article_id, alt_text, caption) | MediaItem | multipart |
| List media | `/api/v1/admin/media` | GET | query article_id, media_type, page, page_size | Paginated<MediaItem> | |
| Delete media | `/api/v1/admin/media/{id}` | DELETE | — | 204 | |

## Contact / Newsletter

| Feature | Endpoint | Method | Payload | Auth | Notes |
|---------|----------|--------|---------|------|-------|
| Contact submit | `/api/v1/contact` | POST | {name, email, subject, message} | No | 201 |
| Newsletter subscribe | `/api/v1/newsletter` | POST | {email} | No | 201 |

## Frontend Mapping

| Frontend page/component | Service function | API endpoint |
|-------------------------|------------------|--------------|
| Home | `getSite`, `getArticles` | `/sites/current`, `/articles` |
| Articles | `getArticles` | `/articles` |
| Article detail | `getArticle` | `/articles/{slug}` |
| Categories | `getCategories` | `/categories` |
| Authors | `getAuthors`, `getAuthor` | `/authors`, `/authors/{slug}` |
| Contact | `submitContact` (ContactForm) | `/contact` (`/api/v1/contact`) |
| Newsletter | `subscribeNewsletter` | `/newsletter` (`/api/v1/newsletter`) |
| Admin login | `login` | `/auth/login` |
| Admin dashboard/articles/categories/authors/media | `getAdminArticles`, `getAdminCategories`, `getAdminAuthors`, `getMedia` | `/admin/*` |
| Article editor | `createArticle`/`updateArticle` + workflow fns | `/admin/articles` |
| Media upload | `uploadMedia` | `/admin/media/upload` |

## Observed Status Codes in Testing

- `GET /health` → 200
- `GET /api/v1/health` → 200
- `GET /api/v1/sites/current` → 200
- `GET /api/v1/categories` → 200
- `GET /api/v1/authors` → 200
- `GET /api/v1/articles` → 200
- `POST /api/v1/auth/login` → 200
- `GET /api/v1/auth/me` (Bearer) → 200
- `POST /api/v1/newsletter` → 201
- `POST /api/v1/contact` → 201
- Sitemap requests `page_size=100` (within MAX_PAGE_SIZE=100) → 200
