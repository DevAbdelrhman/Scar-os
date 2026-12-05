// Public-site screenshot + diagnostics capture.
// Usage (from apps/web):  node scripts/capture.mjs [phase] [baseUrl]
//   phase   -> folder under docs/redesign/screenshots/ (default "00-before")
//   baseUrl -> running dev server (default http://localhost:3000)
// Writes full-page PNGs (1440x900 + 390x844, EN at the current URLs and AR at /ar/...),
// mobile-menu captures, form-state captures (API mocked, nothing is sent), and
// a report.json with console errors, failed requests, lang/dir and overflow data.
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const phase = process.argv[2] ?? "00-before";
const base = (process.argv[3] ?? "http://localhost:3000").replace(/\/$/, "");
const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "../../../docs/redesign/screenshots", phase);
await fs.mkdir(outDir, { recursive: true });

const routes = [
  ["home", "/"],
  ["about", "/about"],
  ["divisions", "/divisions"],
  ["projects", "/projects"],
  ["case-study", "/projects/scar-drone"],
  ["insights", "/insights"],
  ["contact", "/contact"],
  ["careers", "/careers"],
  ["privacy", "/privacy"],
  ["team-member", "/team/abdelrhman-elshnawy"],
  ["404", "/this-page-does-not-exist"],
];
// Arabic counterpart of an English path (decision 1: AR lives under /ar).
const arPath = (route) => (route === "/" ? "/ar" : `/ar${route}`);
const viewports = [
  ["1440", { width: 1440, height: 900 }],
  ["390", { width: 390, height: 844 }],
];

const report = { phase, base, capturedAt: new Date().toISOString(), pages: [], checks: {} };
const browser = await chromium.launch();

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  // Wait for the public scroll-reveal script (N-4.5) so it is armed before we scroll.
  await page.waitForFunction(() => !document.querySelector(".public-site") || document.querySelector(".public-site").dataset.reveal === "on" || matchMedia("(prefers-reduced-motion: reduce)").matches, null, { timeout: 8000 }).catch(() => {});
  // Load every lazy next/image now (N-4.6): switch them to eager, then scroll through the page so
  // reveals fire, and wait until every image has decoded before the full-page shot.
  await page.evaluate(async () => {
    document.querySelectorAll("img[loading='lazy']").forEach((img) => { img.loading = "eager"; });
    const step = window.innerHeight * 0.7;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 160));
    }
    await Promise.all(
      [...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 8000); }))),
    );
    document.querySelectorAll(".ps-reveal").forEach((el) => el.classList.add("is-in"));
    // Off-screen sections skip rendering (content-visibility, B3); a full-page shot needs them all.
    const style = document.createElement("style");
    style.textContent = ".public-site .ps-main > .ps-section { content-visibility: visible !important; }";
    document.head.append(style);
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(1200);
}

async function inspect(page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    const h1 = document.querySelector("h1");
    return {
      title: document.title,
      htmlLang: document.documentElement.lang,
      htmlDir: document.documentElement.dir,
      mainLang: main?.getAttribute("lang") ?? null,
      mainDir: main?.getAttribute("dir") ?? null,
      h1: h1?.textContent?.trim() ?? null,
      h1Font: h1 ? getComputedStyle(h1).fontFamily : null,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      height: document.documentElement.scrollHeight,
      imagesMissingAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
      landmarks: {
        header: document.querySelectorAll("header").length,
        nav: document.querySelectorAll("nav").length,
        main: document.querySelectorAll("main").length,
        footer: document.querySelectorAll("footer").length,
        h1: document.querySelectorAll("h1").length,
      },
    };
  });
}

// Which platform fonts actually render the h1 (detects Arabic fallback).
async function renderedFonts(page) {
  try {
    const client = await page.context().newCDPSession(page);
    await client.send("DOM.enable");
    await client.send("CSS.enable");
    const { root } = await client.send("DOM.getDocument");
    const { nodeId } = await client.send("DOM.querySelector", { nodeId: root.nodeId, selector: "h1" });
    if (!nodeId) return null;
    const { fonts } = await client.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((f) => `${f.familyName} (${f.glyphCount} glyphs)`);
  } catch (error) {
    return `n/a: ${error.message}`;
  }
}

