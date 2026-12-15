import { NextResponse } from "next/server";
import { requireApiKey } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApiKey(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    ok: true,
    keyName: auth.key.name,
    scopes: auth.key.scopes,
    timestamp: new Date().toISOString(),
  });
}
