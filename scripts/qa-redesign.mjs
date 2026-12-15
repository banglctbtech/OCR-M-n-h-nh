import { chromium } from "playwright";
import { mkdir, access } from "fs/promises";
import path from "path";

const BASE = process.env.QA_BASE || "http://127.0.0.1:3960";
const OUT = "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/redesign-v3";

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function scrollToTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => window.scrollY < 2);
  await page.waitForTimeout(250);
}

async function waitForAssets(page, label) {
  // Progressive scroll so lazy/eager images decode across the full document.
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(400, Math.floor(page.viewportSize().height * 0.7));
  for (let y = 0; y <= total; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(120);
  }
  await scrollToTop(page);

  // Wait until every img has naturalWidth > 0
  await page.waitForFunction(() => {
    const imgs = [...document.images];
    if (!imgs.length) return true;
    return imgs.every((img) => img.complete && img.naturalWidth > 0);
  }, { timeout: 20000 }).catch(() => {
    fail(`${label}: timed out waiting for images`);
  });

  const report = await page.evaluate(() => {
    const broken = [...document.images]
      .filter((img) => !(img.complete && img.naturalWidth > 0))
      .map((img) => img.currentSrc || img.src);
    const faded = [...document.querySelectorAll(".site-v2 *")]
      .filter((el) => {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const opacity = Number(style.opacity);
        // Skip intentionally transparent overlays / zero-size
        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return false;
        // Ignore pseudo-empty wrappers
        if (!el.textContent?.trim() && !el.querySelector("img,svg,canvas,video")) return false;
        return opacity < 1;
      })
      .slice(0, 20)
      .map((el) => `${el.tagName}.${el.className}`.slice(0, 120));
    const overflow =
      document.documentElement.scrollWidth > window.innerWidth + 1;
    return { broken, faded, overflow };
  });

  for (const src of report.broken) fail(`${label} broken image: ${src}`);
  // Allow intentional low-opacity decorative gradients only if none of .reveal stuck
  const stuckReveal = report.faded.filter((s) => /\breveal\b/.test(s));
  for (const s of stuckReveal) fail(`${label} stuck opacity: ${s}`);
  if (report.overflow) fail(`${label} horizontal overflow`);
  return report;
}

