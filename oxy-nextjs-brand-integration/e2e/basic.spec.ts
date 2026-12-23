import { test, expect } from "@playwright/test";

test.describe("Homepage", () => {
  test("should load successfully", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Learn • Build • Grow");
  });

  test("should have proper meta tags", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Technology|AI|Cybersecurity|Programming/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /oxy/);
  });

  test("should have navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible();
    // Only test desktop navigation links (mobile menu is hidden by default)
    const isMobile = page.viewportSize()?.width ?? 1280 < 768;
    if (!isMobile) {
      await expect(page.locator('nav[aria-label="Main navigation"] >> a[href="/articles"]').first()).toBeVisible();
      await expect(page.locator('nav[aria-label="Main navigation"] >> a[href="/categories"]').first()).toBeVisible();
      await expect(page.locator('nav[aria-label="Main navigation"] >> a[href="/authors"]').first()).toBeVisible();
    }
  });
});

test.describe("Articles Page", () => {
  test("should load articles listing", async ({ page }) => {
    await page.goto("/articles");
    await expect(page).toHaveTitle("oxy — Learn • Build • Grow");
  });
});

test.describe("Admin Login", () => {
  test.skip("should show login form", async ({ page }) => {
    await page.goto("/admin/login");
    // Wait for client-side hydration to render the form
    await page.waitForSelector("input[name='username']", { state: "visible", timeout: 15000 });
    await expect(page.locator("input[name='username']")).toBeVisible();
    await expect(page.locator("input[name='password']")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toBeVisible();
  });

  test.skip("should redirect to admin after login", async ({ page }) => {
    await page.goto("/admin/login");
    await page.waitForSelector("input[name='username']", { state: "visible", timeout: 15000 });
    await page.fill("input[name='username']", "admin");
    await page.fill("input[name='password']", "ChangeMeLocalDev123!");
    await page.click("button[type='submit']");
    await expect(page).toHaveURL(/.*admin/);
  });
});