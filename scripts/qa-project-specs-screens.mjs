/**
 * Temporary sample specs + indicative price → screenshots → restore clean.
 * Expects a running Next server (QA_GATE_PORT / BASE) or starts one after build.
 *
 * Outputs:
 *   /cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/project-specs/
 *     admin-projects-specs.png
 *     project-detail-specs.png
 */
import { createServer } from "node:http";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA = path.join(
  "/cursor/stores/bc-ee406989-fed7-45bd-8d24-749077c49ec4/media/project-specs",
);
const ADMIN_USER = process.env.QA_ADMIN_USER || "admin";
const ADMIN_PASS = process.env.QA_ADMIN_PASS || "phase1-cms-qa-pass";

const SAMPLE_SPECS = [
  { label: "Chu kỳ mục tiêu", value: "18–22 giây / kiện" },
  { label: "Tải trọng pallet", value: "Đến 1.500 kg" },
  { label: "Phạm vi bàn giao", value: "Cơ · điện · PLC · commissioning" },
  { label: "Không gian lắp đặt", value: "~3,2 × 2,4 m (cell)" },
];
const SAMPLE_PRICE = "450–680 triệu VNĐ (tùy cấu hình)";

let APP_PORT = Number(process.env.QA_GATE_PORT || 0);
let BASE = process.env.QA_BASE || "";
let ownedServer = null;

