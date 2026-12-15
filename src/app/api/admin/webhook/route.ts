import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { deliverInquiryCreatedWebhook } from "@/lib/webhooks/dispatch";
import {
  getWebhookSettings,
  saveWebhookSettings,
  toAdminWebhookView,
} from "@/lib/webhooks/store";
import { createInquiry, getInquiryById } from "@/lib/inquiries/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const settings = await getWebhookSettings();
  return NextResponse.json(toAdminWebhookView(settings));
}

export async function PUT(request: Request) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { enabled?: boolean; url?: string | null; rotateSecret?: boolean };
  try {
    body = (await request.json()) as {
      enabled?: boolean;
      url?: string | null;
      rotateSecret?: boolean;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const saved = await saveWebhookSettings({
      enabled: Boolean(body.enabled),
      url: body.url ?? null,
      rotateSecret: Boolean(body.rotateSecret),
    });
    return NextResponse.json(toAdminWebhookView(saved));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không lưu webhook";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/** POST: send test webhook or resend by inquiry id. */
export async function POST(request: Request) {
  const auth = await requireRole("admin");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { inquiryId?: string } = {};
  try {
    body = (await request.json()) as { inquiryId?: string };
  } catch {
    body = {};
  }

  let inquiry = body.inquiryId ? await getInquiryById(body.inquiryId) : null;

  if (!inquiry) {
    inquiry = await createInquiry({
      name: "Webhook Test",
      company: "TBTech QA",
      email: `webhook-test-${Date.now()}@example.com`,
      phone: "0900000000",
      solutionId: "bang-tai",
      solutionLabel: "Băng tải và dây chuyền",
      message: "Test webhook from /admin/integrations",
      lang: "vi",
    });
  }

  const result = await deliverInquiryCreatedWebhook(inquiry);
  const settings = await getWebhookSettings();
  return NextResponse.json({
    result,
    webhook: toAdminWebhookView(settings),
    inquiryId: inquiry.id,
  });
}
