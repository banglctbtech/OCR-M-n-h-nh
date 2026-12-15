import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { countActiveApiKeys } from "@/lib/api-keys/store";
import { checkEmailDns } from "@/lib/integrations/dns-status";
import { getWebhookSettings } from "@/lib/webhooks/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const checkDns = url.searchParams.get("dns") === "1";
  const [activeKeys, webhook] = await Promise.all([
    countActiveApiKeys(),
    getWebhookSettings(),
  ]);

  let dns = null;
  if (checkDns) {
    try {
      dns = await checkEmailDns(
        process.env.EMAIL_DNS_DOMAIN?.trim() || "tbtechgroup.com",
      );
    } catch {
      dns = {
        domain: "tbtechgroup.com",
        spf: { ok: false, records: [], note: "Không kiểm tra được DNS" },
        dmarc: { ok: false, records: [], note: "Không kiểm tra được DNS" },
        checkedAt: new Date().toISOString(),
      };
    }
  }

  return NextResponse.json({
    apiKeys: {
      activeCount: activeKeys,
      label:
        activeKeys > 0
          ? `${activeKeys} API key đang hoạt động`
          : "Chưa có API key",
    },
    webhook: {
      enabled: webhook.enabled,
      hasUrl: Boolean(webhook.url),
      lastStatus: webhook.lastStatus,
      lastError: webhook.lastError,
      lastTriggeredAt: webhook.lastTriggeredAt,
      label: webhook.enabled ? "Bật" : "Tắt",
    },
    dns,
  });
}