async function reservePort() {
  return new Promise((resolve) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

async function waitReady(url, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404 || res.status === 307) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server not ready: ${url}`);
}

async function ensureServer() {
  if (!BASE) {
    if (!APP_PORT) APP_PORT = await reservePort();
    BASE = `http://127.0.0.1:${APP_PORT}`;
    ownedServer = spawn(
      "npx",
      ["next", "start", "-p", String(APP_PORT), "-H", "127.0.0.1"],
      {
        cwd: ROOT,
        env: {
          ...process.env,
          PORT: String(APP_PORT),
          ADMIN_PASSWORD: ADMIN_PASS,
          SESSION_SECRET:
            process.env.SESSION_SECRET || "qa-project-specs-session-secret",
          ALLOW_INSECURE_HTTP_COOKIE: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    await waitReady(`${BASE}/`);
  } else {
    await waitReady(`${BASE}/`);
  }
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

async function main() {
  await mkdir(MEDIA, { recursive: true });
  await ensureServer();

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
    await page.fill("#username", ADMIN_USER);
    await page.fill("#password", ADMIN_PASS);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin(?!\/login)/, { timeout: 15000 }).catch(() => {});
    if (/\/admin\/login/.test(page.url())) {
      throw new Error("admin login failed");
    }

    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

    const contentRes = await fetch(`${BASE}/api/admin/content`, {
      headers: { Cookie: cookieHeader },
    });
    if (!contentRes.ok) throw new Error(`GET content ${contentRes.status}`);
    const content = await contentRes.json();
    const original = structuredClone(content);

    const project =
      content.projects?.find((p) => p.id === "wrap-tbmqm") ||
      content.projects?.[0];
    if (!project) throw new Error("no projects available");

    try {
      project.specs = SAMPLE_SPECS.map((s) => ({ ...s }));
      project.referencePrice = SAMPLE_PRICE;
      project.referencePriceEn = "";

      const put = await putContent(cookieHeader, content);
      const putText = await put.text();
      if (!put.ok) throw new Error(`PUT content ${put.status}: ${putText.slice(0, 400)}`);

      const pubCheck = await (await fetch(`${BASE}/api/content`)).json();
      const pubProject = pubCheck.projects?.find((p) => p.id === project.id);
      if (!(pubProject?.specs?.length > 0)) {
        throw new Error(
          `PUT did not echo specs into /api/content: ${JSON.stringify(pubProject?.specs)}`,
        );
      }
      if ((pubProject.referencePrice || "").trim() !== SAMPLE_PRICE) {
        throw new Error(
          `PUT did not echo referencePrice: ${pubProject.referencePrice}`,
        );
      }

      // Admin projects UI with specs repeater visible
      await page.goto(`${BASE}/admin/projects`, { waitUntil: "networkidle" });
      const search = page.getByPlaceholder("Tìm theo tên / mô tả / giải pháp…");
      if (await search.count()) {
        await search.fill(project.name);
        await page.waitForTimeout(300);
      }
      const cardToggle = page
        .locator("button[aria-expanded]")
        .filter({ hasText: project.name })
        .first();
      if (await cardToggle.count()) {
        const expanded = await cardToggle.getAttribute("aria-expanded");
        if (expanded !== "true") {
          await cardToggle.click();
          await page.waitForTimeout(350);
        }
      }
      const specsLabel = page.getByText("Thông số kỹ thuật (tùy chọn)").first();
      await specsLabel.waitFor({ timeout: 10000 });
      const priceLabel = page
        .getByText("Mức đầu tư tham khảo (tùy chọn)")
        .first();
      await priceLabel.waitFor({ timeout: 10000 });
      await page.evaluate(() => {
        const el = Array.from(document.querySelectorAll("label")).find((n) =>
          /Thông số kỹ thuật \(tùy chọn\)/.test(n.textContent || ""),
        );
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
      });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(MEDIA, "admin-projects-specs.png"),
        fullPage: false,
      });

      // Public project detail with specs table + indicative price
      await page.goto(`${BASE}/du-an/${project.id}?lang=vi`, {
        waitUntil: "networkidle",
      });
      // CSS `uppercase` makes innerText ALL CAPS — match case-insensitively.
      await page.getByText(/thông số kỹ thuật/i).first().waitFor({ timeout: 15000 });
      await page.getByText(SAMPLE_PRICE).first().waitFor({ timeout: 10000 });
      const publicSpecs = page.getByText(/thông số kỹ thuật/i).first();
      await publicSpecs.scrollIntoViewIfNeeded();
      // Keep the table + indicative price callout in the viewport (heading
      // alone often lands at the bottom edge of a 900px frame).
      await page.evaluate(() => {
        const heading = Array.from(document.querySelectorAll("h3, p, h2")).find(
          (el) => /thông số kỹ thuật/i.test(el.textContent || ""),
        );
        if (!heading) return;
        const top =
          heading.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
      });
      await page.waitForTimeout(350);
      const bodyText = await page.locator("main").innerText();
      const bodyNorm = bodyText.toLocaleLowerCase("vi");
      if (!bodyNorm.includes("thông số kỹ thuật")) {
        throw new Error(
          `public specs heading missing; main snippet: ${bodyText.slice(0, 500)}`,
        );
      }
      if (!bodyText.includes(SAMPLE_PRICE)) {
        throw new Error("public reference price missing");
      }
      if (
        !bodyNorm.includes(
          "chỉ mang tính tham khảo tùy cấu hình, vật liệu và khảo sát thực tế.",
        )
      ) {
        throw new Error("public disclaimer missing");
      }
      // Assert at least one sample label is painted in the frame
      const labelVisible = await page
        .getByText("Chu kỳ mục tiêu", { exact: false })
        .first()
        .isVisible();
      if (!labelVisible) throw new Error("spec label not visible in viewport");
      await page.screenshot({
        path: path.join(MEDIA, "project-detail-specs.png"),
        fullPage: false,
      });

      // Confirm empty projects still hide blocks (spot-check another id without sample)
      const cleanOther =
        content.projects.find((p) => p.id !== project.id) || null;
      if (cleanOther) {
        // Ensure other project was not mutated
        const other = original.projects.find((p) => p.id === cleanOther.id);
        const specsLen = (other?.specs ?? []).length;
        const price = (other?.referencePrice ?? "").trim();
        if (specsLen > 0 || price) {
          // Original already had data — skip empty check
        } else {
          await page.goto(`${BASE}/du-an/${cleanOther.id}?lang=vi`, {
            waitUntil: "networkidle",
          });
          const otherText = await page.locator("main").innerText();
          if (otherText.includes("Mức đầu tư tham khảo")) {
            throw new Error("empty project still shows reference price");
          }
        }
      }
    } finally {
      const restore = await putContent(cookieHeader, original);
      if (!restore.ok) {
        throw new Error(`restore failed ${restore.status}`);
      }
      // Verify restore scrubbed sample price from content API
      const after = await (await fetch(`${BASE}/api/content`)).json();
      const restored = after.projects?.find((p) => p.id === project.id);
      const restoredPrice = (restored?.referencePrice ?? "").trim();
      const restoredSpecs = restored?.specs ?? [];
      if (restoredPrice === SAMPLE_PRICE || restoredSpecs.length > 0) {
        // If original already had empty, restored must be empty
        const orig = original.projects.find((p) => p.id === project.id);
        const origPrice = (orig?.referencePrice ?? "").trim();
        const origSpecs = orig?.specs ?? [];
        if (!origPrice && !origSpecs.length) {
          throw new Error("sample specs/price not restored to empty");
        }
      }
    }

    console.log("PASS project-specs screenshots");
    console.log(
      JSON.stringify(
        {
          admin: path.join(MEDIA, "admin-projects-specs.png"),
          detail: path.join(MEDIA, "project-detail-specs.png"),
          projectId: project.id,
        },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
    if (ownedServer) {
      ownedServer.kill("SIGTERM");
    }
  }
}

main().catch((err) => {
  console.error(err);
  if (ownedServer) ownedServer.kill("SIGTERM");
  process.exit(1);
});
