import { chromium } from "playwright";
import { mkdir, access } from "fs/promises";
import path from "path";

const BASE = process.env.QA_BASE || "http://127.0.0.1:3960";
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/redesign-v5";

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function scrollToTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => window.scrollY < 2).catch(() => {});
  await page.waitForTimeout(200);
}

async function waitImages(page, label) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(400, Math.floor((page.viewportSize()?.height || 800) * 0.7));
  for (let y = 0; y <= total; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(80);
  }
  await scrollToTop(page);
  await page
    .waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    { timeout: 20000 })
    .catch(() => fail(`${label}: images timeout`));

  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((img) => !(img.complete && img.naturalWidth > 0))
      .map((img) => img.currentSrc || img.src),
  );
  for (const src of broken) fail(`${label} broken image: ${src}`);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  if (overflow) {
    const detail = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    fail(`${label} horizontal overflow ${JSON.stringify(detail)}`);
  }
}

async function assertHeaderSingleLine(page, label, expectNav, expectHeaderCta) {
  const info = await page.evaluate(({ expectNav, expectHeaderCta }) => {
    const header = document.querySelector(".site-v2 header");
    if (!header) return { ok: false, reason: "no header" };
    const h = header.getBoundingClientRect().height;
    const nav = header.querySelector("nav");
    const navVisible = !!(nav && getComputedStyle(nav).display !== "none");
    const cta = [...header.querySelectorAll("a.cta-primary")].find((a) => {
      const s = getComputedStyle(a);
      return s.display !== "none" && s.visibility !== "hidden";
    });
    const ctaVisible = !!cta;
    let ctaWrap = false;
    if (cta) {
      const range = document.createRange();
      range.selectNodeContents(cta);
      const rects = [...range.getClientRects()];
      ctaWrap = rects.length > 1 || cta.scrollWidth > cta.clientWidth + 2;
    }
    const ok =
      h > 48 &&
      h < 100 &&
      navVisible === expectNav &&
      ctaVisible === expectHeaderCta &&
      !ctaWrap;
    return { ok, h, navVisible, ctaVisible, ctaWrap, ctaText: cta?.textContent?.trim() };
  }, { expectNav, expectHeaderCta });
  if (!info.ok) fail(`${label} header invalid ${JSON.stringify(info)}`);
}