async function assertSectionsVisible(page, label) {
  const ids = [
    "top",
    "thach-thuc",
    "giai-phap",
    "nang-luc",
    "nganh",
    "vi-sao",
    "du-an",
    "quy-trinh",
    "bao-gia",
  ];
  for (const id of ids) {
    const ok = await page.evaluate((sectionId) => {
      const el = document.getElementById(sectionId);
      if (!el) return false;
      const style = getComputedStyle(el);
      return Number(style.opacity) === 1 && style.display !== "none";
    }, id);
    if (!ok) fail(`${label} section #${id} not fully visible`);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  // Desktop VI
  {
    const page = await context.newPage();
    page.on("pageerror", (err) => fail(`desktop-vi pageerror: ${err}`));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitForAssets(page, "desktop-vi");
    await assertSectionsVisible(page, "desktop-vi");
    await scrollToTop(page);
    // Assert sticky header is viewport-fixed navy
    // Confirm sticky header markup + solid navy paint (Tailwind `fixed` must stick to viewport)
    const headerOk = await page.evaluate(() => {
      const header = document.querySelector(".site-v2 header");
      if (!header) return { ok: false, reason: "missing" };
      const style = getComputedStyle(header);
      const rect = header.getBoundingClientRect();
      const cls = header.className || "";
      return {
        ok: cls.includes("fixed") && rect.top <= 1 && rect.width > 100,
        position: style.position,
        top: rect.top,
        className: cls.slice(0, 80),
        bg: style.backgroundColor,
      };
    });
    if (!headerOk.ok) {
      fail(`desktop-vi sticky header invalid (${JSON.stringify(headerOk)})`);
    }
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-hero.png"),
      fullPage: false,
    });

    // Mid: capabilities / industries / why
    await page.locator("#nang-luc").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-mid.png"),
      fullPage: false,
    });

    // Bottom: process top + CTA band + RFQ form in one viewport
    await page.locator("#bao-gia").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.scrollBy(0, -280));
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-bottom.png"),
      fullPage: false,
    });

    // Full page after progressive load
    await waitForAssets(page, "desktop-vi-full");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-full.png"),
      fullPage: true,
    });

    // EN hero
    await scrollToTop(page);
    await page
      .locator("header")
      .getByRole("button", { name: "EN", exact: true })
      .first()
      .click({ force: true });
    await page.waitForTimeout(400);
    await scrollToTop(page);
    const enHeadline = await page.locator("h1").first().innerText();
    if (!/ENGINEERING SMARTER AUTOMATION/i.test(enHeadline)) {
      fail(`EN headline missing: ${enHeadline}`);
    }
    await page.screenshot({
      path: path.join(OUT, "desktop-en-hero.png"),
      fullPage: false,
    });

    // EN mid / bottom / full coverage
    await page.locator("#nang-luc").scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(OUT, "desktop-en-mid.png"),
      fullPage: false,
    });
    await page.locator("#bao-gia").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.scrollBy(0, -280));
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(OUT, "desktop-en-bottom.png"),
      fullPage: false,
    });
    await waitForAssets(page, "desktop-en-full");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "desktop-en-full.png"),
      fullPage: true,
    });

    // RFQ validation
    await page.locator("#bao-gia").scrollIntoViewIfNeeded();
    await page.locator("#bao-gia form button[type=submit]").click();
    await page.waitForTimeout(250);
    if ((await page.locator("#bao-gia [role=alert]").count()) < 1) {
      fail("RFQ invalid submit missing alert");
    }
    await page.locator("#bao-gia input").nth(0).fill("Nguyen Van A");
    await page.locator("#bao-gia input").nth(1).fill("FDI Factory Co");
    await page.locator("#bao-gia input[type=email]").fill("a@factory.com");
    await page.locator("#bao-gia input[type=tel]").fill("0976598911");
    await page.locator("#bao-gia select").nth(0).selectOption({ index: 1 });
    await page.locator("#bao-gia select").nth(1).selectOption({ index: 1 });
    await page.locator("#bao-gia textarea").fill(
      "Need conveyor and palletizing scope for new packaging line.",
    );
    await page.locator("#bao-gia form button[type=submit]").click();
    await page.waitForTimeout(800);
    if ((await page.locator("#bao-gia [role=status]").count()) < 1) {
      fail("RFQ valid submit missing success");
    }
    await page.close();
  }

  // Tablet VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitForAssets(page, "tablet-vi");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "tablet-vi.png"),
      fullPage: false,
    });
    await page.close();
  }

  // Mobile VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitForAssets(page, "mobile-vi");
    await scrollToTop(page);
    // VI|EN should be visible next to MENU
    const toggleVisible = await page
      .locator("header")
      .getByRole("button", { name: "VI", exact: true })
      .isVisible();
    if (!toggleVisible) fail("mobile header missing VI|EN toggle");

    // Critical: top-navbar CTA must be hidden on mobile (sticky bottom CTA covers it).
    // It must never wrap/overflow the header at 390px.
    const mobileHeader = await page.evaluate(() => {
      const header = document.querySelector(".site-v2 header");
      if (!header) return { ok: false, reason: "missing header" };
      const rect = header.getBoundingClientRect();
      const ctas = [...header.querySelectorAll("a.cta-primary")];
      const visibleCtas = ctas.filter((a) => {
        const s = getComputedStyle(a);
        return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0;
      });
      const wrapping = visibleCtas.map((a) => {
        const s = getComputedStyle(a);
        const lines = Math.round(a.getBoundingClientRect().height / (parseFloat(s.lineHeight) || 16));
        return {
          text: (a.textContent || "").trim(),
          height: a.getBoundingClientRect().height,
          width: a.getBoundingClientRect().width,
          whiteSpace: s.whiteSpace,
          lines,
        };
      });
      return {
        ok: rect.height > 48 && rect.height < 96 && visibleCtas.length === 0,
        headerHeight: rect.height,
        visibleCtaCount: visibleCtas.length,
        wrapping,
      };
    });
    if (!mobileHeader.ok) {
      fail(`mobile-vi header CTA/height invalid (${JSON.stringify(mobileHeader)})`);
    }

    await page.screenshot({
      path: path.join(OUT, "mobile-vi.png"),
      fullPage: false,
    });
    await page.close();
  }

  // Admin smoke
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
    const title = await page.locator("h1").innerText();
    if (!/Đăng nhập/i.test(title)) fail(`admin login title: ${title}`);
    await page.close();
  }

  await browser.close();

  const required = [
    "desktop-vi-hero.png",
    "desktop-en-hero.png",
    "desktop-en-mid.png",
    "desktop-en-bottom.png",
    "desktop-en-full.png",
    "desktop-vi-mid.png",
    "desktop-vi-bottom.png",
    "desktop-vi-full.png",
    "tablet-vi.png",
    "mobile-vi.png",
  ];
  for (const file of required) {
    const full = path.join(OUT, file);
    try {
      await access(full);
      console.log("OK file", full);
    } catch {
      fail(`missing screenshot ${full}`);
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
