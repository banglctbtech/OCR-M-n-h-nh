import {
  assertOcrApiToken,
  getOcrDb,
  recordsToCsv,
  type OcrDbInsert,
} from "@/lib/ocr/sqlite-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const denied = assertOcrApiToken(request, url.searchParams.get("token"));
  if (denied) return denied;

  const format = url.searchParams.get("format");
  const limit = Math.min(
    1000,
    Math.max(1, Number(url.searchParams.get("limit") || 200)),
  );
  const db = getOcrDb();
  const rows = db.list(limit);

  if (format === "csv") {
    return new Response(recordsToCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="ocr-records.csv"',
      },
    });
  }

  return Response.json({
    ok: true,
    backend: db.kind,
    rows,
  });
}

export async function POST(request: Request) {
  let body: OcrDbInsert & { token?: string };
  try {
    body = (await request.json()) as OcrDbInsert & { token?: string };
  } catch {
    return Response.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  const denied = assertOcrApiToken(request, body.token);
  if (denied) return denied;

  const layer = String(body.layer || "").trim();
  const value_id = String(body.value_id || "").trim();
  if (!layer && !value_id) {
    return Response.json({ error: "Thiếu layer/value" }, { status: 400 });
  }

  const db = getOcrDb();
  const row = db.insert({
    layer,
    value_id,
    captured_at: body.captured_at,
    label_confidence: body.label_confidence,
    value_confidence: body.value_confidence,
    method: body.method,
    room: body.room,
  });
  return Response.json({ ok: true, backend: db.kind, row });
}
