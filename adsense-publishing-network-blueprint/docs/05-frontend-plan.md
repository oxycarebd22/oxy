# 05 — Next.js Frontend Implementation Plan

## 1. Stack

- Next.js App Router
- TypeScript strict mode
- Server Components by default
- Client Components only for interactive UI
- Accessible component system
- Image optimization
- Automated browser tests

## 2. Page templates

Public:
- Home
- Article detail
- Category archive
- Author profile
- Search (only if it adds value)
- About
- Contact
- Privacy
- Terms
- Disclaimer
- 404

Admin:
- Login
- Dashboard
- Article list
- Article editor
- Preview
- Review queue
- Media library
- Site settings
- User and role management

## 3. SEO implementation

For every indexable page:
- Unique title and description.
- Absolute canonical URL.
- Correct robots directives.
- Open Graph and social metadata.
- Structured data only when it accurately represents visible page content.
- Breadcrumb navigation where useful.

Avoid:
- Duplicate title/description at scale.
- Keyword stuffing.
- Hidden text.
- Doorway pages.
- Fake review/rating markup.
- Automatically generated thin archive pages.

## 4. Accessibility and UX

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Sufficient contrast.
- Descriptive link text.
- Alt text that describes meaningful images.
- Responsive layouts.
- Avoid intrusive interstitials.
- Clearly distinguish ads from navigation and content.

## 5. Performance

- Optimize image sizes and formats.
- Avoid unnecessary client-side JavaScript.
- Use server rendering/static generation where appropriate.
- Cache published content safely.
- Measure Core Web Vitals on real production pages.
- Test on low-end mobile devices and slower networks.

## 6. Frontend tests

- Component tests for key UI.
- End-to-end tests for navigation and article reading.
- Admin authorization checks.
- Mobile viewport tests.
- Metadata and canonical URL assertions.
- Broken link checks.