for (const [vpName, viewport] of viewports) {
  for (const [name, route] of routes) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const consoleErrors = [];
    const failed = [];
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") consoleErrors.push(`[${m.type()}] ${m.text().slice(0, 400)}`); });
    page.on("pageerror", (e) => consoleErrors.push(`[pageerror] ${e.message.slice(0, 400)}`));
    page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(base, "")}`); });

    const response = await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await settle(page);
    const file = `${name}_en_${vpName}.png`;
    await page.screenshot({ path: path.join(outDir, file), fullPage: true });
    const entry = { route, viewport: vpName, status: response?.status(), en: { file, ...(await inspect(page)), fonts: await renderedFonts(page) } };

    const arResponse = await page.goto(base + arPath(route), { waitUntil: "domcontentloaded" });
    await settle(page);
    const arFile = `${name}_ar_${vpName}.png`;
    await page.screenshot({ path: path.join(outDir, arFile), fullPage: true });
    entry.ar = { file: arFile, status: arResponse?.status(), ...(await inspect(page)), fonts: await renderedFonts(page) };

    // Mobile menu (open state) on the mobile viewport, EN for every page and AR for home + careers.
    if (vpName === "390") {
      const langs = name === "home" || name === "careers" ? ["en", "ar"] : ["en"];
      entry.menu = {};
      for (const lang of langs) {
        await page.goto(base + (lang === "ar" ? arPath(route) : route), { waitUntil: "domcontentloaded" });
        await settle(page);
        const menu = page.locator(".ps-menu-toggle").first();
        if (!(await menu.count()) || !(await menu.isVisible())) continue;
        await menu.click();
        await page.waitForTimeout(400);
        const menuFile = `${name}_menu-open_${lang}_390.png`;
        await page.screenshot({ path: path.join(outDir, menuFile) });
        const scrollLocked = await page.evaluate(() => document.documentElement.style.overflow === "hidden");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(250);
        entry.menu[lang] = {
          file: menuFile,
          scrollLocked,
          closesOnEscape: await page.locator("#ps-menu").evaluate((el) => el.hidden),
          focusRestored: await page.evaluate(() => document.activeElement?.classList.contains("ps-menu-toggle") ?? false),
        };
      }
    }
    entry.consoleErrors = consoleErrors;
    entry.failedRequests = failed;
    report.pages.push(entry);
    console.log(`captured ${name} @ ${vpName}: ${consoleErrors.length} console msgs, ${failed.length} failed requests`);
    await context.close();
  }
}

// Dashboard regression baseline (not audited, only captured).
for (const [vpName, viewport] of viewports) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.goto(base + "/os/login", { waitUntil: "domcontentloaded" });
  await settle(page);
  await page.screenshot({ path: path.join(outDir, `os-login_${vpName}.png`), fullPage: true });
  await context.close();
}

// Language switch: the switch links to the counterpart URL; lang/dir follow the path after client navigation.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(base + "/about", { waitUntil: "domcontentloaded" });
  await settle(page);
  await page.locator("header .ps-lang").first().click();
  await page.waitForURL("**/ar/about");
  await settle(page);
  const afterSwitch = await inspect(page);
  await page.locator("header nav a[href='/ar/divisions']").first().click();
  await page.waitForURL("**/ar/divisions");
  await settle(page);
  const afterNav = await inspect(page);
  await page.locator("header .ps-lang").first().click();
  await page.waitForURL("**/divisions");
  await settle(page);
  const afterReturn = await inspect(page);
  report.checks.languageSwitch = {
    arAbout: { url: "/ar/about", htmlLang: afterSwitch.htmlLang, htmlDir: afterSwitch.htmlDir, h1: afterSwitch.h1 },
    arDivisionsAfterClientNav: { htmlLang: afterNav.htmlLang, htmlDir: afterNav.htmlDir, h1: afterNav.h1 },
    enDivisionsAfterSwitchBack: { htmlLang: afterReturn.htmlLang, htmlDir: afterReturn.htmlDir, h1: afterReturn.h1 },
  };
  await context.close();
}

// Form states with the API mocked (no request leaves the browser).
async function formStates(name, route, fill, endpoint, lang = "en") {
  for (const [state, fulfil] of [
    ["error", (r) => r.fulfill({ status: 500, body: "error" })],
    ["success", (r) => r.fulfill({ status: 201, contentType: "application/json", body: "{}" })],
    ["loading", () => {}],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    let payload = null;
    await page.route(`**${endpoint}`, (r) => { payload = r.request().postDataJSON(); return fulfil(r); });
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await settle(page);
    await fill(page);
    await page.locator("form .ps-form-submit").last().click();
    await page.waitForTimeout(state === "loading" ? 300 : 700);
    const form = page.locator("form.ps-form, .ps-form-success").last();
    await form.scrollIntoViewIfNeeded();
    await form.screenshot({ path: path.join(outDir, `${name}_form-${state}_${lang}_1440.png`) });
    report.checks[`${name}Form_${state}_${lang}`] = { payloadKeys: payload ? Object.keys(payload) : null, payload };
    await context.close();
  }
}
const leadFill = async (page, prefix) => {
  await page.fill(`#${prefix}name`, "Audit Test");
  await page.fill(`#${prefix}email`, "audit@example.com");
  await page.fill(`#${prefix}message`, "Audit capture — mocked request, never sent.");
};
const careerFill = async (page) => {
  await page.fill("#career-name", "Audit Test");
  await page.fill("#career-email", "audit@example.com");
  await page.fill("#career-role", "Frontend");
  await page.fill("#career-message", "Audit capture — mocked request, never sent.");
  await page.check("input[name='consent']");
};
await formStates("contact", "/contact", (p) => leadFill(p, "lead-"), "/api/v1/public/leads");
await formStates("contact", "/ar/contact", (p) => leadFill(p, "lead-"), "/api/v1/public/leads", "ar");
await formStates("home-contact", "/", (p) => leadFill(p, "home-lead-"), "/api/v1/public/leads");
await formStates("careers", "/careers", careerFill, "/api/v1/public/careers");
await formStates("careers", "/ar/careers", careerFill, "/api/v1/public/careers", "ar");

