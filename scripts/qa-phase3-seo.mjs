import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";

const BASE = process.env.QA_BASE || "http://127.0.0.1:3963";
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/phase3-seo";
const ADMIN_USER = process.env.QA_ADMIN_USER || "admin";
const ADMIN_PASS = process.env.QA_ADMIN_PASS || "phase3-seo-qa-pass";

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function checkEndpoint(pathname, expectedContentType, checks = []) {
  const res = await fetch(`${BASE}${pathname}`);
  if (res.status !== 200) {
    fail(`${pathname} returned HTTP ${res.status}`);
    return "";
  }
  const ct = res.headers.get("content-type") || "";
  if (expectedContentType && !ct.includes(expectedContentType)) {
    fail(`${pathname} unexpected content-type: ${ct}`);
  }
  const text = await res.text();
  for (const [label, test] of checks) {
    if (!test(text)) {
      fail(`${pathname} failed check: ${label}`);
    }
  }
  return text;
}

async function inspectPage(page, pathname, opts) {
  const { width, height, label, expectedJsonLdTypes = [], screenshotName } = opts;
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  };
  const onPageError = (err) => pageErrors.push(String(err));

  page.on("console", onConsole);
  page.on("pageerror", onPageError);

  try {
    await page.setViewportSize({ width, height });
    const res = await page.goto(`${BASE}${pathname}`, {
      waitUntil: "networkidle",
    });
    if (!res || res.status() !== 200) {
      fail(`${label} (${pathname}) HTTP ${res?.status() ?? "none"}`);
      return;
    }

    // Scroll through to trigger any lazy assets, then back to top
    const total = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    const step = Math.max(400, Math.floor(height * 0.7));
    for (let y = 0; y <= total; y += step) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(40);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(180);

    await page
      .waitForFunction(
        () =>
          [...document.images].every(
            (img) => img.complete && img.naturalWidth > 0,
          ),
        { timeout: 15000 },
      )
      .catch(async () => {
        const broken = await page.evaluate(() =>
          [...document.images]
            .filter((img) => !(img.complete && img.naturalWidth > 0))
            .map((img) => img.currentSrc || img.src),
        );
        fail(`${label}: broken images: ${broken.join(", ")}`);
      });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    if (overflow) {
      const dims = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      fail(
        `${label} (${pathname}) horizontal overflow: ${dims.scrollWidth} > ${dims.innerWidth}`,
      );
    }

    if (expectedJsonLdTypes.length > 0) {
      const scripts = await page.evaluate(() =>
        [...document.querySelectorAll('script[type="application/ld+json"]')].map(
          (s) => s.textContent || "",
        ),
      );
      const parsedTypes = [];
      for (const raw of scripts) {
        try {
          const obj = JSON.parse(raw);
          if (obj && obj["@type"]) parsedTypes.push(obj["@type"]);
        } catch (err) {
          fail(`${label} invalid JSON-LD: ${err}`);
        }
      }
      for (const reqType of expectedJsonLdTypes) {
        if (!parsedTypes.includes(reqType)) {
          fail(
            `${label} missing JSON-LD @type=${reqType} (found: ${parsedTypes.join(", ")})`,
          );
        }
      }
    }

    if (consoleErrors.length) {
      fail(`${label} console errors: ${consoleErrors.join(" | ")}`);
    }
    if (pageErrors.length) {
      fail(`${label} page errors: ${pageErrors.join(" | ")}`);
    }

    if (screenshotName) {
      await page.screenshot({
        path: path.join(OUT, screenshotName),
        fullPage: false,
      });
    }
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
  }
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

