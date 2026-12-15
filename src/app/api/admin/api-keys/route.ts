import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createApiKey, listApiKeys } from "@/lib/api-keys/store";
import { API_KEY_SCOPES, type ApiKeyScope } from "@/lib/api-keys/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ items: await listApiKeys() });
}

export async function POST(request: Request) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { name?: string; scopes?: string[] };
  try {
    body = (await request.json()) as { name?: string; scopes?: string[] };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const scopes = (body.scopes || []).filter((s): s is ApiKeyScope =>
      (API_KEY_SCOPES as readonly string[]).includes(s),
    );
    const created = await createApiKey({
      name: body.name || "",
      scopes,
      createdBy: auth.user.username,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không tạo được key";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
