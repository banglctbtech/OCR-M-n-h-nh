/**
 * Phase 2 funnel smoke test with local mock Javis + Systeme.io servers.
 */
import { createServer } from "node:http";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT =
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/phase2-funnel";
const APP_PORT = 3971;
const MOCK_PORT = 3972;
const BASE = `http://127.0.0.1:${APP_PORT}`;
// Match existing local file-store bootstrap password when present.
const ADMIN_PASS = process.env.QA_ADMIN_PASS || "phase1-cms-qa-pass";

const failures = [];
function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

function startMockServer() {
  const state = {
    javisCalls: 0,
    systemeCreates: 0,
    systemeTags: [],
    contacts: new Map(),
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://127.0.0.1:${MOCK_PORT}`);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString("utf8");
    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      body = {};
    }

    const json = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };

    // Javis OpenAI-compatible
    if (url.pathname === "/v1/chat/completions" && req.method === "POST") {
      state.javisCalls += 1;
      return json(200, {
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary:
                  "FDI electronics plant needs conveyor + AGV scope confirmation before CAPEX.",
                priority: "high",
                customerType: "FDI",
                suggestedSolutions: ["bang-tai", "agv-amr"],
                surveyQuestions: [
                  "Cycle time target?",
                  "Existing PLC brand?",
                ],
              }),
            },
          },
        ],
      });
    }

    // Systeme contacts
    if (url.pathname === "/contacts" && req.method === "POST") {
      state.systemeCreates += 1;
      const email = String(body.email || "").toLowerCase();
      if (state.contacts.has(email)) {
        return json(422, { message: "Contact already exists" });
      }
      const id = String(1000 + state.contacts.size);
      state.contacts.set(email, id);
      return json(201, { id: Number(id) });
    }
    if (url.pathname === "/contacts" && req.method === "GET") {
      const email = (url.searchParams.get("email") || "").toLowerCase();
      const id = state.contacts.get(email);
      return json(200, { items: id ? [{ id: Number(id), email }] : [] });
    }
    if (
      /^\/contacts\/\d+\/tags$/.test(url.pathname) &&
      req.method === "POST"
    ) {
      state.systemeTags.push(body.tagId);
      return json(200, { ok: true });
    }
    if (url.pathname === "/tags" && req.method === "GET") {
      return json(200, {
        items: [
          { id: 11, name: "rfq" },
          { id: 12, name: "lang:vi" },
          { id: 13, name: "lang:en" },
          { id: 14, name: "stage:rfq" },
          { id: 15, name: "solution:bang-tai" },
        ],
      });
    }

    return json(404, { error: "not found", path: url.pathname });
  });

  return new Promise((resolve) => {
    server.listen(MOCK_PORT, "127.0.0.1", () => resolve({ server, state }));
  });
}

