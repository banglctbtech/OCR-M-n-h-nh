import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { resendInquiryWebhook } from "@/lib/inquiries/pipeline";
import { getWebhookSettings, toAdminWebhookView } from "@/lib/webhooks/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  try {
    const out = await resendInquiryWebhook(id);
    if (!out) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({
      result: out.result,
      webhook: toAdminWebhookView(await getWebhookSettings()),
      inquiry: out.inquiry,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không gửi lại được webhook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
