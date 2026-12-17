# 03 — Repository and Windows 11 Local Setup

## 1. Suggested local path

Use a development folder such as:

`D:\Projects\adsense-publishing-network`

Keep source code separate from large model files. This project does not need local LLMs to run.

## 2. Prerequisites

Install:
- Git for Windows
- Node.js LTS
- pnpm
- Python 3.12+ (select a stable version supported by project dependencies)
- Docker Desktop
- VS Code

Verify in PowerShell:

```powershell
git --version
node --version
npm --version
pnpm --version
python --version
docker --version
docker compose version
```

If `pnpm` is not available, enable it through Corepack where supported:

```powershell
corepack enable
corepack prepare pnpm@latest --activate
```

Use the package manager version pinned by the repository once established.

## 3. Create project directory

```powershell
New-Item -ItemType Directory -Force D:\Projects\adsense-publishing-network
Set-Location D:\Projects\adsense-publishing-network
git init
code .
```

Copy the starter files from this blueprint into the project. Keep a clean Git history.

## 4. Recommended workspace

```text
apps/
  site-ai/
  site-security/
  site-programming/
  admin/
services/
  api/
packages/
  ui/
  types/
  config/
infra/
docs/
```

Create only `site-ai` and the API initially. Add other sites after the first site works.

## 5. Python virtual environment

From `services/api`:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell blocks activation, use the documented Windows execution-policy approach for the current user or run the venv interpreter directly. Do not weaken machine-wide security settings unnecessarily.

## 6. Frontend

From repository root:

```powershell
corepack enable
pnpm install
pnpm --filter site-ai dev
```

The exact workspace scripts must be added when the Next.js app is scaffolded.

## 7. Docker services

From repository root:

```powershell
Copy-Item .env.example .env
docker compose -f starter/infra/docker-compose.yml up -d
docker compose -f starter/infra/docker-compose.yml ps
```

The supplied Compose file starts PostgreSQL only. It is intentionally minimal.

## 8. Git hygiene

Before first commit:
- Confirm `.env` is ignored.
- Confirm no secrets are staged.
- Add `.env.example` with placeholders only.
- Add lockfiles.
- Add tests and documentation.
- Use descriptive commit messages.

```powershell
git status
git diff --check
git add .
git status
git commit -m "chore: initialize publishing network blueprint"
```