async function assertTouchAndInputs(page, label, require16px) {
  const info = await page.evaluate((require16px) => {
    const sticky = document.querySelector(".fixed.inset-x-0.bottom-0 a.cta-primary");
    const submit = document.querySelector("#contact button[type=submit]");
    const input = document.querySelector("#contact input");
    const select = document.querySelector("#contact select");
    const menu = [...document.querySelectorAll("header button")].find((b) =>
      /MENU|Menu|Đóng|Close/i.test(b.textContent || ""),
    );
    const measure = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        h: Math.round(r.height),
        fs: parseFloat(s.fontSize),
        display: s.display,
      };
    };
    const targets = [sticky, submit, input, select, menu]
      .map(measure)
      .filter((t) => t && t.display !== "none" && t.h > 0);
    const short = targets.filter((t) => t.h < 44);
    const inputFs = input ? parseFloat(getComputedStyle(input).fontSize) : 0;
    return {
      ok: short.length === 0 && (!require16px || inputFs >= 16),
      short,
      inputFs,
    };
  }, require16px);
  if (!info.ok) fail(`${label} touch/input ${JSON.stringify(info)}`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const consoleErrors = [];
  context.on("page", (page) => {
    page.on("pageerror", (err) => consoleErrors.push(String(err)));
  });

  // 1440 VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitImages(page, "1440-vi");
    await assertHeaderSingleLine(page, "1440-vi", true, true);
    await scrollToTop(page);
    await page.screenshot({ path: path.join(OUT, "desktop-1440-vi-hero.png") });
    await page.screenshot({
      path: path.join(OUT, "desktop-1440-vi-full.png"),
      fullPage: true,
    });
    await page.close();
  }

  // 1280 VI + EN heroes + VI full
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitImages(page, "1280-vi");
    await assertHeaderSingleLine(page, "1280-vi", true, true);
    await scrollToTop(page);
    await page.screenshot({ path: path.join(OUT, "laptop-1280-vi-hero.png") });
    await page.screenshot({
      path: path.join(OUT, "laptop-1280-vi-full.png"),
      fullPage: true,
    });

    await page.goto(`${BASE}/?lang=en`, { waitUntil: "networkidle" });
    await waitImages(page, "1280-en");
    await assertHeaderSingleLine(page, "1280-en", true, true);
    await scrollToTop(page);
    const enH = await page.locator("h1").first().innerText();
    if (!/ENGINEERING SMARTER AUTOMATION/i.test(enH)) fail(`EN headline: ${enH}`);
    await page.screenshot({ path: path.join(OUT, "laptop-1280-en-hero.png") });
    await page.close();
  }

  // 768 VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitImages(page, "768-vi");
    await assertHeaderSingleLine(page, "768-vi", false, false);
    await assertTouchAndInputs(page, "768-vi", false);

    // Drawer open/close
    await page.locator('header button[aria-controls="mobile-drawer"]').click();
    await page.waitForTimeout(200);
    const drawerOpen = await page.locator("#mobile-drawer").isVisible();
    if (!drawerOpen) fail("768 drawer did not open");
    await page.locator("#mobile-drawer a").first().click();
    await page.waitForTimeout(200);

    await scrollToTop(page);
    await page.screenshot({ path: path.join(OUT, "tablet-768-vi-hero.png") });
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, "tablet-768-vi-rfq.png") });
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "tablet-768-vi-full.png"),
      fullPage: true,
    });
    await page.close();
  }

  // 390 VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitImages(page, "390-vi");
    await assertHeaderSingleLine(page, "390-vi", false, false);
    await assertTouchAndInputs(page, "390-vi", true);

    const menuBtn = page.locator('header button[aria-controls="mobile-drawer"]');
    await menuBtn.click();
    await page.waitForTimeout(200);
    if (!(await page.locator("#mobile-drawer").isVisible())) fail("390 drawer open");
    await menuBtn.click();
    await page.waitForTimeout(200);
    if (await page.locator("#mobile-drawer").isVisible()) fail("390 drawer close");

    await scrollToTop(page);
    await page.screenshot({ path: path.join(OUT, "mobile-390-vi-hero.png") });
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, "mobile-390-vi-rfq.png") });
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "mobile-390-vi-full.png"),
      fullPage: true,
    });
    await page.close();
  }

  // EN 390 overflow + RFQ prefill + admin
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/?lang=en`, { waitUntil: "networkidle" });
    await waitImages(page, "390-en");

    await page.goto(
      `${BASE}/?lang=vi&service=gia-cong&project=${encodeURIComponent("CNC Mill")}&note=scope#contact`,
      { waitUntil: "networkidle" },
    );
    await page.waitForTimeout(400);
    const prefill = await page.evaluate(() => {
      const form = document.querySelector("#contact form");
      const selects = [...(form?.querySelectorAll("select") || [])];
      const solution = selects.at(-1)?.value;
      const description = form?.querySelector("textarea")?.value || "";
      return {
        ok: solution === "gia-cong" && /CNC Mill|scope/i.test(description),
        solution,
        description: description.slice(0, 120),
      };
    });
    if (!prefill.ok) fail(`RFQ prefill ${JSON.stringify(prefill)}`);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
    const title = await page.locator("h1").innerText();
    if (!/Đăng nhập/i.test(title)) fail(`admin login: ${title}`);
    await page.close();
  }

  await browser.close();

  for (const e of consoleErrors.slice(0, 6)) fail(`pageerror: ${e}`);

  const required = [
    "desktop-1440-vi-hero.png",
    "desktop-1440-vi-full.png",
    "laptop-1280-vi-hero.png",
    "laptop-1280-en-hero.png",
    "laptop-1280-vi-full.png",
    "tablet-768-vi-hero.png",
    "tablet-768-vi-rfq.png",
    "tablet-768-vi-full.png",
    "mobile-390-vi-hero.png",
    "mobile-390-vi-rfq.png",
    "mobile-390-vi-full.png",
  ];
  for (const file of required) {
    const full = path.join(OUT, file);
    try {
      await access(full);
      console.log("OK", full);
    } catch {
      fail(`missing ${full}`);
    }
  }

  if (failures.length) {
    console.error("\nQA FAILURES:", failures.length);
    process.exit(1);
  }
  console.log("\nALL QA CHECKS PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
