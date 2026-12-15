import {
  checkRelayToken,
  getLatestRelayMessage,
  isOcrRelayConfigured,
  normalizeRoom,
  subscribeRelay,
} from "@/lib/ocr/relay-hub";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const room = normalizeRoom(url.searchParams.get("room") ?? "default");
  const token =
    url.searchParams.get("token") ??
    request.headers.get("x-ocr-relay-token");

  if (!isOcrRelayConfigured()) {
    return new Response(
      JSON.stringify({
        error: "OCR_RELAY_TOKEN chưa được cấu hình trên server — relay bị khóa.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }
  if (!checkRelayToken(token)) {
    return new Response(
      JSON.stringify({ error: "Token không đúng hoặc thiếu" }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      send("hello", { room, ts: Date.now() });
      const latest = getLatestRelayMessage(room);
      if (latest) send("ocr", latest);

      unsubscribe = subscribeRelay(room, (message) => {
        send("ocr", message);
      });

      heartbeat = setInterval(() => {
        send("ping", { ts: Date.now() });
      }, 15_000);

      request.signal.addEventListener("abort", () => {
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe?.();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
