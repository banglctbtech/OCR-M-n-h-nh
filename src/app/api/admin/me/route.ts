import { NextResponse } from "next/server";
import { toPublicUser } from "@/lib/admin-users/types";
import { requireAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuthUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ user: toPublicUser(auth.user) });
}