async function main() {
  await mkdir(OUT, { recursive: true });

  // Fetch CMS content to get the first solution ID and first project ID dynamically
  const contentRes = await fetch(`${BASE}/api/content`);
  if (contentRes.status !== 200) {
    throw new Error(`GET /api/content failed with ${contentRes.status}`);
  }
  const content = await contentRes.json();
  const firstSolutionId = content.solutions?.[0]?.id;
  const firstProjectId = content.projects?.[0]?.id;
  if (!firstSolutionId || !firstProjectId) {
    throw new Error("Missing first solution or project ID in /api/content");
  }
  console.log(
    `Testing firstSolutionId=${firstSolutionId}, firstProjectId=${firstProjectId}`,
  );

  // 1. Check sitemap.xml, robots.txt, opengraph-image
  await checkEndpoint("/sitemap.xml", "xml", [
    ["contains root URL", (t) => t.includes("https://tbtechgroup.com/")],
    [
      "contains first solution",
      (t) => t.includes(`/giai-phap/${firstSolutionId}`),
    ],
    [
      "contains first project",
      (t) => t.includes(`/du-an/${firstProjectId}`),
    ],
    ["contains privacy policy", (t) => t.includes("/chinh-sach-bao-mat")],
    ["contains terms of use", (t) => t.includes("/dieu-khoan-su-dung")],
    ["contains complaint policy", (t) => t.includes("/chinh-sach-khieu-nai")],
  ]);

  await checkEndpoint("/robots.txt", "text/plain", [
    ["disallows /admin", (t) => /Disallow:\s*\/admin/i.test(t)],
    ["disallows /api", (t) => /Disallow:\s*\/api/i.test(t)],
    ["points to sitemap.xml", (t) => /Sitemap:\s*https?:\/\/.+\/sitemap\.xml/i.test(t)],
  ]);

  const ogRes = await fetch(`${BASE}/opengraph-image`);
  if (ogRes.status !== 200 || !(ogRes.headers.get("content-type") || "").includes("image/png")) {
    fail(`/opengraph-image failed: HTTP ${ogRes.status} (${ogRes.headers.get("content-type")})`);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  try {
    const page = await context.newPage();

    // 2. Public pages at 1440px & 390px
    await inspectPage(page, "/", {
      width: 1440,
      height: 900,
      label: "home-1440",
      expectedJsonLdTypes: ["Organization"],
    });
    await inspectPage(page, "/", {
      width: 390,
      height: 844,
      label: "home-390",
      expectedJsonLdTypes: ["Organization"],
    });

    // Verify modal "Xem chi tiết" links on homepage
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
    await page.locator("#giai-phap button").filter({ hasText: /Xem chi tiết/i }).first().click();
    await page.waitForTimeout(250);
    const solModalHref = await page
      .locator('[role="dialog"] a[href^="/giai-phap/"]')
      .first()
      .getAttribute("href");
    if (!solModalHref || !solModalHref.startsWith("/giai-phap/")) {
      fail(`Solution modal missing /giai-phap/[slug] link (got ${solModalHref})`);
    }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);

    await page.locator("#du-an article button").first().click();
    await page.waitForTimeout(250);
    const projModalHref = await page
      .locator('[role="dialog"] a[href^="/du-an/"]')
      .first()
      .getAttribute("href");
    if (!projModalHref || !projModalHref.startsWith("/du-an/")) {
      fail(`Project modal missing /du-an/[slug] link (got ${projModalHref})`);
    }
    await page.keyboard.press("Escape");

    // Solution detail page (1440 VI + screenshot, 1440 EN, 390 VI)
    await inspectPage(page, `/giai-phap/${firstSolutionId}`, {
      width: 1440,
      height: 900,
      label: "solution-detail-1440-vi",
      expectedJsonLdTypes: ["Organization", "Service", "BreadcrumbList"],
      screenshotName: "solution-detail-desktop.png",
    });
    await inspectPage(page, `/giai-phap/${firstSolutionId}?lang=en`, {
      width: 1440,
      height: 900,
      label: "solution-detail-1440-en",
      expectedJsonLdTypes: ["Organization", "Service", "BreadcrumbList"],
    });
    await inspectPage(page, `/giai-phap/${firstSolutionId}`, {
      width: 390,
      height: 844,
      label: "solution-detail-390-vi",
      expectedJsonLdTypes: ["Organization", "Service", "BreadcrumbList"],
    });

    // Project detail page (1440 VI + screenshot, 390 VI)
    await inspectPage(page, `/du-an/${firstProjectId}`, {
      width: 1440,
      height: 900,
      label: "project-detail-1440-vi",
      expectedJsonLdTypes: ["Organization", "CreativeWork", "BreadcrumbList"],
      screenshotName: "project-detail-desktop.png",
    });
    await inspectPage(page, `/du-an/${firstProjectId}`, {
      width: 390,
      height: 844,
      label: "project-detail-390-vi",
      expectedJsonLdTypes: ["Organization", "CreativeWork", "BreadcrumbList"],
    });

    // Legal pages (all 3, screenshot on privacy)
    await inspectPage(page, "/chinh-sach-bao-mat", {
      width: 1440,
      height: 900,
      label: "legal-privacy-1440",
      expectedJsonLdTypes: ["Organization", "BreadcrumbList"],
      screenshotName: "legal-privacy-desktop.png",
    });
    await inspectPage(page, "/chinh-sach-bao-mat", {
      width: 390,
      height: 844,
      label: "legal-privacy-390",
      expectedJsonLdTypes: ["Organization", "BreadcrumbList"],
    });
    await inspectPage(page, "/dieu-khoan-su-dung", {
      width: 1440,
      height: 900,
      label: "legal-terms-1440",
      expectedJsonLdTypes: ["Organization", "BreadcrumbList"],
    });
    await inspectPage(page, "/chinh-sach-khieu-nai", {
      width: 1440,
      height: 900,
      label: "legal-complaint-1440",
      expectedJsonLdTypes: ["Organization", "BreadcrumbList"],
    });

    // Verify BCT badge is hidden by default (bctEnabled=false)
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const bctCount = await page.locator('footer a[href*="online.gov.vn"]').count();
    if (bctCount !== 0) {
      fail(`Expected BCT badge hidden by default, found ${bctCount}`);
    }

    // 3. Admin contacts legal section check + screenshot
    const loggedIn = await loginAdmin(page);
    if (loggedIn) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${BASE}/admin/contacts`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const legalSection = page
        .locator("section")
        .filter({ hasText: /Pháp lý & Bộ Công Thương/i })
        .first();
      const visible = await legalSection.isVisible();
      if (!visible) {
        fail("Admin /admin/contacts missing Pháp lý & Bộ Công Thương section");
      }
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        }),
      );
      await page.waitForTimeout(200);
      await page.screenshot({
        path: path.join(OUT, "admin-contacts-legal.png"),
        fullPage: false,
      });
    }

    await page.close();
  } finally {
    await browser.close();
  }

  if (failures.length) {
    console.error(`\n${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("PASS phase3 SEO & BCT QA");
  console.log(`Screenshots → ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
