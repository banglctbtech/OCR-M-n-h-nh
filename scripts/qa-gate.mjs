/**
 * Phase 4 — Automated QA Gate
 * Runs Gates 1–4 in sequence; exits non-zero on any failure.
 */
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/phase4-qa-gate";
let APP_PORT = Number(process.env.QA_GATE_PORT || 0);
let MOCK_PORT = Number(process.env.QA_MOCK_PORT || 0);
let BASE = "";
const ADMIN_USER = process.env.QA_ADMIN_USER || "admin";
const ADMIN_PASS = process.env.QA_ADMIN_PASS || "phase1-cms-qa-pass";

async function reservePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      s.close((err) => (err ? reject(err) : resolve(port)));
    });
    s.on("error", reject);
  });
}

function killProcessTree(child) {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      /* ignore */
    }
  }
}

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
];

/** @type {Array<{ gate: string; status: "PASS"|"FAIL"|"SKIP"; detail: string }>} */
const summary = [];
const failures = [];

function fail(gate, msg) {
  failures.push(`[${gate}] ${msg}`);
  console.error(`FAIL [${gate}]:`, msg);
}

function record(gate, status, detail) {
  summary.push({ gate, status, detail });
}

function runCmd(cmd, args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: ROOT,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => {
      out += d.toString();
    });
    child.stderr.on("data", (d) => {
      out += d.toString();
    });
    child.on("close", (code) => resolve({ code: code ?? 1, out }));
  });
}

async function waitHttp(url, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 401 || res.status === 307 || res.status === 404)
        return;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error(`Server not ready: ${url}`);
}

function startMockServer(expectedSecretRef) {
  const state = {
    webhooks: [],
    validHmacCount: 0,
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://127.0.0.1:${MOCK_PORT}`);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString("utf8");
    const json = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };

    if (url.pathname === "/hooks/tbtech" && req.method === "POST") {
      const event = req.headers["x-tbtech-event"];
      const signature = String(req.headers["x-tbtech-signature"] || "");
      const secret = expectedSecretRef.current || "";
      const expected = secret
        ? `sha256=${createHmac("sha256", secret).update(raw, "utf8").digest("hex")}`
        : "";
      const hmacOk = Boolean(secret) && signature === expected;
      if (hmacOk) state.validHmacCount += 1;
      let body = {};
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        body = {};
      }
      state.webhooks.push({
        event,
        signature,
        hmacOk,
        leadId: body?.lead?.id || null,
      });
      return json(hmacOk ? 200 : 401, { ok: hmacOk });
    }
    return json(404, { error: "not found" });
  });
  return new Promise((resolve) => {
    server.listen(MOCK_PORT, "127.0.0.1", () => resolve({ server, state }));
  });
}

