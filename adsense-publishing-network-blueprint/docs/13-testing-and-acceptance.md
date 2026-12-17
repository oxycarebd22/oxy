# 13 — Testing Strategy and Acceptance Criteria

## Test pyramid

1. Unit tests: validators, permissions, slug rules, content state transitions.
2. Integration tests: API + test database, migrations, tenant scoping.
3. End-to-end tests: public reader journey and admin workflow.
4. Security tests: authorization, upload validation, XSS/CSRF controls, rate limits.
5. Performance tests: key pages and API under expected traffic.
6. Operational tests: backup restore, deployment rollback and health checks.

## Release acceptance criteria

### Public site
- Home, category, article, author and legal pages work.
- Published content only is public.
- Mobile and keyboard navigation work.
- Correct canonical, metadata, sitemap and robots behavior.
- No placeholder pages or broken links.

### Admin
- Authentication and MFA strategy documented.
- Roles enforced server-side.
- Cross-site access denied.
- Draft/review/publish states work.
- Privileged actions audited.

### Operations
- HTTPS active.
- Secrets not in source control.
- Backups and restore tested.
- Logs avoid sensitive data.
- Error and uptime monitoring active.

### Monetization readiness
- Current AdSense rules reviewed.
- Publisher account holder is eligible and accurately represented.
- Site content and experience independently reviewed.
- No invalid traffic practices.
- Site submitted only when genuinely ready.
