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
            - link "Home" [ref=e13] [cursor=pointer]:
              - /url: ""
            - link "Articles" [ref=e15] [cursor=pointer]:
              - /url: articles
            - link "Categories" [ref=e16] [cursor=pointer]:
              - /url: categories
            - link "Authors" [ref=e17] [cursor=pointer]:
              - /url: authors
          - button "Switch to light mode" [ref=e19] [cursor=pointer]
    - main [ref=e26]:
      - generic [ref=e28]:
        - generic [ref=e29]:
          - heading "Something went wrong" [level=1] [ref=e33]
          - paragraph [ref=e34]: We encountered an unexpected error. Our team has been notified.
        - generic [ref=e35]:
          - button "Try Again" [ref=e36] [cursor=pointer]
          - link "Go Home" [ref=e40] [cursor=pointer]:
            - /url: ""
        - group [ref=e44]:
          - generic "Error Details (Development)" [ref=e45] [cursor=pointer]
    - contentinfo [ref=e46]:
      - generic [ref=e47]:
        - generic [ref=e48]:
          - generic [ref=e49]:
            - link "oxy Home" [ref=e50] [cursor=pointer]:
              - /url: ""
              - generic [ref=e54]: oxy
            - paragraph [ref=e55]: Explore Technology, AI, Cybersecurity, and Programming. Learn, build, and grow with oxy.
            - generic [ref=e56]:
              - link "Twitter" [ref=e57] [cursor=pointer]:
                - /url: https://twitter.com/oxy
              - link "GitHub" [ref=e60] [cursor=pointer]:
                - /url: https://github.com/oxy
              - link "LinkedIn" [ref=e64] [cursor=pointer]:
                - /url: https://linkedin.com/company/oxy
              - link "Email" [ref=e69] [cursor=pointer]:
                - /url: mailto:hello@oxy.example
          - navigation "Product links" [ref=e73]:
            - heading "Product" [level=3] [ref=e74]
            - list [ref=e75]:
              - listitem [ref=e76]:
                - link "Articles" [ref=e77] [cursor=pointer]:
                  - /url: articles
              - listitem [ref=e78]:
                - link "Categories" [ref=e79] [cursor=pointer]:
                  - /url: categories
              - listitem [ref=e80]:
                - link "Authors" [ref=e81] [cursor=pointer]:
                  - /url: authors
              - listitem [ref=e82]:
                - link "About" [ref=e83] [cursor=pointer]:
                  - /url: about
          - navigation "Company links" [ref=e84]:
            - heading "Company" [level=3] [ref=e85]
            - list [ref=e86]:
              - listitem [ref=e87]:
                - link "Contact" [ref=e88] [cursor=pointer]:
                  - /url: contact
              - listitem [ref=e89]:
                - link "Privacy" [ref=e90] [cursor=pointer]:
                  - /url: privacy
              - listitem [ref=e91]:
                - link "Terms" [ref=e92] [cursor=pointer]:
                  - /url: terms
              - listitem [ref=e93]:
                - link "Disclaimer" [ref=e94] [cursor=pointer]:
                  - /url: disclaimer
          - navigation "Resources" [ref=e95]:
            - heading "Resources" [level=3] [ref=e96]
            - list [ref=e97]:
              - listitem [ref=e98]:
                - link "RSS Feed" [ref=e99] [cursor=pointer]:
                  - /url: rss.xml
              - listitem [ref=e106]:
                - link "Sitemap" [ref=e107] [cursor=pointer]:
                  - /url: sitemap.xml
              - listitem [ref=e108]:
                - link "Advertise" [ref=e109] [cursor=pointer]:
                  - /url: advertise
        - generic [ref=e111]:
          - paragraph [ref=e112]: © 2026 oxy. All rights reserved.
          - paragraph [ref=e113]: Built with Next.js, FastAPI, and PostgreSQL.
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