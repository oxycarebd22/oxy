# AdSense Publishing Network — A–Z Blueprint

**Purpose:** A practical engineering blueprint for building a multi-site educational publishing platform using Next.js, FastAPI, PostgreSQL and Docker.

**Initial sites**
1. AI & Technology
2. Cybersecurity
3. Programming

**Important:** This ZIP is a planning and starter-template package, not a finished production application. It does not create domains, hosting accounts, Google accounts, AdSense accounts, or publish content.

## Start here

1. Read `docs/00-project-charter.md`.
2. Read `docs/01-roadmap-and-gates.md`.
3. Read `docs/02-architecture.md`.
4. Review `docs/03-repository-and-local-setup.md`.
5. Follow `docs/04-backend-plan.md` and `docs/05-frontend-plan.md`.
6. Complete `docs/06-database-and-api.md`.
7. Implement the SEO, security, editorial and AdSense workstreams.
8. Launch one site, validate it, then expand.

## Suggested first implementation

Build **one** flagship site first: AI & Technology. Do not build three thin sites simultaneously. Use a shared codebase, but keep each site's content, branding, domain configuration, authorship, analytics and policy review independent.

## Requirements

- Windows 11
- Git
- Node.js LTS
- pnpm (or npm, but choose one package manager)
- Python 3.12+ (use a supported stable version)
- Docker Desktop with Linux containers
- VS Code
- A domain and production hosting only when ready to deploy

## Package map

- `docs/`: detailed implementation plan and operational guides
- `starter/`: safe starting templates, not production-complete
- `content-planning/`: editorial calendar, article brief and quality checklist
- `CHANGELOG.md`: package version notes

## Non-negotiable rules

- Google AdSense account holder must be at least 18. If the publisher is under 18, a parent or legal guardian must sign up using their own Google Account and be responsible for the account and payments. Never falsify age or identity.
- No self-clicks, click exchanges, bots, purchased fake traffic or asking others to click ads.
- No copied, scraped or mass-produced low-value content.
- AI may assist research and drafting, but humans must verify accuracy, usefulness, originality and rights.
- Do not publish cybersecurity instructions that facilitate harm. Focus on defensive education and authorized labs.
- Do not commit secrets, API keys, passwords, private keys or real customer data.
- Do not deploy starter templates without review, tests, security hardening and backups.

## How to use this blueprint

Treat each phase as a gate. Do not advance because a calendar date has arrived; advance when the acceptance criteria are met. Keep decisions and test evidence in `docs/decision-log.md`.