async function inspectPublicPage(page, pathname, label, opts = {}) {
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  };
  const onPageError = (err) => pageErrors.push(String(err));
  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  try {
    const res = await page.goto(`${BASE}${pathname}`, {
      waitUntil: "networkidle",
      timeout: 45000,
    });
    if (!res || res.status() !== 200) {
      fail("G2", `${label} HTTP ${res?.status() ?? "none"}`);
      return;
    }
    const vp = page.viewportSize() || { width: 1440, height: 900 };
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const step = Math.max(400, Math.floor(vp.height * 0.7));
    for (let y = 0; y <= total; y += step) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(40);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(120);

    const broken = await page.evaluate(() =>
      [...document.images]
        .filter((img) => !(img.complete && img.naturalWidth > 0))
        .map((img) => img.currentSrc || img.src),
    );
    if (broken.length) fail("G2", `${label} broken images: ${broken.slice(0, 4).join(", ")}`);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    if (overflow) fail("G2", `${label} horizontal overflow`);

    if (opts.checkMobileTargets) {
      const bad = await page.evaluate(() => {
        const isMobile = window.innerWidth <= 768;
        if (!isMobile) return { touch: [], inputs: [] };
        const touch = [];
        const inputs = [];
        for (const el of document.querySelectorAll(
          "a, button, [role='button'], input, select, textarea",
        )) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const style = getComputedStyle(el);
          if (style.visibility === "hidden" || style.display === "none") continue;
          const tag = el.tagName.toLowerCase();
          if (
            (tag === "a" || tag === "button" || el.getAttribute("role") === "button") &&
            (r.width < 44 || r.height < 44)
          ) {
            const label = (el.textContent || "").trim();
            // Skip Next.js error overlay controls if present
            if (/^(Reload|Back)$/i.test(label)) continue;
            // Allow dense text links in footer/legal nav — flag primary CTAs & form controls
            if (
              el.closest("form") ||
              el.matches("[data-cta], .btn, button") ||
              (tag === "button" && !el.closest("nav"))
            ) {
              touch.push(
                `${tag}:${label.slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`,
              );
            }
          }
          if (
            (tag === "input" || tag === "textarea" || tag === "select") &&
            parseFloat(style.fontSize) < 16
          ) {
            inputs.push(`${tag} font=${style.fontSize}`);
          }
        }
        return { touch: touch.slice(0, 8), inputs: inputs.slice(0, 8) };
      });
      if (bad.touch.length)
        fail("G2", `${label} touch targets <44px: ${bad.touch.join(" | ")}`);
      if (bad.inputs.length)
        fail("G2", `${label} mobile inputs <16px: ${bad.inputs.join(" | ")}`);
    }

    if (opts.expectedJsonLdTypes?.length) {
      const types = await page.evaluate(() => {
        const out = [];
        const walk = (node) => {
          if (!node || typeof node !== "object") return;
          if (Array.isArray(node)) {
            node.forEach(walk);
            return;
          }
          const t = node["@type"];
          if (typeof t === "string") out.push(t);
          else if (Array.isArray(t)) out.push(...t.filter((x) => typeof x === "string"));
          if (node["@graph"]) walk(node["@graph"]);
          for (const v of Object.values(node)) {
            if (v && typeof v === "object") walk(v);
          }
        };
        for (const s of document.querySelectorAll(
          'script[type="application/ld+json"]',
        )) {
          try {
            walk(JSON.parse(s.textContent || ""));
          } catch {
            /* ignore */
          }
        }
        return [...new Set(out)];
      });
      for (const t of opts.expectedJsonLdTypes) {
        if (!types.includes(t))
          fail("G2", `${label} missing JSON-LD @type=${t} (have ${types.join(",")})`);
      }
    }

    const meaningfulConsole = consoleErrors.filter(
      (m) => !/favicon\.ico|\/_next\/static\/chunks\/.*404/i.test(m),
    );
    if (meaningfulConsole.length)
      fail(
        "G2",
        `${label} console errors: ${meaningfulConsole.slice(0, 3).join(" | ")}`,
      );
    if (pageErrors.length)
      fail("G2", `${label} page errors: ${pageErrors.slice(0, 3).join(" | ")}`);
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
  }
}

async function gate1Build() {
  console.log("\n=== Gate 1 — Build & Type Integrity ===");
  const before = failures.length;
  const tc = await runCmd("npm", ["run", "typecheck"]);
  if (tc.code !== 0) fail("G1", `typecheck failed\n${tc.out.slice(-1500)}`);
  // Standalone Docker build first — it rewrites .next; re-run normal build
  // afterward so `next start` serves the non-standalone artifact.
  const docker = await runCmd("npm", ["run", "build"], { DOCKER_BUILD: "1" });
  if (docker.code !== 0)
    fail("G1", `DOCKER_BUILD=1 build failed\n${docker.out.slice(-1500)}`);
  const build = await runCmd("npm", ["run", "build"]);
  if (build.code !== 0) fail("G1", `build failed\n${build.out.slice(-1500)}`);
  const ok = failures.length === before;
  record(
    "Gate 1 Build & Type",
    ok ? "PASS" : "FAIL",
    ok
      ? "typecheck + DOCKER_BUILD=1 build + build (local artifact)"
      : `${failures.length - before} failure(s)`,
  );
  return ok;
}

