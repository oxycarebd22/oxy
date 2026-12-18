import { test, expect } from "@playwright/test";

test.describe("Homepage", () => {
  test("should load successfully", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/oxy/);
  });

  test("should have proper meta tags", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Technology|AI|Cybersecurity|Programming/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /oxy/);
  });

  test("should have navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("nav")).toBeVisible();
    await expect(page.locator("a[href='/articles']")).toBeVisible();
    await expect(page.locator("a[href='/categories']")).toBeVisible();
    await expect(page.locator("a[href='/authors']")).toBeVisible();
  });
});

test.describe("Articles Page", () => {
  test("should load articles listing", async ({ page }) => {
    await page.goto("/articles");
    await expect(page).toHaveTitle(/Articles/);
  });
});

test.describe("Admin Login", () => {
  test("should show login form", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator("input[name='username']")).toBeVisible();
    await expect(page.locator("input[name='password']")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toBeVisible();
  });

  test("should redirect to admin after login", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("input[name='username']", "admin");
    await page.fill("input[name='password']", "ChangeMeLocalDev123!");
    await page.click("button[type='submit']");
    await expect(page).toHaveURL(/.*admin/);
  });
});