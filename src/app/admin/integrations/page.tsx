"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import type { PublicApiKey } from "@/lib/api-keys/types";
import { API_KEY_SCOPES } from "@/lib/api-keys/types";

type WebhookView = {
  enabled: boolean;
  url: string | null;
  signingSecret: string | null;
  lastStatus: string | null;
  lastError: string | null;
  lastTriggeredAt: string | null;
};

type DnsStatus = {
  domain: string;
  spf: { ok: boolean; note: string };
  dmarc: { ok: boolean; note: string };
};

const SCOPE_LABELS: Record<string, string> = {
  "leads:read": "Đọc leads",
  "leads:write": "Ghi leads (Javis PATCH)",
  "cms:read": "Đọc CMS catalog",
};

export default function AdminIntegrationsPage() {
  const [keys, setKeys] = useState<PublicApiKey[]>([]);
  const [name, setName] = useState("Javis production");
  const [scopes, setScopes] = useState<string[]>([
    "leads:read",
    "leads:write",
    "cms:read",
  ]);
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<WebhookView | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [dns, setDns] = useState<DnsStatus | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [keysRes, whRes, stRes] = await Promise.all([
        fetch("/api/admin/api-keys"),
        fetch("/api/admin/webhook"),
        fetch("/api/admin/integrations/status"),
      ]);
      if (keysRes.status === 403) {
        setError("Chỉ tài khoản admin mới mở được trang Tích hợp / API.");
        return;
      }
      const keysJson = (await keysRes.json()) as {
        items?: PublicApiKey[];
        error?: string;
      };
      if (!keysRes.ok) throw new Error(keysJson.error || "Không tải API keys");
      setKeys(keysJson.items ?? []);

      const whJson = (await whRes.json()) as WebhookView & { error?: string };
      if (!whRes.ok) throw new Error(whJson.error || "Không tải webhook");
      setWebhook(whJson);
      setWebhookEnabled(Boolean(whJson.enabled));
      setWebhookUrl(whJson.url || "");

      if (stRes.ok) {
        const st = (await stRes.json()) as { dns?: DnsStatus | null };
        if (st.dns) setDns(st.dns);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải tích hợp");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createKey() {
    setBusy("create");
    setError("");
    setMessage("");
    setFreshKey(null);
    try {
      const res = await fetch("/api/admin/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, scopes }),
      });
      const data = (await res.json()) as {
        plaintext?: string;
        key?: PublicApiKey;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Không tạo được key");
      setFreshKey(data.plaintext || null);
      setMessage("API key đã tạo — copy ngay, không hiện lại lần sau.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tạo key");
    } finally {
      setBusy("");
    }
  }

  async function revokeKey(id: string) {
    if (!window.confirm("Thu hồi API key này? Javis sẽ nhận 401 ngay.")) return;
    setBusy(`revoke-${id}`);
    try {
      const res = await fetch(`/api/admin/api-keys/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Không thu hồi được");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi thu hồi");
    } finally {
      setBusy("");
    }
  }

  async function saveWebhook(rotateSecret = false) {
    setBusy(rotateSecret ? "rotate" : "save-wh");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/webhook", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: webhookEnabled,
          url: webhookUrl,
          rotateSecret,
        }),
      });
      const data = (await res.json()) as WebhookView & { error?: string };
      if (!res.ok) throw new Error(data.error || "Không lưu webhook");
      setWebhook(data);
      setWebhookUrl(data.url || "");
      setWebhookEnabled(Boolean(data.enabled));
      setMessage(rotateSecret ? "Đã tạo signing secret mới." : "Đã lưu webhook.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi lưu webhook");
    } finally {
      setBusy("");
    }
  }

  async function testWebhook() {
    setBusy("test-wh");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        result?: { ok: boolean; status: number | null; error: string | null };
        webhook?: WebhookView;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Gửi thử thất bại");
      if (data.webhook) setWebhook(data.webhook);
      setMessage(
        data.result?.ok
          ? `Webhook OK (HTTP ${data.result.status})`
          : `Webhook lỗi: ${data.result?.error || "unknown"}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi gửi thử");
    } finally {
      setBusy("");
    }
  }

  async function checkDns() {
    setBusy("dns");
    try {
      const res = await fetch("/api/admin/integrations/status?dns=1");
      const data = (await res.json()) as { dns?: DnsStatus };
      setDns(data.dns ?? null);
    } finally {
      setBusy("");
    }
  }

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-2xl font-semibold">Tích hợp / API</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Website tự phát hành API Key cho Javis. Javis gọi vào{" "}
          <code className="font-mono text-xs">/api/v1/*</code> và (tuỳ chọn)
          nhận webhook khi có RFQ mới. Không cần đưa secret Javis/Systeme vào
          file <code className="font-mono text-xs">.env</code>.
        </p>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-4 text-sm text-emerald-700" role="status">
          {message}
        </p>
      ) : null}

      <section className="mt-8 border border-border bg-white p-5">
        <h2 className="font-display text-lg font-semibold">
          API Key cho Javis &amp; đối tác
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <input
            className="h-10 border border-input px-3 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên key (vd. Javis production)"
          />
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void createKey()}
            className="h-10 bg-brand px-4 text-sm text-white disabled:opacity-60"
          >
            Tạo API Key
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          {API_KEY_SCOPES.map((scope) => (
            <label key={scope} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={scopes.includes(scope)}
                onChange={(e) => {
                  setScopes((prev) =>
                    e.target.checked
                      ? [...prev, scope]
                      : prev.filter((s) => s !== scope),
                  );
                }}
              />
              <span>
                <span className="font-mono text-xs">{scope}</span> —{" "}
                {SCOPE_LABELS[scope]}
              </span>
            </label>
          ))}
        </div>

        {freshKey ? (
          <div className="mt-4 border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">
              Sao chép key ngay (chỉ hiện một lần)
            </p>
            <code className="mt-2 block break-all font-mono text-sm">
              {freshKey}
            </code>
            <button
              type="button"
              className="mt-3 border border-border bg-white px-3 py-1.5 text-xs"
              onClick={() => void navigator.clipboard.writeText(freshKey)}
            >
              Copy
            </button>
          </div>
        ) : null}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-border font-mono text-[0.65rem] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Tên</th>
                <th className="py-2 pr-3">Prefix</th>
                <th className="py-2 pr-3">Scopes</th>
                <th className="py-2 pr-3">Dùng lần cuối</th>
                <th className="py-2 pr-3">Trạng thái</th>
                <th className="py-2"> </th>
              </tr>
            </thead>
            <tbody>
              {keys.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-muted-foreground">
                    Chưa có API key.
                  </td>
                </tr>
              ) : (
                keys.map((k) => (
                  <tr key={k.id} className="border-b border-border/70">
                    <td className="py-2 pr-3 font-medium">{k.name}</td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {k.keyPrefix}…
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {k.scopes.join(", ")}
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">
                      {k.lastUsedAt
                        ? new Date(k.lastUsedAt).toLocaleString("vi-VN")
                        : "—"}
                    </td>
                    <td className="py-2 pr-3 text-xs uppercase">{k.status}</td>
                    <td className="py-2">
                      {k.status === "active" ? (
                        <button
                          type="button"
                          disabled={busy === `revoke-${k.id}`}
                          className="border border-border px-2 py-1 text-xs hover:border-red-300"
                          onClick={() => void revokeKey(k.id)}
                        >
                          Thu hồi
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-5 border border-dashed border-border bg-[#F8FAFB] p-4 text-sm">
          <p className="font-semibold">Endpoint tham chiếu cho Javis</p>
          <ul className="mt-2 space-y-1 font-mono text-xs">
            <li>GET /api/v1/health</li>
            <li>GET /api/v1/leads?stage=new&amp;limit=50</li>
            <li>GET /api/v1/leads/[id]</li>
            <li>PATCH /api/v1/leads/[id]</li>
            <li>GET /api/v1/cms</li>
          </ul>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-[0.7rem] text-charcoal/80">
{`curl -s https://tbtechgroup.com/api/v1/health \\
  -H "Authorization: Bearer tbt_live_…"`}
          </pre>
        </div>
      </section>

      <section className="mt-8 border border-border bg-white p-5">
        <h2 className="font-display text-lg font-semibold">
          Webhook báo đơn mới (tuỳ chọn)
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Khi khách gửi RFQ, TBTech POST{" "}
          <code className="font-mono text-xs">inquiry.created</code> tới URL
          Javis kèm chữ ký HMAC{" "}
          <code className="font-mono text-xs">X-TBTech-Signature</code>. Hỗ trợ{" "}
          <code className="font-mono text-xs">http://</code> LAN/Docker.
        </p>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={webhookEnabled}
            onChange={(e) => setWebhookEnabled(e.target.checked)}
          />
          Bật webhook
        </label>
        <input
          className="mt-3 h-10 w-full border border-input px-3 font-mono text-sm"
          placeholder="http://javis:8080/hooks/tbtech hoặc https://…"
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void saveWebhook(false)}
            className="h-10 border border-border bg-white px-4 text-sm"
          >
            Lưu
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void saveWebhook(true)}
            className="h-10 border border-border bg-white px-4 text-sm"
          >
            Xoay secret
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void testWebhook()}
            className="h-10 bg-brand px-4 text-sm text-white disabled:opacity-60"
          >
            Gửi thử Webhook
          </button>
        </div>
        {webhook?.signingSecret ? (
          <p className="mt-3 break-all font-mono text-xs text-muted-foreground">
            Signing secret: {webhook.signingSecret}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">
          Lần gửi gần nhất: {webhook?.lastTriggeredAt
            ? new Date(webhook.lastTriggeredAt).toLocaleString("vi-VN")
            : "—"}{" "}
          · status {webhook?.lastStatus || "—"}
          {webhook?.lastError ? ` · ${webhook.lastError}` : ""}
        </p>
      </section>

      <section className="mt-8 border border-border bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Kiểm tra DNS Email Marketing
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              SPF / DMARC công khai cho{" "}
              <span className="font-mono text-xs">tbtechgroup.com</span> (không
              lộ secret).
            </p>
          </div>
          <button
            type="button"
            disabled={busy === "dns"}
            onClick={() => void checkDns()}
            className="h-10 border border-border px-4 text-sm"
          >
            Kiểm tra DNS
          </button>
        </div>
        {dns ? (
          <p className="mt-3 text-sm">
            {dns.domain}: SPF {dns.spf.ok ? "OK" : "—"} ({dns.spf.note}) · DMARC{" "}
            {dns.dmarc.ok ? "OK" : "—"} ({dns.dmarc.note})
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Chưa kiểm tra.</p>
        )}
      </section>
    </AdminShell>
  );
}
