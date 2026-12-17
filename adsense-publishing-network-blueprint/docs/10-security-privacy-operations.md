# 10 — Security, Privacy, Backups and Operations

## 1. Threat model

Assets:
- Admin credentials and sessions.
- Draft and unpublished articles.
- Site configuration and domains.
- Database and media.
- API secrets and deployment credentials.
- Reader personal data, if collected.

Threats:
- Credential stuffing and account takeover.
- Broken access control / cross-tenant access.
- SQL injection.
- Stored/reflected XSS in article content.
- CSRF for cookie-authenticated actions.
- SSRF in URL import features.
- Malicious file uploads.
- Dependency compromise.
- Secret leakage.
- Database loss or accidental deletion.

## 2. Required controls

- MFA for admin and hosting accounts.
- Role-based access and least privilege.
- Password hashing via a maintained library.
- Secure session cookies.
- CSRF protections where applicable.
- Output encoding and safe rich-text rendering.
- Parameterized database queries.
- Strict upload validation and storage isolation.
- Rate limiting and abuse monitoring.
- HTTPS everywhere.
- Security headers.
- Dependency updates and vulnerability scanning.
- Secret manager or protected environment variables.
- Audit logs for privileged actions.

## 3. Privacy by design

Collect only data needed for a defined purpose. Document:
- What is collected.
- Why it is collected.
- Where it is stored.
- Who can access it.
- How long it is retained.
- How users can contact the site about privacy requests.

Do not collect sensitive data without a clear lawful need and appropriate safeguards.

## 4. Backup strategy

Minimum:
- Automated database backups.
- Media backup or durable object storage.
- Encrypted backup storage.
- Access controls.
- Retention policy.
- Periodic restore tests.

A backup is not proven until a restore has been tested.

## 5. Operational checks

Daily/automated:
- Uptime and error rate.
- Disk and database capacity.
- Backup success.
- Security alerts.

Weekly:
- Dependency review.
- Search Console issues.
- Failed jobs.
- Broken links.

Monthly:
- Restore test.
- Access review.
- Editorial and privacy review.
- Ad policy and traffic anomaly review.
