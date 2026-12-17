# 06 — Database and API Design

## 1. Core entities

### sites
- id (UUID)
- key (unique)
- name
- primary_domain (unique)
- default_language
- status
- created_at / updated_at

### users
- id
- email (unique)
- password_hash or external identity reference
- status
- created_at

### site_memberships
- id
- site_id
- user_id
- role (`owner`, `admin`, `editor`, `reviewer`, `author`)
- unique(site_id, user_id)

### authors
- id
- site_id
- user_id (nullable for guest author)
- display_name
- biography
- profile_slug

### categories
- id
- site_id
- name
- slug
- parent_id (nullable)
- unique(site_id, slug)

### articles
- id
- site_id
- author_id
- category_id
- title
- slug
- excerpt
- body
- status
- published_at
- created_at / updated_at
- unique(site_id, slug)

### article_revisions
- id
- article_id
- editor_id
- title_snapshot
- body_snapshot
- created_at

### media_assets
- id
- site_id
- storage_key
- mime_type
- file_size
- alt_text
- source_url (nullable)
- creator
- license_name
- attribution_text
- created_at

### seo_metadata
- id
- site_id
- resource_type
- resource_id
- meta_title
- meta_description
- canonical_url
- robots_index
- robots_follow

### audit_logs
- id
- site_id (nullable)
- actor_user_id
- action
- resource_type
- resource_id
- request_id
- created_at

## 2. Important constraints

- Use UUIDs or consistent primary keys.
- Foreign keys must be enforced.
- Slugs are unique within a site.
- Index `(site_id, status, published_at)`.
- Index `(site_id, slug)`.
- Store timestamps in UTC.
- Use migrations; do not edit production schemas manually.
- Avoid storing unnecessary personal data.
- Apply tenant filtering to every tenant-owned query.

## 3. Example public article response

```json
{
  "id": "uuid",
  "site_key": "ai-tech",
  "title": "A Practical Introduction to Retrieval-Augmented Generation",
  "slug": "rag-introduction",
  "excerpt": "An educational explanation of RAG architecture.",
  "body": "<content representation>",
  "author": {
    "name": "Editorial Team",
    "profile_url": "/author/editorial-team"
  },
  "category": {
    "name": "AI Engineering",
    "slug": "ai-engineering"
  },
  "published_at": "2026-01-01T10:00:00Z",
  "updated_at": "2026-01-02T10:00:00Z",
  "canonical_url": "https://example.com/articles/rag-introduction"
}
```

This is a contract example, not real published content.

## 4. API behavior

- Public API returns published content only.
- Draft and review content require authenticated authorization.
- Pagination is bounded; enforce a maximum page size.
- Filter and sort parameters are allowlisted.
- Errors do not reveal stack traces or secrets.
- Use ETags or cache headers for stable public content where useful.