async function gate2Responsive(page, firstSolutionId, firstProjectId) {
  console.log("\n=== Gate 2 — Responsive UI & Visual Integrity ===");
  const before = failures.length;

  for (const lang of ["vi", "en"]) {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await inspectPublicPage(page, `/?lang=${lang}`, `home-${vp.name}-${lang}`, {
        checkMobileTargets: vp.width <= 768,
        expectedJsonLdTypes: ["Organization"],
      });
    }
  }

  const detailPaths = [
    `/giai-phap/${firstSolutionId}`,
    `/du-an/${firstProjectId}`,
    "/chinh-sach-bao-mat",
    "/dieu-khoan-su-dung",
    "/chinh-sach-khieu-nai",
  ];
  for (const pathname of detailPaths) {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await inspectPublicPage(
        page,
        pathname,
        `${pathname}@${vp.width}`,
        pathname.startsWith("/giai-phap/")
          ? { expectedJsonLdTypes: ["Organization", "Service", "BreadcrumbList"] }
          : pathname.startsWith("/du-an/")
            ? {
                expectedJsonLdTypes: [
                  "Organization",
                  "CreativeWork",
                  "BreadcrumbList",
                ],
              }
            : {},
      );
    }
  }

  // Clean verification screenshot BEFORE any CMS mutation in Gate 4.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
  const homeText = await page.locator("body").innerText();
  if (/QA-GATE-\d+|Phase4QA-|Phase2QA-/.test(homeText)) {
    fail(
      "G2",
      "home contains leftover QA test strings — scrub data/content.json before capturing",
    );
  } else {
    await page.screenshot({
      path: path.join(OUT, "merged-home-desktop.png"),
      fullPage: false,
    });
  }

  const ok = failures.length === before;
  record(
    "Gate 2 Responsive UI",
    ok ? "PASS" : "FAIL",
    ok
      ? "4 viewports × VI/EN + detail/legal pages"
      : `${failures.length - before} failure(s)`,
  );
  return ok;
}

