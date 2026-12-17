# 02 — System Architecture

## 1. Recommended topology

Start with a modular monolith, not microservices.

```text
Readers / Search crawlers
          |
      DNS + CDN
          |
     HTTPS / Edge
          |
  +-------+--------------------+
  |                            |
Next.js site frontends      Admin frontend
(site-specific config)      (restricted)
  |                            |
  +-------------+--------------+
                |
          FastAPI REST API
                |
     +----------+-----------+
     |          |           |
 PostgreSQL   Redis*     Object storage*
     |
  Backups

* Optional in early development; add only when a real need exists.
```

## 2. Domain and site resolution

Each request must map to a known site using a server-side allowlist of configured hostnames. Never trust an arbitrary client-supplied `site_id` for authorization.

Example configuration:
- `ai.example.com` or `example-ai.com` -> `ai-tech`
- `security.example.com` -> `cybersecurity`
- `code.example.com` -> `programming`

For separate custom domains, configure each hostname explicitly. Use a validated host-to-site mapping in middleware or server configuration.

## 3. Multi-tenant isolation

Minimum safeguards:
- Every tenant-owned row has a non-null `site_id`.
- All tenant-scoped queries include the resolved site context.
- Authorization verifies both role and site membership.
- Admin APIs do not accept a site identifier without checking membership.
- Add database constraints and tests for cross-tenant access.
- Consider PostgreSQL Row-Level Security only after the application-level model is well understood and tested.

## 4. Application modules

Backend modules:
- `sites`: domain and site configuration.
- `auth`: authentication, sessions and roles.
- `authors`: public author profiles.
- `categories`: taxonomy.
- `articles`: drafts, review, publication and revisions.
- `media`: media metadata, license and storage key.
- `seo`: metadata, canonical URLs, sitemap data.
- `audit`: administrative events.
- `health`: readiness and liveness checks.

Frontend routes:
- `/`
- `/articles/[slug]`
- `/category/[slug]`
- `/author/[slug]`
- `/about`
- `/contact`
- `/privacy`
- `/terms`
- `/disclaimer`
- `/admin/*` (protected)

## 5. Content delivery

Prefer server-rendered or statically generated article pages where appropriate. Revalidate after publication or update. Ensure public pages return meaningful HTML and metadata to crawlers.

## 6. Caching

Begin without Redis if traffic is small:
- CDN cache for public static assets.
- Next.js caching/revalidation for published content.
- Database indexes for site, status, slug and publication date.

Add Redis for rate limits, queues or shared cache only when required.

## 7. Media

Store metadata in PostgreSQL and files in object storage or a managed media service. Record:
- storage key
- MIME type
- width and height
- alt text
- creator/source
- license and attribution
- upload timestamp
Never assume an image found online is free to use.

## 8. Observability

Log:
- request ID
- route and status
- duration
- application error category

Do not log passwords, tokens, session cookies, private content or unnecessary personal data. Set retention and access rules.
