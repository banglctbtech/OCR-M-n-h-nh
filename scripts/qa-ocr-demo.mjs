/**
 * Headless smoke test for /ocr demo:
 * - page loads with Vietnamese UI
 * - both method panels present
 * - OCR worker warms up
 * - tesseract.js OCR recognizes text from a canvas (CDN, mirrors browser path)
 */
import { chromium } from "playwright";

const base = process.env.OCR_BASE_URL ?? "http://127.0.0.1:3847";
const url = `${base}/ocr`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];

page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});

const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
if (!res || !res.ok()) {
  console.error(`FAIL: GET ${url} -> ${res?.status()}`);
  process.exit(1);
}

const title = await page.locator("h1").first().textContent();
if (!title?.includes("Đọc chữ từ màn hình")) {
  console.error(`FAIL: unexpected h1: ${title}`);
  process.exit(1);
}

for (const text of ["Camera", "Chia sẻ màn hình", "Chụp & OCR", "Xám hóa"]) {
  const count = await page.getByText(text, { exact: false }).count();
  if (count < 1) {
    console.error(`FAIL: missing UI text: ${text}`);
    process.exit(1);
  }
}

// Camera device select + both capture buttons exist
if ((await page.locator("#camera-device").count()) !== 1) {
  console.error("FAIL: missing camera device select");
  process.exit(1);
}
if ((await page.getByRole("button", { name: "Bật camera" }).count()) < 1) {
  console.error("FAIL: missing Bật camera");
  process.exit(1);
}
if (
  (await page.getByRole("button", { name: "Chia sẻ màn hình" }).count()) < 1
) {
  console.error("FAIL: missing Chia sẻ màn hình");
  process.exit(1);
}

console.log("Waiting for OCR engine warm-up…");
await page
  .getByText("Engine OCR sẵn sàng", { exact: true })
  .waitFor({ timeout: 180_000 });
console.log("Warm-up OK");

await page.addScriptTag({
  url: "https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js",
});

const result = await page.evaluate(async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111111";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("Xin chao OCR 123", 28, 110);

  const worker = await window.Tesseract.createWorker("eng");
  const started = performance.now();
  const { data } = await worker.recognize(canvas);
  await worker.terminate();
  return {
    text: (data.text || "").trim(),
    confidence: data.confidence,
    ms: Math.round(performance.now() - started),
  };
});

console.log("OCR result:", JSON.stringify(result));

const normalized = result.text.replace(/\s+/g, " ").toLowerCase();
const okText =
  /xin/.test(normalized) ||
  /chao/.test(normalized) ||
  /ocr/.test(normalized) ||
  /123/.test(normalized);

if (!okText) {
  console.error("FAIL: OCR did not recognize expected tokens:", result.text);
  process.exit(1);
}

const fatal = errors.filter(
  (e) =>
    !e.includes("Download the React DevTools") &&
    !e.includes("favicon") &&
    !e.includes("net::ERR_"),
);

if (fatal.length) {
  console.warn("WARN console/page errors:", fatal.slice(0, 8));
}

console.log("PASS qa-ocr-demo");
await browser.close();
process.exit(0);
