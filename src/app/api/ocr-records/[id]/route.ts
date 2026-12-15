import { assertOcrApiToken, getOcrDb, type OcrDbInsert } from "@/lib/ocr/sqlite-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const { id: idRaw } = await ctx.params;
  const id = Number(idRaw);
  if (!Number.isFinite(id)) {
    return Response.json({ error: "id không hợp lệ" }, { status: 400 });
  }

  let body: Partial<OcrDbInsert> & { token?: string };
  try {
    body = (await request.json()) as Partial<OcrDbInsert> & { token?: string };
  } catch {
    return Response.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  const denied = assertOcrApiToken(request, body.token);
  if (denied) return denied;

  const db = getOcrDb();
  const row = db.update(id, body);
  if (!row) return Response.json({ error: "Không tìm thấy" }, { status: 404 });
  return Response.json({ ok: true, row });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const { id: idRaw } = await ctx.params;
  const id = Number(idRaw);
  if (!Number.isFinite(id)) {
    return Response.json({ error: "id không hợp lệ" }, { status: 400 });
  }

  const url = new URL(request.url);
  const denied = assertOcrApiToken(
    request,
    url.searchParams.get("token"),
  );
  if (denied) return denied;

  const db = getOcrDb();
  const ok = db.remove(id);
  if (!ok) return Response.json({ error: "Không tìm thấy" }, { status: 404 });
  return Response.json({ ok: true });
}
