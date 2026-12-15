import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteInquiry,
  getInquiryById,
  updateInquiry,
} from "@/lib/inquiries/store";
import { FUNNEL_STAGES, type FunnelStage } from "@/lib/inquiries/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const item = await getInquiryById(id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(item);
}

export async function PATCH(request: Request, ctx: Ctx) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  let body: { funnelStage?: string; notes?: string | null };
  try {
    body = (await request.json()) as {
      funnelStage?: string;
      notes?: string | null;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const patch: { funnelStage?: FunnelStage; notes?: string | null } = {};
  if (body.funnelStage != null) {
    if (!FUNNEL_STAGES.includes(body.funnelStage as FunnelStage)) {
      return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
    }
    patch.funnelStage = body.funnelStage as FunnelStage;
  }
  if ("notes" in body) {
    patch.notes = body.notes?.trim() ? body.notes.trim().slice(0, 4000) : null;
  }

  const updated = await updateInquiry(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const ok = await deleteInquiry(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