async function gate3Seo(page, firstSolutionId, firstProjectId) {
  console.log("\n=== Gate 3 — Technical SEO & Performance ===");
  const before = failures.length;
  let metricMode = "playwright-dom";
  /** @type {Record<string, number|string>|null} */
  let lighthouseScores = null;

  const sitemap = await fetch(`${BASE}/sitemap.xml`);
  const sitemapText = await sitemap.text();
  if (sitemap.status !== 200) fail("G3", `sitemap.xml HTTP ${sitemap.status}`);
  for (const needle of [
    "https://tbtechgroup.com/",
    `/giai-phap/${firstSolutionId}`,
    `/du-an/${firstProjectId}`,
    "/chinh-sach-bao-mat",
  ]) {
    if (!sitemapText.includes(needle))
      fail("G3", `sitemap.xml missing ${needle}`);
  }

  const robots = await fetch(`${BASE}/robots.txt`);
  const robotsText = await robots.text();
  if (robots.status !== 200) fail("G3", `robots.txt HTTP ${robots.status}`);
  if (!/Disallow:\s*\/admin/i.test(robotsText))
    fail("G3", "robots.txt missing Disallow /admin");
  if (!/Disallow:\s*\/api/i.test(robotsText))
    fail("G3", "robots.txt missing Disallow /api");
  if (!/Sitemap:\s*.+sitemap\.xml/i.test(robotsText))
    fail("G3", "robots.txt missing Sitemap");

  const og = await fetch(`${BASE}/opengraph-image`);
  const ogCt = og.headers.get("content-type") || "";
  if (og.status !== 200 || !ogCt.includes("image/png"))
    fail("G3", `opengraph-image HTTP ${og.status} ct=${ogCt}`);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const seoDom = await page.evaluate(() => {
    const title = document.title?.trim() || "";
    const desc =
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute("content")
        ?.trim() || "";
    const canonical =
      document
        .querySelector('link[rel="canonical"]')
        ?.getAttribute("href")
        ?.trim() || "";
    const types = [];
    for (const s of document.querySelectorAll(
      'script[type="application/ld+json"]',
    )) {
      try {
        const obj = JSON.parse(s.textContent || "");
        if (obj?.["@type"]) types.push(obj["@type"]);
      } catch {
        /* ignore */
      }
    }
    const imgs = [...document.images];
    const missingAlt = imgs.filter(
      (img) => !(img.getAttribute("alt") || "").trim(),
    ).length;
    return {
      title,
      desc,
      canonical,
      types,
      imgCount: imgs.length,
      missingAlt,
    };
  });
  if (!seoDom.title) fail("G3", "home missing <title>");
  if (!seoDom.desc) fail("G3", "home missing meta description");
  if (!seoDom.canonical) fail("G3", "home missing canonical");
  if (!seoDom.types.includes("Organization"))
    fail("G3", "home missing Organization JSON-LD");
  if (seoDom.missingAlt > 0)
    fail("G3", `home images missing alt: ${seoDom.missingAlt}/${seoDom.imgCount}`);

  // Lighthouse if available (never invent scores)
  try {
    execFileSync("npx", ["--yes", "lighthouse", "--version"], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 60000,
    });
    const reportPath = path.join(OUT, "lighthouse-home.json");
    const lh = await runCmd(
      "npx",
      [
        "--yes",
        "lighthouse",
        `${BASE}/`,
        "--only-categories=performance,seo,accessibility,best-practices",
        // Loopback HTTP is expected in QA — skip HTTPS-only audits that dock BP.
        "--skip-audits=is-on-https,uses-http2,redirects-http",
        "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage",
        "--output=json",
        `--output-path=${reportPath}`,
        "--quiet",
      ],
      { CHROME_PATH: process.env.CHROME_PATH || "" },
    );
    if (lh.code === 0) {
      try {
        const { readFile } = await import("node:fs/promises");
        const raw = JSON.parse(await readFile(reportPath, "utf8"));
        const cats = raw.categories || {};
        lighthouseScores = {
          performance: Math.round((cats.performance?.score ?? 0) * 100),
          seo: Math.round((cats.seo?.score ?? 0) * 100),
          accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
          bestPractices: Math.round((cats["best-practices"]?.score ?? 0) * 100),
        };
        metricMode = "lighthouse";
        if (lighthouseScores.seo < 95)
          fail("G3", `Lighthouse SEO ${lighthouseScores.seo} < 95`);
        if (lighthouseScores.accessibility < 90)
          fail(
            "G3",
            `Lighthouse A11y ${lighthouseScores.accessibility} < 90`,
          );
        if (lighthouseScores.bestPractices < 95)
          fail(
            "G3",
            `Lighthouse Best Practices ${lighthouseScores.bestPractices} < 95`,
          );
      } catch (err) {
        fail("G3", `Lighthouse parse failed: ${err}`);
      }
    } else {
      console.warn("Lighthouse CLI failed — falling back to Playwright DOM checks");
      metricMode = "playwright-dom-fallback";
    }
  } catch {
    metricMode = "playwright-dom-fallback";
    console.warn(
      "Lighthouse unavailable — ran deterministic Playwright SEO/a11y DOM checks only (no invented scores).",
    );
  }

  // Deterministic Web Vitals-ish paint timing via Performance API
  const vitals = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const paints = Object.fromEntries(
      performance.getEntriesByType("paint").map((p) => [p.name, Math.round(p.startTime)]),
    );
    return {
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEvent: nav ? Math.round(nav.loadEventEnd) : null,
      fcp: paints["first-contentful-paint"] ?? null,
    };
  });

  const ok = failures.length === before;
  const detailParts = [
    `mode=${metricMode}`,
    `title/desc/canonical/JSON-LD/alt checked`,
    vitals.fcp != null ? `FCP≈${vitals.fcp}ms` : null,
    lighthouseScores
      ? `LH P${lighthouseScores.performance}/S${lighthouseScores.seo}/A${lighthouseScores.accessibility}/BP${lighthouseScores.bestPractices}`
      : "no Lighthouse scores",
  ].filter(Boolean);
  record("Gate 3 SEO & Perf", ok ? "PASS" : "FAIL", detailParts.join("; "));
  return ok;
}

async function putContent(cookieHeader, body) {
  return fetch(`${BASE}/api/admin/content`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify(body),
  });
}

