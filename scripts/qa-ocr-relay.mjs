/**
 * Local relay smoke test: subscribe SSE, POST a message, assert delivery.
 */
const base = process.env.OCR_BASE_URL ?? "http://127.0.0.1:3847";
const room = `qa-${Date.now()}`;
const token = process.env.OCR_RELAY_TOKEN ?? "";
if (!token) {
  console.error("FAIL: set OCR_RELAY_TOKEN to match the running server");
  process.exit(1);
}
const text = `Xin chào relay ${room}`;

const qs = new URLSearchParams({ room });
if (token) qs.set("token", token);

const streamUrl = `${base}/api/ocr-relay/stream?${qs}`;
const received = await new Promise(async (resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("timeout waiting for SSE")), 15_000);
  try {
    const res = await fetch(streamUrl, {
      headers: token ? { "x-ocr-relay-token": token } : {},
    });
    if (!res.ok || !res.body) {
      clearTimeout(timer);
      reject(new Error(`stream HTTP ${res.status}`));
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";

    // Publish after stream is open
    setTimeout(async () => {
      const pub = await fetch(`${base}/api/ocr-relay/publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-ocr-relay-token": token } : {}),
        },
        body: JSON.stringify({
          room,
          token: token || undefined,
          text,
          confidence: 88.5,
          durationMs: 12,
          boxes: [],
          width: 100,
          height: 40,
          method: "screen",
        }),
      });
      if (!pub.ok) {
        clearTimeout(timer);
        reject(new Error(`publish HTTP ${pub.status}: ${await pub.text()}`));
      }
    }, 300);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const chunks = buf.split("\n\n");
      buf = chunks.pop() ?? "";
      for (const chunk of chunks) {
        if (!chunk.includes("event: ocr")) continue;
        const line = chunk.split("\n").find((l) => l.startsWith("data: "));
        if (!line) continue;
        const data = JSON.parse(line.slice(6));
        if (data.text === text && data.room === room) {
          clearTimeout(timer);
          await reader.cancel().catch(() => {});
          resolve(data);
          return;
        }
      }
    }
    clearTimeout(timer);
    reject(new Error("stream ended without matching message"));
  } catch (err) {
    clearTimeout(timer);
    reject(err);
  }
});

console.log("PASS qa-ocr-relay", {
  room: received.room,
  text: received.text,
  method: received.method,
});
process.exit(0);
