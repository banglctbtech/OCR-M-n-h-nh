import { NextResponse } from "next/server";
import {
  checkRelayToken,
  isOcrRelayConfigured,
  normalizeRoom,
  publishRelayMessage,
} from "@/lib/ocr/relay-hub";
import type { OcrBox, RelayMessage } from "@/lib/ocr/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  room?: string;
  token?: string;
  text?: string;
  confidence?: number;
  durationMs?: number;
  boxes?: OcrBox[];
  width?: number;
  height?: number;
  region?: RelayMessage["region"];
  method?: "camera" | "screen";
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  const headerToken = request.headers.get("x-ocr-relay-token");
  const token = body.token ?? headerToken;
  if (!isOcrRelayConfigured()) {
    return NextResponse.json(
      {
        error:
          "OCR_RELAY_TOKEN chưa được cấu hình trên server — relay bị khóa.",
      },
      { status: 503 },
    );
  }
  if (!checkRelayToken(token)) {
    return NextResponse.json(
      { error: "Token không đúng hoặc thiếu" },
      { status: 401 },
    );
  }

  const text = typeof body.text === "string" ? body.text : "";
  if (!text.trim()) {
    return NextResponse.json({ error: "Thiếu text" }, { status: 400 });
  }

  const method = body.method === "screen" ? "screen" : "camera";
  const message = publishRelayMessage({
    room: normalizeRoom(body.room ?? "default"),
    ts: Date.now(),
    text: text.slice(0, 50_000),
    confidence: Number(body.confidence) || 0,
    durationMs: Number(body.durationMs) || 0,
    boxes: Array.isArray(body.boxes) ? body.boxes.slice(0, 2000) : [],
    width: Number(body.width) || 0,
    height: Number(body.height) || 0,
    region: body.region ?? null,
    method,
  });

  return NextResponse.json({ ok: true, message });
}