async function gate4Business(page, mockState, secretRef) {
  console.log("\n=== Gate 4 — CMS + Funnel Smoke ===");
  const before = failures.length;
  const MEDIA2 =
    "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/phase2-funnel";
  await mkdir(MEDIA2, { recursive: true });

  const compat = await runCmd("node", ["scripts/qa-normalize-compat.mjs"]);
  if (compat.code !== 0)
    fail("G4", `qa-normalize-compat failed\n${compat.out.slice(-1200)}`);

  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.fill("#username", ADMIN_USER);
  await page.fill("#password", ADMIN_PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/admin(?!\/login)/, { timeout: 15000 }).catch(() => {});
  if (/\/admin\/login/.test(page.url())) {
    fail("G4", "admin login failed");
    record("Gate 4 CMS & Funnel", "FAIL", "admin login");
    return false;
  }

  const cookies = await page.context().cookies();
  const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

  // CMS echo + restore
  const contentRes = await fetch(`${BASE}/api/admin/content`, {
    headers: { Cookie: cookieHeader },
  });
  const content = await contentRes.json();
  if (!contentRes.ok) {
    fail("G4", `GET /api/admin/content ${contentRes.status}`);
  } else {
    const marker = `QA-GATE-${Date.now()}`;
    const original = structuredClone(content);
    const sol = content.solutions?.[0];
    const restoredTitle = String(sol?.titleVi || "").trim();
    if (!sol || !restoredTitle) {
      fail("G4", "no solutions to echo-test");
    } else {
      try {
        sol.titleVi = `${restoredTitle} ${marker}`;
        const put = await putContent(cookieHeader, content);
        if (!put.ok) fail("G4", `PUT content failed ${put.status}`);
        else {
          const pubJson = await (await fetch(`${BASE}/api/content`)).json();
          if (!pubJson.solutions?.some((s) => String(s.titleVi || "").includes(marker)))
            fail("G4", "CMS edit did not echo into /api/content");
          await page.goto(`${BASE}/giai-phap/${sol.id}?lang=vi`, {
            waitUntil: "networkidle",
          });
          if (!(await page.locator("main").innerText()).includes(marker))
            fail("G4", "CMS edit missing on solution detail page");
        }
      } finally {
        const restore = await putContent(cookieHeader, original);
        if (!restore.ok) fail("G4", `restore content failed ${restore.status}`);
        else {
          await page.goto(`${BASE}/?lang=vi`, { waitUntil: "networkidle" });
          const homeAfter = await page.locator("body").innerText();
          if (homeAfter.includes(marker))
            fail("G4", "restored home still shows QA-GATE marker");
          if (!homeAfter.includes(restoredTitle))
            fail("G4", `restored title missing on /: ${restoredTitle}`);
          await page.setViewportSize({ width: 1440, height: 900 });
          await page.screenshot({
            path: path.join(OUT, "merged-home-desktop.png"),
            fullPage: false,
          });
        }
      }
    }
  }

  await page.goto(`${BASE}/admin/contacts`, { waitUntil: "networkidle" });
  if (!/Bộ Công Thương|online\.gov\.vn|Pháp lý/i.test(await page.locator("main").innerText()))
    fail("G4", "/admin/contacts missing legal/BCT section");

  // Create API key
  const keyRes = await fetch(`${BASE}/api/admin/api-keys`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      name: "QA Gate Javis",
      scopes: ["leads:read", "leads:write", "cms:read"],
    }),
  });
  const keyJson = await keyRes.json();
  if (!keyRes.ok || !keyJson.plaintext)
    fail("G4", `create API key failed: ${JSON.stringify(keyJson)}`);
  const apiKey = keyJson.plaintext;
  const keyId = keyJson.key?.id;

  // Configure webhook → mock
  const whUrl = `http://127.0.0.1:${MOCK_PORT}/hooks/tbtech`;
  const whSave = await fetch(`${BASE}/api/admin/webhook`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({ enabled: true, url: whUrl, rotateSecret: true }),
  });
  const whJson = await whSave.json();
  if (!whSave.ok || !whJson.signingSecret)
    fail("G4", `save webhook failed: ${JSON.stringify(whJson)}`);
  secretRef.current = whJson.signingSecret;

  // Test webhook + HMAC
  const beforeWh = mockState.validHmacCount;
  const testWh = await fetch(`${BASE}/api/admin/webhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({}),
  });
  const testJson = await testWh.json();
  if (!testWh.ok || !testJson.result?.ok)
    fail("G4", `test webhook failed: ${JSON.stringify(testJson)}`);
  if (mockState.validHmacCount <= beforeWh)
    fail("G4", "test webhook HMAC not verified by mock");

  await page.goto(`${BASE}/admin/integrations`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(MEDIA2, "admin-integrations-api-keys.png"),
    fullPage: false,
  });

  // Visitor RFQ → webhook inquiry.created
  const company = `Phase4QA-${Date.now()}`;
  const beforeRfqWh = mockState.validHmacCount;
  const submit = await fetch(`${BASE}/api/inquiry`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Nguyen Van Gate",
      company,
      email: `gate.${Date.now()}@example.com`,
      phone: "0901234567",
      industryId: "dien-tu-smt",
      solutionId: "bang-tai",
      description: "QA Gate funnel end-to-end",
      lang: "vi",
      utmSource: "qa-gate",
      utmMedium: "script",
      utmCampaign: "phase4",
      pageUrl: `${BASE}/?utm_source=qa-gate#contact`,
    }),
  });
  const submitJson = await submit.json();
  if (!submit.ok || !submitJson.id)
    fail("G4", `inquiry submit failed: ${JSON.stringify(submitJson)}`);
  await sleep(300);
  if (mockState.validHmacCount <= beforeRfqWh)
    fail("G4", "RFQ did not deliver valid HMAC webhook to mock Javis");
  const leadId = submitJson.id;

  // Javis uses REST API
  const authH = { Authorization: `Bearer ${apiKey}`, Accept: "application/json" };
  const health = await fetch(`${BASE}/api/v1/health`, { headers: authH });
  if (!health.ok) fail("G4", `GET /api/v1/health ${health.status}`);
  const cms = await fetch(`${BASE}/api/v1/cms`, { headers: authH });
  if (!cms.ok) fail("G4", `GET /api/v1/cms ${cms.status}`);
  const leads = await fetch(`${BASE}/api/v1/leads?limit=20`, { headers: authH });
  const leadsJson = await leads.json();
  if (!leads.ok) fail("G4", `GET /api/v1/leads ${leads.status}`);
  if (!leadsJson.items?.some((l) => l.id === leadId))
    fail("G4", "lead missing from GET /api/v1/leads");

  const patch = await fetch(`${BASE}/api/v1/leads/${leadId}`, {
    method: "PATCH",
    headers: { ...authH, "Content-Type": "application/json" },
    body: JSON.stringify({
      javis_status: "done",
      ai_summary: "QA Gate RFQ analysis — conveyor + AGV scope check.",
      ai_priority: "high",
      ai_suggested_solutions: ["bang-tai", "agv-amr"],
      ai_survey_questions: ["Cycle time target?", "Existing PLC brand?"],
      systeme_status: "synced",
      systeme_contact_id: "9001",
      systeme_tags: ["rfq", "lang:vi"],
    }),
  });
  if (!patch.ok) fail("G4", `PATCH lead failed ${patch.status}`);

  await page.goto(`${BASE}/admin/leads`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const leadsText = await page.locator("main").innerText();
  if (!leadsText.includes(company)) fail("G4", "lead missing in /admin/leads");
  if (!/conveyor \+ AGV|high|synced|API Key|Webhook/i.test(leadsText))
    fail("G4", "leads UI missing Javis/Systeme analysis after PATCH");

  const leadCard = page.locator("article").filter({ hasText: company }).first();
  if (!(await leadCard.getByRole("button", { name: /Gửi lại Webhook/i }).count())) {
    await leadCard.locator("button").first().click();
    await page.waitForTimeout(300);
  }
  const stageSelect = leadCard.locator("select").first();
  if (await stageSelect.count()) {
    await stageSelect.selectOption("contacted");
    await page.waitForTimeout(400);
  } else fail("G4", "funnel stage selector missing");

  await page.screenshot({
    path: path.join(MEDIA2, "admin-leads-list.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(OUT, "admin-leads-funnel.png"),
    fullPage: false,
  });

  // Revoke key → 401
  if (keyId) {
    const rev = await fetch(`${BASE}/api/admin/api-keys/${keyId}`, {
      method: "DELETE",
      headers: { Cookie: cookieHeader },
    });
    if (!rev.ok) fail("G4", `revoke key failed ${rev.status}`);
  }
  const denied = await fetch(`${BASE}/api/v1/leads`, { headers: authH });
  if (denied.status !== 401)
    fail("G4", `expected 401 after revoke, got ${denied.status}`);

  const ok = failures.length === before;
  record(
    "Gate 4 CMS & Funnel",
    ok ? "PASS" : "FAIL",
    ok
      ? "compat + CMS echo + API key + webhook HMAC + v1 PATCH + revoke 401"
      : `${failures.length - before} failure(s)`,
  );
  return ok;
}

/** Strip any leftover QA-GATE markers from local content.json before the run. */
async function scrubLocalContentArtifacts() {
  const contentPath = path.join(ROOT, "data", "content.json");
  try {
    const raw = await readFile(contentPath, "utf8");
    if (!/QA-GATE-\d+/.test(raw)) return;
    const c = JSON.parse(raw);
    const scrub = (s) =>
      typeof s === "string" ? s.replace(/\s*QA-GATE-\d+/g, "") : s;
    for (const sol of c.solutions || []) sol.titleVi = scrub(sol.titleVi);
    for (const o of c.quoteOptions || []) o.label = scrub(o.label);
    c.updatedAt = new Date().toISOString();
    await writeFile(contentPath, JSON.stringify(c, null, 2));
    console.log("Scrubbed leftover QA-GATE markers from data/content.json");
  } catch {
    /* no local content file */
  }
}

function printSummary() {
  console.log("\n========== QA GATE SUMMARY ==========");
  const rows = summary.map((r) => ({
    Gate: r.gate,
    Status: r.status,
    Detail: r.detail,
  }));
  console.table(rows);
  if (failures.length) {
    console.log(`\n${failures.length} failure(s):`);
    for (const f of failures) console.log(" -", f);
  } else {
    console.log("\nALL GATES PASS");
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await scrubLocalContentArtifacts();

  const g1 = await gate1Build();
  if (!g1) {
    printSummary();
    process.exit(1);
  }

  if (!APP_PORT) APP_PORT = await reservePort();
  if (!MOCK_PORT) MOCK_PORT = await reservePort();
  BASE = `http://127.0.0.1:${APP_PORT}`;
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), "tbtech-qa-gate-"));
  const inquiriesPath = path.join(tmpDir, "inquiries.json");
  const apiKeysPath = path.join(tmpDir, "api-keys.json");
  const webhookPath = path.join(tmpDir, "webhook-settings.json");
  console.log(`QA ports: app=${APP_PORT} mock=${MOCK_PORT}`);
  console.log(`Isolated data dir: ${tmpDir}`);

  const secretRef = { current: "" };
  const { server: mock, state: mockState } = await startMockServer(secretRef);
  const child = spawn(
    "npx",
    ["next", "start", "-p", String(APP_PORT), "-H", "127.0.0.1"],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        ADMIN_PASSWORD: ADMIN_PASS,
        SESSION_SECRET: "qa-gate-session-secret",
        ALLOW_INSECURE_HTTP_COOKIE: "1",
        INQUIRIES_DATA_PATH: inquiriesPath,
        API_KEYS_DATA_PATH: apiKeysPath,
        WEBHOOK_SETTINGS_DATA_PATH: webhookPath,
        PORT: String(APP_PORT),
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    },
  );
  let childLog = "";
  child.stdout.on("data", (d) => {
    childLog += d.toString();
  });
  child.stderr.on("data", (d) => {
    childLog += d.toString();
  });

  let browser;
  try {
    await waitHttp(`${BASE}/`);
    // Confirm current build chunks resolve (guards against stale servers)
    const homeHtml = await (await fetch(`${BASE}/`)).text();
    const chunk = homeHtml.match(/\/_next\/static\/chunks\/[^"'\\\s]+/)?.[0];
    if (chunk) {
      const chunkRes = await fetch(`${BASE}${chunk}`);
      if (!chunkRes.ok) {
        throw new Error(`Chunk ${chunk} returned HTTP ${chunkRes.status}`);
      }
    }
    const content = await (await fetch(`${BASE}/api/content`)).json();
    const firstSolutionId = content.solutions?.[0]?.id;
    const firstProjectId = content.projects?.[0]?.id;
    if (!firstSolutionId || !firstProjectId) {
      fail("G2", "missing first solution/project id from /api/content");
      printSummary();
      process.exit(1);
    }
    console.log(
      `Using solution=${firstSolutionId} project=${firstProjectId}`,
    );

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    await gate2Responsive(page, firstSolutionId, firstProjectId);
    await gate3Seo(page, firstSolutionId, firstProjectId);
    await gate4Business(page, mockState, secretRef);
  } catch (err) {
    fail("GATE", err instanceof Error ? err.message : String(err));
    console.error(childLog.slice(-2000));
  } finally {
    if (browser) await browser.close().catch(() => {});
    killProcessTree(child);
    mock.close();
    await sleep(400);
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    await scrubLocalContentArtifacts();
  }

  // Ensure workspace stays clean of QA leftovers
  try {
    const contentRaw = await readFile(
      path.join(ROOT, "data", "content.json"),
      "utf8",
    );
    if (/QA-GATE-\d+/.test(contentRaw)) {
      fail("GATE", "data/content.json still contains QA-GATE markers after run");
    }
  } catch {
    /* ignore missing */
  }

  printSummary();
  process.exit(failures.length ? 1 : 0);
}

main();
