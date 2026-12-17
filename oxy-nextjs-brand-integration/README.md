# oxy — Next.js Brand Integration

This is a copy-in integration starter for a **Next.js App Router** project. It does not modify an existing project.

## Included
- `src/app/layout.tsx`: metadata, Open Graph, Twitter card, icon references, viewport.
- `src/app/globals.css`: oxy design tokens and minimal global styles.
- `public/manifest.webmanifest`: PWA manifest.
- `public/brand/`: transparent logo, social avatar/banner, app icons, favicon, and 1200×630 Open Graph image.

## Install into an existing Next.js project
1. Back up or commit your project first.
2. Copy `public/brand/` into your project's `public/brand/`.
3. Merge the metadata and viewport exports from `src/app/layout.tsx` into your existing root layout. Do not blindly overwrite an existing layout.
4. Merge the CSS variables from `src/app/globals.css` into your existing global stylesheet.
5. Copy `public/manifest.webmanifest` into your project's `public/` directory.
6. Set `NEXT_PUBLIC_SITE_URL` in `.env.local` to your real canonical HTTPS domain. Example: `NEXT_PUBLIC_SITE_URL=https://your-domain.example`.
7. Replace `example.com` fallback and sample descriptions with verified site details before deployment.

## Example logo usage
```tsx
import Image from "next/image";

export function OxyLogo() {
  return (
    <Image
      src="/brand/oxy-logo.png"
      alt="oxy — Learn, Build, Grow"
      width={180}
      height={180}
      priority
    />
  );
}
```

## Important
- The integration targets Next.js App Router; adapt paths if your project uses Pages Router.
- Keep your existing metadata, analytics, CSP, fonts, and layout behavior when merging.
- Check Open Graph previews and platform-specific banner safe areas before publishing.
- Generated visual assets may need manual review for tiny text and exact social-platform crop requirements.
- This package does not configure DNS, hosting, analytics, AdSense, or social accounts.
