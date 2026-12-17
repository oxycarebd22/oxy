# 01 — A–Z Roadmap, Phases and Acceptance Gates

The schedule below is a planning estimate for a solo developer working consistently. Quality gates matter more than dates.

## Phase 0 — Discovery and scope (2–4 days)
Tasks:
1. Confirm the first site is AI & Technology.
2. Define target readers, language, editorial promise and 3–5 categories.
3. Select a domain name after trademark and availability checks.
4. Define content ownership, authorship and review responsibility.
5. Create a Git repository and decision log.

Exit gate:
- One-page product brief approved.
- First 20 article ideas mapped to reader needs.
- No unresolved domain/brand conflict known.

## Phase 1 — Local engineering foundation (2–4 days)
Tasks:
1. Install Git, Node.js LTS, pnpm, Python, Docker Desktop and VS Code.
2. Create monorepo.
3. Add environment variable templates.
4. Start PostgreSQL locally with Docker Compose.
5. Add health checks and README commands.

Exit gate:
- `docker compose config` succeeds.
- PostgreSQL health check passes.
- No secrets are committed.

## Phase 2 — Backend foundation (1 week)
Tasks:
1. FastAPI application factory and configuration.
2. SQLAlchemy models and Alembic migrations.
3. Health endpoint.
4. Site, category, author and article read APIs.
5. Input validation and structured error responses.
6. Tests with an isolated test database.

Exit gate:
- Migrations work from an empty database.
- API tests pass.
- Site-scoped queries are tested.

## Phase 3 — Frontend and content rendering (1 week)
Tasks:
1. Next.js App Router application.
2. Home, category, article, author and static information pages.
3. Server-side data fetching.
4. Metadata and canonical URLs.
5. Responsive and accessible components.
6. 404 and error states.

Exit gate:
- Article pages render useful content without client-side-only dependence.
- Every public page has correct title, description and canonical URL.
- Mobile navigation and keyboard use work.

## Phase 4 — Admin CMS and editorial workflow (1–2 weeks)
Tasks:
1. Authentication and role-based access control.
2. Draft, review, scheduled and published states.
3. Article editor and preview.
4. Revision history.
5. Media metadata and license records.
6. Audit logs.

Exit gate:
- Anonymous visitors cannot access admin routes.
- Editors cannot change roles or access unauthorized sites.
- Publish action is explicit and audited.

## Phase 5 — Security, privacy and reliability (1 week)
Tasks:
1. Threat model the public site, API and admin.
2. Validate and sanitize content safely.
3. Add rate limiting to sensitive endpoints.
4. Configure CORS narrowly.
5. Add CSRF protections where cookie-based sessions require them.
6. Set secure headers and cookie flags.
7. Backups and restore test.
8. Dependency and secret scanning.

Exit gate:
- No known critical/high security issues remain.
- Backup restore is demonstrated.
- Privacy disclosures reflect actual data collection.

## Phase 6 — SEO and performance (3–5 days)
Tasks:
1. XML sitemap per domain.
2. robots.txt per domain.
3. Canonical URL validation.
4. Article, Breadcrumb and Organization structured data where eligible.
5. Open Graph metadata.
6. Image optimization and descriptive alt text.
7. Internal links and breadcrumbs.
8. Core Web Vitals testing.

Exit gate:
- Sitemap contains only canonical, indexable, published URLs.
- No accidental `noindex` on intended public pages.
- Structured data has no material errors.
- Important pages are usable on mobile.

## Phase 7 — Editorial launch readiness (ongoing; allow 2–4 weeks)
Tasks:
1. Research and write original articles.
2. Verify factual claims against reliable sources.
3. Include original examples, diagrams or screenshots where useful.
4. Add author information and editorial standards.
5. Check copyright and image licenses.
6. Review every page for thin, misleading or placeholder content.

Suggested internal launch target:
- 15–20 substantial, carefully reviewed articles can be a useful planning target, not a Google requirement.
- Google does not publish a universal minimum article count or minimum traffic threshold for AdSense approval.

Exit gate:
- No placeholder pages.
- Every article has a clear reader purpose and human review.
- Site navigation, contact and privacy information work.

## Phase 8 — First production deployment (2–5 days)
Tasks:
1. Choose production hosting.
2. Configure DNS and HTTPS.
3. Configure production database and secrets.
4. Run migrations.
5. Deploy frontend and API.
6. Configure logs, uptime monitoring and backups.
7. Test rollback and restore.

Exit gate:
- Production smoke tests pass.
- TLS works.
- No debug mode or development credentials.
- Backup and recovery procedure documented.

## Phase 9 — Search engine monitoring (ongoing)
Tasks:
1. Verify domain in Google Search Console.
2. Submit sitemap.
3. Inspect representative URLs.
4. Fix crawl/indexing errors.
5. Review query and page performance.
6. Improve content based on reader needs, not keyword stuffing.

Exit gate:
- Search Console is verified and monitored.
- Indexing issues are understood; indexing itself is not guaranteed.

## Phase 10 — AdSense readiness and application (only when eligible)
Tasks:
1. Review current AdSense eligibility and Publisher Policies.
2. Ensure the site provides original, useful content and clear navigation.
3. Ensure the publisher/account holder meets age and identity requirements.
4. Add the site in the AdSense account and complete ownership verification.
5. Wait for Google's review.
6. Fix any policy or quality issues and request review as allowed.

Important:
- Account holder must be 18 or older.
- If the operator is under 18, a parent/legal guardian must sign up with their own Google Account and be responsible for the account and payments.
- Do not misstate age, identity, address or bank ownership.
- A site is not approved merely because another site in the same network is approved.
- No fixed approval time, traffic level, article count or earnings can be guaranteed.

## Phase 11 — Expand to site 2 and site 3
Only expand after:
- Site 1 has stable publishing operations.
- Shared platform is tested.
- Editorial capacity exists for distinct original content.
- Site-specific branding, privacy, analytics, domain and SEO settings are ready.

## Phase 12 — Continuous improvement
Monthly:
- Review analytics and Search Console.
- Update outdated content.
- Review dependencies and security alerts.
- Test backup restoration.
- Audit ad placement and policy status.
- Review editorial quality and reader feedback.
