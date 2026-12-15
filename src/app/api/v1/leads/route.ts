import { NextResponse } from "next/server";
import { requireApiKey } from "@/lib/api-auth";
import { inquiryToApiLead } from "@/lib/inquiries/api-dto";
import { listInquiries } from "@/lib/inquiries/store";
import {
  FUNNEL_STAGES,
  type FunnelStage,
  type JavisStatus,
} from "@/lib/inquiries/types";

export const dynamic = "force-dynamic";

const JAVIS_STATUSES: JavisStatus[] = ["pending", "done", "skipped", "failed"];

export async function GET(request: Request) {
  const auth = await requireApiKey(request, "leads:read");
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const stageParam = url.searchParams.get("stage") ?? "all";
  const javisParam = url.searchParams.get("javis_status") ?? "all";
  const since = url.searchParams.get("since");
  const limit = Number(url.searchParams.get("limit") || "50");
  const offset = Number(url.searchParams.get("offset") || "0");

  const stage =
    stageParam === "all" || FUNNEL_STAGES.includes(stageParam as FunnelStage)
      ? (stageParam as FunnelStage | "all")
      : "all";
  const javisStatus =
    javisParam === "all" || JAVIS_STATUSES.includes(javisParam as JavisStatus)
      ? (javisParam as JavisStatus | "all")
      : "all";

  try {
    const items = await listInquiries({
      stage,
      javisStatus,
      since,
      limit: Number.isFinite(limit) ? limit : 50,
      offset: Number.isFinite(offset) ? offset : 0,
    });
    return NextResponse.json({
      items: items.map(inquiryToApiLead),
      count: items.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list leads";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
