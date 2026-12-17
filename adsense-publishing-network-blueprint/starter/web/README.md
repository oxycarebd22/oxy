# Next.js app scaffold

Create the first Next.js app from the repository root:

```powershell
pnpm create next-app@latest apps/site-ai --typescript --eslint --app --src-dir --import-alias "@/*"
```

Review the current Next.js CLI prompts and documentation. Configure strict TypeScript, App Router, accessible components, metadata and server-side content fetching.

Do not put secrets in `NEXT_PUBLIC_*` variables. Any variable prefixed with `NEXT_PUBLIC_` is exposed to the browser.
