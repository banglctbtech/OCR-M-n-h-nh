import { NextResponse } from "next/server";
import { requireApiKey } from "@/lib/api-auth";
import {
  apiLeadPatchToInquiry,
  inquiryToApiLead,
} from "@/lib/inquiries/api-dto";
import { getInquiryById, updateInquiry } from "@/lib/inquiries/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const auth = await requireApiKey(request, "leads:read");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  const item = await getInquiryById(id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(inquiryToApiLead(item));
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireApiKey(request, "leads:write");
  if (!auth.ok) return auth.response;

  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const patch = apiLeadPatchToInquiry(body);
  if (!Object.keys(patch).length) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 },
    );
  }

  // If AI analysis lands and stage still new → analyzed
  const existing = await getInquiryById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (
    patch.javisStatus === "done" &&
    !patch.funnelStage &&
    existing.funnelStage === "new"
  ) {
    patch.funnelStage = "analyzed";
  }

  const updated = await updateInquiry(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(inquiryToApiLead(updated));
}
