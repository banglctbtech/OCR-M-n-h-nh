import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  countInquiriesByStage,
  listInquiries,
} from "@/lib/inquiries/store";
import type { FunnelStage } from "@/lib/inquiries/types";
import { FUNNEL_STAGES } from "@/lib/inquiries/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const stageParam = url.searchParams.get("stage") ?? "all";
  const q = url.searchParams.get("q") ?? "";
  const stage =
    stageParam === "all" || FUNNEL_STAGES.includes(stageParam as FunnelStage)
      ? (stageParam as FunnelStage | "all")
      : "all";

  try {
    const [items, counts] = await Promise.all([
      listInquiries({ stage, q }),
      countInquiriesByStage(),
    ]);
    return NextResponse.json({ items, counts });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không tải được danh sách lead.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
