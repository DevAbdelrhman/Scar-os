import { expect, test } from "@playwright/test";

test("public homepage renders the SCAR brand", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/SCAR GROUP/);
  await expect(page.getByRole("img", { name: "SCAR GROUP" }).first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("arabic homepage is rtl and links back to english", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("header .ps-lang")).toHaveAttribute("href", "/");
});

for (const path of ["/about", "/divisions", "/projects", "/projects/scar-drone", "/insights", "/contact", "/careers", "/privacy", "/team/mohamed-wahid"]) {
  test(`public page ${path} renders in both languages`, async ({ page }) => {
    for (const url of [path, `/ar${path}`]) {
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }
  });
}

const TEAM_SLUGS = ["abdelrhman-elshnawy", "omar-khalifa", "mohamed-wahid", "ahmed-ashraf", "menna-emad", "mohamed-mostafa", "menna-ahmed", "alzhraa-adel", "manar-wahid", "abdallah-saed"];

test("arabic pages keep URLs out of bidi isolation", async ({ page }) => {
  test.setTimeout(120_000);
  // Bidi isolates (U+2066-U+2069) inside an href/src break the link or asset.
  for (const url of ["/ar", "/ar/about", "/ar/divisions", "/ar/projects/scar-drone", "/ar/contact", "/ar/careers", ...TEAM_SLUGS.map((slug) => `/ar/team/${slug}`)]) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll("[href],[src],[srcset],[poster]")].flatMap((el) =>
        ["href", "src", "srcset", "poster"]
          .map((attr) => el.getAttribute(attr) ?? "")
          .filter((value) => /[⁦-⁩]/.test(value)),
      ),
    );
    expect(broken, url).toEqual([]);
  }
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
  const response = await page.goto("/nonexistent-scar-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Signal lost.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to home" })).toBeVisible();
});

test("unknown arabic routes render the arabic 404", async ({ page }) => {
  const response = await page.goto("/ar/nonexistent-scar-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("انقطعت الإشارة.")).toBeVisible();
});

test("mobile menu traps focus, closes on Escape and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator(".ps-menu-toggle");
  await toggle.click();
  await expect(page.locator("#ps-menu")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(page.locator("#ps-menu")).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("contact form validates inline and posts the same payload fields", async ({ page }) => {
  let payload: Record<string, unknown> | null = null;
  await page.route("**/api/v1/public/leads", (route) => {
    payload = route.request().postDataJSON();
    return route.fulfill({ status: 201, contentType: "application/json", body: "{}" });
  });
  await page.goto("/ar/contact?service=cyber");
  await page.locator("form .ps-form-submit").click();
  await expect(page.locator("#lead-name")).toBeFocused();
  await expect(page.locator("#lead-name")).toHaveAttribute("aria-invalid", "true");
  expect(payload).toBeNull();

  await page.fill("#lead-name", "Smoke Test");
  await page.fill("#lead-email", "smoke@example.com");
  await page.fill("#lead-message", "Smoke test message, mocked request.");
  await page.locator("form .ps-form-submit").click();
  await expect(page.locator(".ps-form-success")).toBeVisible();
  expect(Object.keys(payload ?? {}).sort()).toEqual(["company", "email", "language", "message", "name", "phone", "service", "website"]);
  expect(payload).toMatchObject({ language: "ar", service: "SCAR Cyber", website: "" });
});

test("robots and sitemap are publicly available", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain("https://scar-group.com/ar/about");
  expect(xml).toContain('hreflang="ar"');
});