async function waitHttp(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 401 || res.status === 307) return;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error(`Server not ready: ${url}`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const { server: mock, state } = await startMockServer();

  const env = {
    ...process.env,
    ADMIN_PASSWORD: ADMIN_PASS,
    SESSION_SECRET: "phase2-session-secret",
    ALLOW_INSECURE_HTTP_COOKIE: "1",
    JAVIS_API_URL: `http://127.0.0.1:${MOCK_PORT}/v1/chat/completions`,
    JAVIS_API_KEY: "test-javis-key",
    JAVIS_MODE: "openai",
    SYSTEME_API_KEY: "test-systeme-key",
    SYSTEME_API_BASE_URL: `http://127.0.0.1:${MOCK_PORT}`,
    SYSTEME_TAG_MAP_JSON: JSON.stringify({
      rfq: 11,
      "lang:vi": 12,
      "lang:en": 13,
      "stage:rfq": 14,
      "solution:bang-tai": 15,
    }),
    PORT: String(APP_PORT),
  };

  const child = spawn(
    "npx",
    ["next", "start", "-p", String(APP_PORT), "-H", "127.0.0.1"],
    { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] },
  );
  let childLog = "";
  child.stdout.on("data", (d) => {
    childLog += d.toString();
  });
  child.stderr.on("data", (d) => {
    childLog += d.toString();
  });

  try {
    await waitHttp(`${BASE}/`);

    const marker = `Phase2QA-${Date.now()}`;
    const submit = await fetch(`${BASE}/api/inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Nguyen Van QA",
        company: marker,
        email: `qa.${Date.now()}@example.com`,
        phone: "0901234567",
        industry: "dien-tu-smt",
        industryId: "dien-tu-smt",
        solution: "bang-tai",
        solutionId: "bang-tai",
        description: "Need conveyor + AGV feasibility for FDI plant",
        lang: "vi",
        utmSource: "qa",
        utmMedium: "script",
        utmCampaign: "phase2",
        referrer: "https://example.com",
        pageUrl: `${BASE}/?utm_source=qa#contact`,
      }),
    });
    const submitJson = await submit.json();
    if (!submit.ok || !submitJson.id) {
      fail(`inquiry submit failed: ${JSON.stringify(submitJson)}`);
    } else {
      console.log("inquiry id", submitJson.id);
    }

    if (state.javisCalls < 1) fail("Javis mock was not called");
    if (state.systemeCreates < 1) fail("Systeme create was not called");

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

    await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
    await page.fill("#username", "admin");
    await page.fill("#password", ADMIN_PASS);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin(?!\/login)/, { timeout: 15000 });

    await page.goto(`${BASE}/admin/leads`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    const body = await page.locator("main").innerText();
    if (!/Leads \/ Phễu|Javis AI|Systeme/i.test(body)) {
      fail("admin leads shell missing");
    }
    if (!body.includes(marker)) fail(`lead company marker missing: ${marker}`);
    if (!/high|Phân tích|Connected|Đã phân tích|Mới/i.test(body)) {
      fail("lead analysis / funnel UI incomplete");
    }

    await page.screenshot({ path: path.join(OUT, "admin-leads-list.png") });

    // Ensure the matching lead card is expanded (default may already be open).
    const leadCard = page.locator("article").filter({ hasText: marker }).first();
    const analyzeBtn = leadCard.getByRole("button", {
      name: /Phân tích lại với Javis AI/i,
    });
    if (!(await analyzeBtn.count())) {
      await leadCard.locator("button").first().click();
      await page.waitForTimeout(400);
    }
    const detail = await leadCard.innerText();
    if (!/Phân tích lại với Javis AI|Đồng bộ Systeme\.io|Cycle time target/i.test(detail)) {
      fail("expanded lead missing Javis/Systeme actions");
    }
    await page.screenshot({ path: path.join(OUT, "admin-leads-detail.png") });

    // Stage update
    const stageSelect = leadCard.locator("select").first();
    if (await stageSelect.count()) {
      await stageSelect.selectOption("contacted");
      await page.waitForTimeout(500);
    }

    // Re-analyze
    if (await analyzeBtn.count()) {
      const before = state.javisCalls;
      await analyzeBtn.click();
      await page.waitForTimeout(1000);
      if (state.javisCalls <= before) fail("re-analyze did not call Javis");
    } else {
      fail("re-analyze button missing");
    }

    // Re-sync
    const resync = leadCard.getByRole("button", {
      name: /Đồng bộ Systeme\.io/i,
    });
    if (await resync.count()) {
      await resync.click();
      await page.waitForTimeout(1000);
    } else {
      fail("resync button missing");
    }

    await browser.close();
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err));
    console.error(childLog.slice(-2000));
  } finally {
    child.kill("SIGTERM");
    mock.close();
  }

  if (failures.length) {
    console.error(`${failures.length} failure(s)`);
    process.exit(1);
  }
  console.log("PASS phase2 funnel QA");
  console.log(`Screenshots → ${OUT}`);
  console.log(
    JSON.stringify(
      {
        javisCalls: state.javisCalls,
        systemeCreates: state.systemeCreates,
        systemeTags: state.systemeTags.length,
      },
      null,
      2,
    ),
  );
}

main();
