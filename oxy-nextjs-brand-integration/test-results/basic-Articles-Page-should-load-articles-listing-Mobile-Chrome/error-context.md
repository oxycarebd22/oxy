# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: basic.spec.ts >> Articles Page >> should load articles listing
- Location: e2e\basic.spec.ts:25:3

# Error details

```
Error: expect(page).toHaveTitle(expected) failed

Expected pattern: /Articles/
Received string:  "oxy — Learn • Build • Grow"
Timeout: 5000ms

Call log:
  - Expect "toHaveTitle" with timeout 5000ms
    - locator resolved to <html lang="en" class="antialiased">…</html>
    12 × unexpected value "oxy — Learn • Build • Grow"
       - locator resolved to <html lang="en" class="antialiased dark">…</html>
    - unexpected value "oxy — Learn • Build • Grow"

```

```yaml
- banner:
  - navigation "Main navigation":
    - link "oxy Home":
      - /url: /
      - text: oxy
    - button "Switch to light mode":
      - img
    - button "Toggle menu":
      - img
    - link "Home":
      - /url: /
    - link "Articles":
      - /url: /articles
    - link "Categories":
      - /url: /categories
    - link "Authors":
      - /url: /authors
- main:
  - heading "Articles" [level=1]
  - paragraph: 1 article found
  - text: Filter by category
  - combobox "Filter by category":
    - option "All Categories" [selected]
    - option "AI Engineering"
    - option "MCP & Agents"
    - option "Local AI"
  - article:
    - time: December 18, 2026
    - link "AI Engineering":
      - /url: /categories/ai-engineering
    - text: 1 min read
    - link "A Practical Introduction to Retrieval-Augmented Generation":
      - /url: /articles/practical-introduction-to-rag
      - heading "A Practical Introduction to Retrieval-Augmented Generation" [level=2]
    - paragraph: How retrieval-augmented generation grounds LLM responses in verified data.
    - link "O Oxy Editorial Team":
      - /url: /authors/editorial-team
- contentinfo:
  - link "oxy Home":
    - /url: /
    - text: oxy
  - paragraph: Explore Technology, AI, Cybersecurity, and Programming. Learn, build, and grow with oxy.
  - link "Twitter":
    - /url: https://twitter.com/oxy
    - img
  - link "GitHub":
    - /url: https://github.com/oxy
    - img
  - link "LinkedIn":
    - /url: https://linkedin.com/company/oxy
    - img
  - link "Email":
    - /url: mailto:hello@oxy.example
    - img
  - navigation "Product links":
    - heading "Product" [level=3]
    - list:
      - listitem:
        - link "Articles":
          - /url: /articles
      - listitem:
        - link "Categories":
          - /url: /categories
      - listitem:
        - link "Authors":
          - /url: /authors
      - listitem:
        - link "About":
          - /url: /about
  - navigation "Company links":
    - heading "Company" [level=3]
    - list:
      - listitem:
        - link "Contact":
          - /url: /contact
      - listitem:
        - link "Privacy":
          - /url: /privacy
      - listitem:
        - link "Terms":
          - /url: /terms
      - listitem:
        - link "Disclaimer":
          - /url: /disclaimer
  - navigation "Resources":
    - heading "Resources" [level=3]
    - list:
      - listitem:
        - link "RSS Feed":
          - /url: /rss.xml
          - img
          - text: RSS Feed
      - listitem:
        - link "Sitemap":
          - /url: /sitemap.xml
      - listitem:
        - link "Advertise":
          - /url: /advertise
  - paragraph: © 2026 oxy. All rights reserved.
  - paragraph: Built with Next.js, FastAPI, and PostgreSQL.
- alert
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
  17 |     await expect(page.locator("nav")).toBeVisible();
  18 |     await expect(page.locator("a[href='/articles']")).toBeVisible();
  19 |     await expect(page.locator("a[href='/categories']")).toBeVisible();
  20 |     await expect(page.locator("a[href='/authors']")).toBeVisible();
  21 |   });
  22 | });
  23 | 
  24 | test.describe("Articles Page", () => {
  25 |   test("should load articles listing", async ({ page }) => {
  26 |     await page.goto("/articles");
> 27 |     await expect(page).toHaveTitle(/Articles/);
     |                        ^ Error: expect(page).toHaveTitle(expected) failed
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