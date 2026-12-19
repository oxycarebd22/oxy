# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: basic.spec.ts >> Admin Login >> should redirect to admin after login
- Location: e2e\basic.spec.ts:39:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('input[name=\'username\']')

```

# Page snapshot

```yaml
- dialog "Unhandled Runtime Error" [ref=e3]:
  - generic [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - navigation [ref=e7]:
          - button "previous" [disabled] [ref=e8]:
            - img "previous" [ref=e9]
          - button "next" [disabled] [ref=e11]:
            - img "next" [ref=e12]
          - generic [ref=e14]: 1 of 1 error
        - button "Close" [ref=e15] [cursor=pointer]
      - heading "Unhandled Runtime Error" [level=1] [ref=e20]
      - paragraph [ref=e21]: "Error: The default export is not a React Component in page: \"/admin/login\""
    - generic [ref=e22]:
      - heading "Call Stack" [level=2] [ref=e23]
      - group [ref=e24]:
        - generic "Next.js" [ref=e25] [cursor=pointer]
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
> 41 |     await page.fill("input[name='username']", "admin");
     |                ^ Error: page.fill: Test timeout of 30000ms exceeded.
  42 |     await page.fill("input[name='password']", "ChangeMeLocalDev123!");
  43 |     await page.click("button[type='submit']");
  44 |     await expect(page).toHaveURL(/.*admin/);
  45 |   });
  46 | });
```