// Inline validation: submit the empty contact form and record the messages and focus.
for (const [lang, route] of [["en", "/contact"], ["ar", "/ar/contact"]]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let sent = false;
  await page.route("**/api/v1/public/leads", (r) => { sent = true; return r.fulfill({ status: 201, body: "{}" }); });
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await settle(page);
  await page.locator("form .ps-form-submit").last().click();
  await page.waitForTimeout(300);
  await page.locator("form").last().screenshot({ path: path.join(outDir, `contact_form-invalid_${lang}_1440.png`) });
  report.checks[`contactValidation_${lang}`] = await page.evaluate(() => ({
    focused: document.activeElement?.id,
    invalid: [...document.querySelectorAll("[aria-invalid='true']")].map((e) => e.id),
    messages: [...document.querySelectorAll(".ps-field-error")].map((e) => e.textContent),
  }));
  report.checks[`contactValidation_${lang}`].requestSent = sent;
  await context.close();
}

// Case studies are fetched on the server (API_UPSTREAM, 2.5 s timeout, graceful fallback), so a
// browser-side mock cannot populate them; the static SCAR Drone case is always present.
report.checks.caseStudiesNote = "Server-side fetch: API cases appear after SCAR Drone when the API is reachable.";

// Keyboard: is the desktop nav reachable and is focus visible?
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await settle(page);
  const order = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}" outline=${cs.outlineStyle} ${cs.outlineColor}`;
    }));
  }
  await page.screenshot({ path: path.join(outDir, "home_keyboard-focus_en_1440.png") });
  report.checks.tabOrderHome = order;
  await context.close();
}

await browser.close();
await fs.writeFile(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(`done -> ${outDir}`);
