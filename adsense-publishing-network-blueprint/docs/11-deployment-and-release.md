# 11 — Production Deployment and Release Plan

## 1. Environments

- Local: developer workstation.
- Staging: production-like, no real ad traffic; use test data.
- Production: public site with real users.

Never copy production secrets into local development.

## 2. Deployment sequence

1. Select provider based on Next.js, Python API, PostgreSQL and data-region needs.
2. Register domain and configure DNS.
3. Enable HTTPS.
4. Create production database and least-privileged credentials.
5. Configure environment variables through provider secret storage.
6. Run database migrations.
7. Deploy API.
8. Deploy Next.js.
9. Configure domain-to-site mapping.
10. Verify health checks and logs.
11. Test canonical URLs, sitemap, robots and redirects.
12. Test backups and rollback.

## 3. Release checklist

- [ ] CI tests pass.
- [ ] Type checking passes.
- [ ] Linting passes.
- [ ] Dependency scan reviewed.
- [ ] No secrets in repository.
- [ ] Migrations reviewed.
- [ ] Backup taken before risky migration.
- [ ] HTTPS and redirects verified.
- [ ] Production smoke tests pass.
- [ ] Error monitoring active.
- [ ] Rollback plan documented.

## 4. Avoid premature complexity

Start with a single API service and one database. Do not add Kubernetes, service mesh, multiple databases, Redis or elaborate queues until measurable needs justify them.
