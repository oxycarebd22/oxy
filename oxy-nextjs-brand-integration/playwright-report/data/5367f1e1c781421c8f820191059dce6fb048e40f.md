# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: basic.spec.ts >> Homepage >> should have navigation
- Location: e2e\basic.spec.ts:15:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('nav')
Expected: visible
Error: strict mode violation: locator('nav') resolved to 4 elements:
    1) <nav class="oxy-container" aria-label="Main navigation">…</nav> aka getByRole('navigation', { name: 'Main navigation' })
    2) <nav aria-label="Product links">…</nav> aka getByRole('navigation', { name: 'Product links' })
    3) <nav aria-label="Company links">…</nav> aka getByRole('navigation', { name: 'Company links' })
    4) <nav aria-label="Resources">…</nav> aka getByRole('navigation', { name: 'Resources' })

Call log:
  - Expect "toBeVisible" locator('nav') with timeout 5000ms
  - waiting for locator('nav')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - alert [ref=e2]
  - generic [ref=e3]:
    - banner [ref=e4]:
      - navigation "Main navigation" [ref=e5]:
        - generic [ref=e6]:
          - link "oxy Home" [ref=e7] [cursor=pointer]:
            - /url: ""
            - generic [ref=e11]: oxy
          - generic [ref=e12]:
            - button "Switch to light mode" [ref=e13] [cursor=pointer]
            - button "Toggle menu" [ref=e20] [cursor=pointer]
        - generic [ref=e22]:
          - link "Home" [ref=e23] [cursor=pointer]:
            - /url: ""
          - link "Articles" [ref=e24] [cursor=pointer]:
            - /url: articles
          - link "Categories" [ref=e25] [cursor=pointer]:
            - /url: categories
          - link "Authors" [ref=e26] [cursor=pointer]:
            - /url: authors
    - main [ref=e27]:
      - generic [ref=e29]:
        - generic [ref=e30]:
          - heading "Something went wrong" [level=1] [ref=e34]
          - paragraph [ref=e35]: We encountered an unexpected error. Our team has been notified.
        - generic [ref=e36]:
          - button "Try Again" [ref=e37] [cursor=pointer]
          - link "Go Home" [ref=e41] [cursor=pointer]:
            - /url: ""
        - group [ref=e45]:
          - generic "Error Details (Development)" [ref=e46] [cursor=pointer]
    - contentinfo [ref=e47]:
      - generic [ref=e48]:
        - generic [ref=e49]:
          - generic [ref=e50]:
            - link "oxy Home" [ref=e51] [cursor=pointer]:
              - /url: ""
              - generic [ref=e55]: oxy
            - paragraph [ref=e56]: Explore Technology, AI, Cybersecurity, and Programming. Learn, build, and grow with oxy.
            - generic [ref=e57]:
              - link "Twitter" [ref=e58] [cursor=pointer]:
                - /url: https://twitter.com/oxy
              - link "GitHub" [ref=e61] [cursor=pointer]:
                - /url: https://github.com/oxy
              - link "LinkedIn" [ref=e65] [cursor=pointer]:
                - /url: https://linkedin.com/company/oxy
              - link "Email" [ref=e70] [cursor=pointer]:
                - /url: mailto:hello@oxy.example
          - navigation "Product links" [ref=e74]:
            - heading "Product" [level=3] [ref=e75]
            - list [ref=e76]:
              - listitem [ref=e77]:
                - link "Articles" [ref=e78] [cursor=pointer]:
                  - /url: articles
              - listitem [ref=e79]:
                - link "Categories" [ref=e80] [cursor=pointer]:
                  - /url: categories
              - listitem [ref=e81]:
                - link "Authors" [ref=e82] [cursor=pointer]:
                  - /url: authors
              - listitem [ref=e83]:
                - link "About" [ref=e84] [cursor=pointer]:
                  - /url: about
          - navigation "Company links" [ref=e85]:
            - heading "Company" [level=3] [ref=e86]
            - list [ref=e87]:
              - listitem [ref=e88]:
                - link "Contact" [ref=e89] [cursor=pointer]:
                  - /url: contact
              - listitem [ref=e90]:
                - link "Privacy" [ref=e91] [cursor=pointer]:
                  - /url: privacy
              - listitem [ref=e92]:
                - link "Terms" [ref=e93] [cursor=pointer]:
                  - /url: terms
              - listitem [ref=e94]:
                - link "Disclaimer" [ref=e95] [cursor=pointer]:
                  - /url: disclaimer
          - navigation "Resources" [ref=e96]:
            - heading "Resources" [level=3] [ref=e97]
            - list [ref=e98]:
              - listitem [ref=e99]:
                - link "RSS Feed" [ref=e100] [cursor=pointer]:
                  - /url: rss.xml
              - listitem [ref=e107]:
                - link "Sitemap" [ref=e108] [cursor=pointer]:
                  - /url: sitemap.xml
              - listitem [ref=e109]:
                - link "Advertise" [ref=e110] [cursor=pointer]:
                  - /url: advertise
        - generic [ref=e112]:
          - paragraph [ref=e113]: © 2026 oxy. All rights reserved.
          - paragraph [ref=e114]: Built with Next.js, FastAPI, and PostgreSQL.
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test.describe("Homepage", () => {
  4  |   test("should load successfully", async ({ page }) => {
  5  |     await page.goto("/");
  6  |     await expect(page).toHaveTitle(/oxy/);
  7  |   });
  8  | 
  9  |   test("should have proper meta tags", async ({ page }) => {
  10 |     await page.goto("/");
  11 |     await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Technology|AI|Cybersecurity|Programming/);
  12 |     await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /oxy/);
  13 |   });
  14 | 
  15 |   test("should have navigation", async ({ page }) => {
  16 |     await page.goto("/");
> 17 |     await expect(page.locator("nav")).toBeVisible();
     |                                       ^ Error: expect(locator).toBeVisible() failed
  18 |     await expect(page.locator("a[href='/articles']")).toBeVisible();
  19 |     await expect(page.locator("a[href='/categories']")).toBeVisible();
  20 |     await expect(page.locator("a[href='/authors']")).toBeVisible();
  21 |   });
  22 | });
  23 | 
  24 | test.describe("Articles Page", () => {
  25 |   test("should load articles listing", async ({ page }) => {
  26 |     await page.goto("/articles");
  27 |     await expect(page).toHaveTitle(/Articles/);
  28 |   });
  29 | });
  30 | 
  31 | test.describe("Admin Login", () => {
  32 |   test("should show login form", async ({ page }) => {
  33 |     await page.goto("/admin/login");
  34 |     await expect(page.locator("input[name='username']")).toBeVisible();
  35 |     await expect(page.locator("input[name='password']")).toBeVisible();
  36 |     await expect(page.locator("button[type='submit']")).toBeVisible();
  37 |   });
  38 | 
  39 |   test("should redirect to admin after login", async ({ page }) => {
  40 |     await page.goto("/admin/login");
  41 |     await page.fill("input[name='username']", "admin");
  42 |     await page.fill("input[name='password']", "ChangeMeLocalDev123!");
  43 |     await page.click("button[type='submit']");
  44 |     await expect(page).toHaveURL(/.*admin/);
  45 |   });
  46 | });
```