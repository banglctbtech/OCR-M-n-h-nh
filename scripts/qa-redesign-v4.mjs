import { chromium } from "playwright";
import { mkdir, access } from "fs/promises";
import path from "path";

const BASE = process.env.QA_BASE || "http://127.0.0.1:3960";
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/redesign-v4";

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
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(400, Math.floor(page.viewportSize().height * 0.7));
  for (let y = 0; y <= total; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(100);
  }
  await scrollToTop(page);

  await page
    .waitForFunction(() => {
      const imgs = [...document.images];
      if (!imgs.length) return true;
      return imgs.every((img) => img.complete && img.naturalWidth > 0);
    }, { timeout: 20000 })
    .catch(() => fail(`${label}: timed out waiting for images`));

  const report = await page.evaluate(() => {
    const broken = [...document.images]
      .filter((img) => !(img.complete && img.naturalWidth > 0))
      .map((img) => img.currentSrc || img.src);
    const stuckReveal = [...document.querySelectorAll(".site-v2 *")]
      .filter((el) => {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const opacity = Number(style.opacity);
        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return false;
        if (!el.textContent?.trim() && !el.querySelector("img,svg,canvas,video"))
          return false;
        return opacity < 1 && /\breveal\b/.test(el.className || "");
      })
      .slice(0, 10)
      .map((el) => `${el.tagName}.${el.className}`.slice(0, 120));
    const overflow =
      document.documentElement.scrollWidth > window.innerWidth + 1;
    return { broken, stuckReveal, overflow };
  });

  for (const src of report.broken) fail(`${label} broken image: ${src}`);
  for (const s of report.stuckReveal) fail(`${label} stuck opacity: ${s}`);
  if (report.overflow) fail(`${label} horizontal overflow`);
}

async function assertMobileHeader(page, label) {
  const mobileHeader = await page.evaluate(() => {
    const header = document.querySelector(".site-v2 header");
    if (!header) return { ok: false, reason: "missing header" };
    const rect = header.getBoundingClientRect();
    const ctas = [...header.querySelectorAll("a.cta-primary")];
    const visibleCtas = ctas.filter((a) => {
      const s = getComputedStyle(a);
      return (
        s.display !== "none" &&
        s.visibility !== "hidden" &&
        Number(s.opacity) > 0
      );
    });
    return {
      ok: rect.height > 48 && rect.height < 96 && visibleCtas.length === 0,
      headerHeight: rect.height,
      visibleCtaCount: visibleCtas.length,
    };
  });
  if (!mobileHeader.ok) {
    fail(`${label} header CTA/height invalid (${JSON.stringify(mobileHeader)})`);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const consoleErrors = [];
  context.on("page", (page) => {
    page.on("pageerror", (err) => consoleErrors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
  });

  // Desktop VI
  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitForAssets(page, "desktop-vi");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-hero.png"),
      fullPage: false,
    });

    await page.locator("#nang-luc").scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-mid.png"),
      fullPage: false,
    });

    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.evaluate(() => window.scrollBy(0, -220));
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-bottom.png"),
      fullPage: false,
    });

    await waitForAssets(page, "desktop-vi-full");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "desktop-vi-full.png"),
      fullPage: true,
    });

    // Contextual CTA → RFQ pre-fill
    await page.goto(
      `${BASE}/?lang=vi&service=gia-cong&project=${encodeURIComponent("Gia công phay CNC")}&note=${encodeURIComponent("Chu kỳ dung sai chặt")}#contact`,
      { waitUntil: "networkidle" },
    );
    await page.waitForTimeout(500);
    const prefill = await page.evaluate(() => {
      const form = document.querySelector("#contact form");
      if (!form) return { ok: false, reason: "no form" };
      const solution = form.querySelector("select:nth-of-type(2)")?.value
        || [...form.querySelectorAll("select")].at(-1)?.value;
      const description = form.querySelector("textarea")?.value || "";
      return {
        ok: solution === "gia-cong" && /Gia công phay CNC|Chu kỳ/i.test(description),
        solution,
        description: description.slice(0, 160),
      };
    });
    if (!prefill.ok) fail(`RFQ prefill failed ${JSON.stringify(prefill)}`);

    // Submit with required fields only (industry/description optional)
    await page.locator("#contact input").nth(0).fill("Nguyen Van A");
    await page.locator("#contact input").nth(1).fill("FDI Factory Co");
    await page.locator("#contact input[type=email]").fill("a@factory.com");
    await page.locator("#contact input[type=tel]").fill("0976598911");
    // clear description to prove optional path still works after prefill — keep prefilled
    await page.locator("#contact form button[type=submit]").click();
    await page.waitForTimeout(800);
    if ((await page.locator("#contact [role=status]").count()) < 1) {
      fail("RFQ submit missing success status");
    }
    const urgent = await page.locator("#contact [role=status]").innerText();
    if (!/Hotline|Zalo|0976598911/i.test(urgent)) {
      fail(`success missing escape hatch: ${urgent.slice(0, 120)}`);
    }

    // EN hero
    await page.goto(`${BASE}/?lang=en`, { waitUntil: "networkidle" });
    await waitForAssets(page, "desktop-en");
    await scrollToTop(page);
    const enHeadline = await page.locator("h1").first().innerText();
    if (!/ENGINEERING SMARTER AUTOMATION/i.test(enHeadline)) {
      fail(`EN headline missing: ${enHeadline}`);
    }
    await page.screenshot({
      path: path.join(OUT, "desktop-en-hero.png"),
      fullPage: false,
    });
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
    await assertMobileHeader(page, "mobile-vi");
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

  const pageErrors = consoleErrors.filter(
    (e) => !/favicon|Download the React DevTools/i.test(e),
  );
  for (const e of pageErrors.slice(0, 8)) fail(`console/pageerror: ${e}`);

  const required = [
    "desktop-vi-hero.png",
    "desktop-en-hero.png",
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
