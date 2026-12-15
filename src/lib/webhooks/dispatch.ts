import { createHmac, timingSafeEqual } from "crypto";
import type { Inquiry } from "@/lib/inquiries/types";
import {
  getWebhookSettings,
  isValidWebhookUrl,
  recordWebhookDelivery,
} from "@/lib/webhooks/store";
import type { WebhookDeliveryResult } from "@/lib/webhooks/types";
import { inquiryToApiLead } from "@/lib/inquiries/api-dto";

function signBody(secret: string, body: string): string {
  const digest = createHmac("sha256", secret).update(body, "utf8").digest("hex");
  return `sha256=${digest}`;
}

export async function deliverInquiryCreatedWebhook(
  inquiry: Inquiry,
  opts?: { timeoutMs?: number },
): Promise<WebhookDeliveryResult> {
  const settings = await getWebhookSettings();
  if (!settings.enabled || !settings.url || !settings.signingSecret) {
    return { ok: false, status: null, error: "Webhook chưa bật hoặc thiếu URL/secret" };
  }
  if (!isValidWebhookUrl(settings.url)) {
    await recordWebhookDelivery({
      status: "invalid_url",
      error: "URL không hợp lệ",
    });
    return { ok: false, status: null, error: "URL không hợp lệ" };
  }

  const payload = {
    event: "inquiry.created" as const,
    timestamp: new Date().toISOString(),
    lead: inquiryToApiLead(inquiry),
  };
  const body = JSON.stringify(payload);
  const signature = signBody(settings.signingSecret, body);
  const timeoutMs = opts?.timeoutMs ?? 5000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(settings.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-TBTech-Event": "inquiry.created",
        "X-TBTech-Signature": signature,
      },
      body,
      signal: controller.signal,
    });
    const ok = res.status >= 200 && res.status < 300;
    await recordWebhookDelivery({
      status: String(res.status),
      error: ok ? null : `HTTP ${res.status}`,
    });
    return {
      ok,
      status: res.status,
      error: ok ? null : `HTTP ${res.status}`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message.slice(0, 400) : "Webhook failed";
    await recordWebhookDelivery({ status: "error", error: message });
    return { ok: false, status: null, error: message };
  } finally {
    clearTimeout(timer);
  }
}

/** Verify HMAC for tests / partners. */
export function verifyWebhookSignature(
  secret: string,
  rawBody: string,
  header: string,
): boolean {
  const expected = signBody(secret, rawBody);
  try {
    const a = Buffer.from(header, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
