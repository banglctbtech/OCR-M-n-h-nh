import { getInquiryById } from "@/lib/inquiries/store";
import { deliverInquiryCreatedWebhook } from "@/lib/webhooks/dispatch";

/**
 * After RFQ capture: optionally notify Javis via configured outbound webhook.
 * Never throws — lead is already saved.
 */
export async function enrichInquiryAfterCapture(id: string): Promise<void> {
  try {
    const inquiry = await getInquiryById(id);
    if (!inquiry) return;
    await deliverInquiryCreatedWebhook(inquiry);
  } catch (err) {
    console.error("[inquiry] webhook enrich failed", id, err);
  }
}

/** Admin one-click resend of inquiry.created webhook. */
export async function resendInquiryWebhook(id: string) {
  const inquiry = await getInquiryById(id);
  if (!inquiry) return null;
  const result = await deliverInquiryCreatedWebhook(inquiry);
  return { inquiry, result };
}
