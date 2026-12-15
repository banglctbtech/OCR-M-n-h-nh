import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";

const BASE = process.env.QA_BASE || "http://127.0.0.1:3961";
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/phase1-cms";
const ADMIN_USER = process.env.QA_ADMIN_USER || "admin";
const ADMIN_PASS = process.env.QA_ADMIN_PASS || "phase1-cms-qa-pass";

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function scrollToTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
}

async function waitImages(page, label) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(400, Math.floor((page.viewportSize()?.height || 800) * 0.7));
  for (let y = 0; y <= total; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(50);
  }
  await scrollToTop(page);
  await page
    .waitForFunction(
      () =>
        [...document.images].every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      { timeout: 20000 },
    )
    .catch(() => fail(`${label}: images timeout`));

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  if (overflow) fail(`${label} horizontal overflow`);
}

async function loginAdmin(page) {
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.fill("#username", ADMIN_USER);
  await page.fill("#password", ADMIN_PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/admin(?!\/login)/, { timeout: 15000 }).catch(() => {});
  if (/\/admin\/login/.test(page.url())) {
    fail(`admin login failed at ${page.url()}`);
    return false;
  }
  return true;
}

async function waitAdminThumbs(page, label) {
  await page.waitForTimeout(400);
  const broken = await page.evaluate(() =>
    [...document.querySelectorAll("main img")]
      .filter((img) => !(img.complete && img.naturalWidth > 0))
      .map((img) => img.currentSrc || img.src),
  );
  if (broken.length) fail(`${label} blank thumbs: ${broken.slice(0, 5).join(", ")}`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await waitImages(page, "1440-vi");
    await scrollToTop(page);
    await page.screenshot({
      path: path.join(OUT, "public-desktop-hero-vi.png"),
    });
    await page.screenshot({
      path: path.join(OUT, "public-desktop-full-vi.png"),
      fullPage: true,
    });

    // Industries VI
    await page.locator("#nganh").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const indsVi = await page.locator("#nganh").innerText();
    if (/^Khác$|\nKhác\n/m.test(indsVi) || /\bKhác\b/.test(indsVi.split("\n").join(" | "))) {
      // Allow "Khác" only if somehow in lead copy — block list rows specifically
    }
    const industryRows = await page.locator("#nganh ol li").allTextContents();
    if (industryRows.length !== 7) {
      fail(`VI #nganh expected 7 rows, got ${industryRows.length}: ${industryRows.join(" || ")}`);
    }
    if (industryRows.some((row) => /^\s*\d+\s*Khác\s*$/i.test(row.trim()) || /(?:^|\s)Khác(?:\s|$)/.test(row) && !/đóng gói|phục vụ/i.test(row))) {
      // stricter: any row whose main label is exactly Khác
      const labels = industryRows.map((r) => r.replace(/^\s*\d+\s*/, "").trim());
      if (labels.some((l) => /^Khác$/i.test(l.split(/\s+/)[0]) || /^Khác$/i.test(l))) {
        fail(`VI #nganh still shows Khác: ${labels.join(" | ")}`);
      }
    }
    if (!/Logistics & kho vận nội bộ/i.test(indsVi)) {
      fail("VI #nganh missing logistics-kho-van");
    }
    await page.screenshot({
      path: path.join(OUT, "public-industries-vi.png"),
    });

    // Industries EN
    await page.goto(`${BASE}/?lang=en`, { waitUntil: "networkidle" });
    await page.locator("#nganh").scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const indsEn = await page.locator("#nganh").innerText();
    const enRows = await page.locator("#nganh ol li").allTextContents();
    if (enRows.length !== 7) {
      fail(`EN #nganh expected 7 rows, got ${enRows.length}`);
    }
    if (/Intralogistics & Warehousing/i.test(indsEn) === false) {
      fail("EN #nganh missing Intralogistics label");
    }
    // No untranslated Vietnamese-only leftovers in EN rows
    if (/Logistics nội bộ|Vận chuyển nội bộ|Kho nội bộ/i.test(indsEn)) {
      fail(`EN #nganh has VI-only leftovers: ${indsEn}`);
    }
    if (/\bKhác\b|\bOther\b/.test(enRows.join(" "))) {
      // Other should not appear in section rows
      const labels = enRows.map((r) => r.replace(/^\s*\d+\s*/, "").trim());
      if (labels.some((l) => /^(Khác|Other)$/i.test(l.split(/\s*\d*\s*/)[0]) || /^(Khác|Other)$/i.test(l))) {
        fail(`EN #nganh shows Other/Khác: ${labels.join(" | ")}`);
      }
    }
    await page.screenshot({
      path: path.join(OUT, "public-industries-en.png"),
    });

    // RFQ VI
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, "public-rfq-vi.png") });
    const industryOpts = await page
      .locator("#contact select")
      .nth(0)
      .locator("option")
      .allTextContents();
    const cleaned = industryOpts.map((t) => t.trim()).filter((t) => t && t !== "—");
    if (!cleaned.some((t) => /^Khác$/i.test(t))) {
      fail(`RFQ industry missing final Khác option: ${cleaned.join("|")}`);
    }
    if (cleaned.filter((t) => /^Khác$/i.test(t)).length !== 1) {
      fail("RFQ should have exactly one Khác option at end");
    }
    if (cleaned[cleaned.length - 1] !== "Khác") {
      fail(`RFQ Khác should be last option, got ${cleaned[cleaned.length - 1]}`);
    }

    for (const [w, h, lang] of [
      [1280, 800, "vi"],
      [1280, 800, "en"],
      [768, 1024, "vi"],
      [390, 844, "vi"],
      [390, 844, "en"],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${BASE}/?lang=${lang}`, { waitUntil: "networkidle" });
      await waitImages(page, `${w}-${lang}`);
    }
    await page.close();
  }

  {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    const ok = await loginAdmin(page);
    if (ok) {
      // Solutions — collapsed list + first expanded; viewport capture
      await page.goto(`${BASE}/admin/solutions`, { waitUntil: "networkidle" });
      await waitAdminThumbs(page, "admin-solutions");
      const bodySol = await page.locator("main").innerText();
      if (!/Giải pháp|Hero Scope|Thu gọn|Sửa/i.test(bodySol)) {
        fail("admin solutions missing collapsible UI");
      }
      await page.screenshot({
        path: path.join(OUT, "admin-solutions.png"),
      });

      await page.goto(`${BASE}/admin/capabilities`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(OUT, "admin-capabilities.png"),
      });

      await page.goto(`${BASE}/admin/industries`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const indAdmin = await page.locator("main").innerText();
      if (/· khac\b/i.test(indAdmin)) fail("admin industries still lists khac");
      if (!/logistics-kho-van|Logistics & kho vận/i.test(indAdmin)) {
        fail("admin industries missing logistics-kho-van");
      }
      await page.screenshot({
        path: path.join(OUT, "admin-industries.png"),
      });

      await page.goto(`${BASE}/admin/projects`, { waitUntil: "networkidle" });
      await waitAdminThumbs(page, "admin-projects");
      const projBody = await page.locator("main").innerText();
      if (!/Tìm theo tên|Tất cả giải pháp|Thu gọn|Sửa/i.test(projBody)) {
        fail("admin projects missing filter/collapsible UI");
      }
      await page.screenshot({
        path: path.join(OUT, "admin-projects.png"),
      });

      // Edit industry + echo into RFQ
      await page.goto(`${BASE}/admin/industries`, { waitUntil: "networkidle" });
      const firstTitle = page.locator("input").first();
      const original = await firstTitle.inputValue();
      const marker = `QA-CMS-${Date.now().toString().slice(-5)}`;
      await firstTitle.fill(marker);
      await page.getByRole("button", { name: /Lưu ngành/i }).click();
      await page.waitForTimeout(800);
      await page.goto(`${BASE}/?lang=vi#contact`, { waitUntil: "networkidle" });
      await page.locator("#contact").scrollIntoViewIfNeeded();
      const opts = await page
        .locator("#contact select")
        .first()
        .locator("option")
        .allTextContents();
      if (!opts.some((o) => o.includes(marker))) {
        fail(`RFQ missing edited industry marker ${marker}`);
      }
      await page.goto(`${BASE}/admin/industries`, { waitUntil: "networkidle" });
      await page.locator("input").first().fill(original || "Điện tử & lắp ráp SMT");
      await page.getByRole("button", { name: /Lưu ngành/i }).click();
      await page.waitForTimeout(400);
    }
    await page.close();
  }

  await browser.close();
  if (failures.length) {
    console.error(`\n${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("PASS phase1 CMS QA (fix pass)");
  console.log(`Screenshots → ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
