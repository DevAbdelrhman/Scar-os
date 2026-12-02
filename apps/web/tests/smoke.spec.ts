import { expect, test } from "@playwright/test";

test("public homepage renders the SCAR brand", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/SCAR GROUP/);
  await expect(page.getByRole("img", { name: "SCAR Group logo" }).first()).toBeVisible();
});

test("employee profile does not expose editable fields unauthenticated", async ({ page }) => {
  await page.goto("/os/profile");
  await expect(page.getByLabel("Display name")).toHaveCount(0);
  await expect(page.getByLabel("Job title")).toHaveCount(0);
  await expect(page.getByLabel("Email")).toHaveCount(0);
});

test("team account controls stay behind authenticated OS", async ({ page }) => {
  await page.goto("/os/team");
  await expect(page.getByText("Account access")).toHaveCount(0);
});

test("unknown routes render the branded 404", async ({ page }) => {
  await page.goto("/nonexistent-scar-page");
  await expect(page.getByText("This page is not available.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Return home" })).toBeVisible();
});

test("robots and sitemap are publicly available", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
});
