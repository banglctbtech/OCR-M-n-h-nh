import type { OcrBox, RelayMessage } from "@/lib/ocr/types";

export async function publishOcrToRelay(input: {
  room: string;
  token: string;
  text: string;
  confidence: number;
  durationMs: number;
  boxes: OcrBox[];
  width: number;
  height: number;
  region: RelayMessage["region"];
  method: "camera" | "screen";
}): Promise<void> {
  const res = await fetch("/api/ocr-relay/publish", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(input.token ? { "x-ocr-relay-token": input.token } : {}),
    },
    body: JSON.stringify({
      room: input.room,
      token: input.token || undefined,
      text: input.text,
      confidence: input.confidence,
      durationMs: input.durationMs,
      boxes: input.boxes,
      width: input.width,
      height: input.height,
      region: input.region,
      method: input.method,
    }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error || `Gửi relay thất bại (${res.status})`);
  }
}
