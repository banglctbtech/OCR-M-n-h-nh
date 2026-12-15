"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  FUNNEL_STAGE_LABELS,
  FUNNEL_STAGES,
  type FunnelStage,
  type Inquiry,
  type JavisPriority,
} from "@/lib/inquiries/types";
import { cn } from "@/lib/utils";

type Counts = Record<FunnelStage, number>;
type IntegrationStatus = {
  apiKeys: { activeCount: number; label: string };
  webhook: {
    enabled: boolean;
    label: string;
    lastStatus: string | null;
  };
  dns: {
    domain: string;
    spf: { ok: boolean; note: string };
    dmarc: { ok: boolean; note: string };
  } | null;
};

const emptyCounts = Object.fromEntries(
  FUNNEL_STAGES.map((s) => [s, 0]),
) as Counts;

function priorityBadge(priority: JavisPriority | null) {
  if (!priority) return null;
  const styles =
    priority === "high"
      ? "border-red-300 bg-red-50 text-red-700"
      : priority === "medium"
        ? "border-amber-300 bg-amber-50 text-amber-800"
        : "border-emerald-300 bg-emerald-50 text-emerald-800";
  return (
    <span
      className={cn(
        "border px-2 py-0.5 font-mono text-[0.65rem] tracking-wide uppercase",
        styles,
      )}
    >
      {priority}
    </span>
  );
}

function statusBadge(kind: "javis" | "systeme", status: string) {
  const map: Record<string, string> = {
    done: "border-emerald-300 bg-emerald-50 text-emerald-800",
    synced: "border-emerald-300 bg-emerald-50 text-emerald-800",
    pending: "border-border bg-[#F5F7F8] text-muted-foreground",
    skipped: "border-border bg-[#F5F7F8] text-muted-foreground",
    failed: "border-red-300 bg-red-50 text-red-700",
  };
  return (
    <span
      className={cn(
        "border px-2 py-0.5 font-mono text-[0.65rem] tracking-wide uppercase",
        map[status] ?? map.pending,
      )}
    >
      {kind === "javis" ? "Javis" : "Systeme"} · {status}
    </span>
  );
}

export default function AdminLeadsPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [stage, setStage] = useState<FunnelStage | "all">("all");
  const [q, setQ] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (stage !== "all") params.set("stage", stage);
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/inquiries?${params.toString()}`);
      const data = (await res.json()) as {
        items?: Inquiry[];
        counts?: Counts;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Không tải được leads");
      setItems(data.items ?? []);
      setCounts(data.counts ?? emptyCounts);
      setExpandedId((prev) => prev ?? data.items?.[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải leads");
    } finally {
      setLoading(false);
    }
  }, [stage, q]);

  const loadIntegrations = useCallback(async (withDns = false) => {
    try {
      const res = await fetch(
        `/api/admin/integrations/status${withDns ? "?dns=1" : ""}`,
      );
      if (!res.ok) return;
      setIntegrations((await res.json()) as IntegrationStatus);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadIntegrations(false);
  }, [loadIntegrations]);

  async function patchLead(
    id: string,
    body: { funnelStage?: FunnelStage; notes?: string | null },
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as Inquiry & { error?: string };
      if (!res.ok) throw new Error(data.error || "Không cập nhật được");
      setItems((prev) => prev.map((i) => (i.id === id ? data : i)));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi cập nhật");
    } finally {
      setBusyId(null);
    }
  }

  async function resendWebhook(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/inquiries/${id}/resend-webhook`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        result?: { ok: boolean; error: string | null };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Webhook thất bại");
      if (!data.result?.ok) {
        setError(data.result?.error || "Webhook không thành công");
      }
      await loadIntegrations(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi webhook");
    } finally {
      setBusyId(null);
    }
  }

  const total = useMemo(
    () => FUNNEL_STAGES.reduce((sum, s) => sum + (counts[s] ?? 0), 0),
    [counts],
  );

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Leads / Phễu</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            RFQ lưu trước — Javis nhận webhook (tuỳ chọn) rồi ghi phân tích /
            Systeme status qua <code className="font-mono text-xs">/api/v1</code>
            .
          </p>
        </div>
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm hover:border-brand/40"
          onClick={() => void load()}
        >
          Làm mới
        </button>
      </div>

      <div className="mt-5 grid gap-3 border border-border bg-white p-4 md:grid-cols-3">
        <div>
          <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">
            API Key Javis
          </p>
          <p className="mt-1 text-sm font-medium">
            {integrations?.apiKeys.label ?? "…"}
          </p>
        </div>
        <div>
          <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">
            Webhook
          </p>
          <p className="mt-1 text-sm font-medium">
            {integrations?.webhook.label ?? "…"}
            {integrations?.webhook.lastStatus
              ? ` · ${integrations.webhook.lastStatus}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">
              Email DNS
            </p>
            <p className="mt-1 text-sm font-medium">
              {integrations?.dns
                ? `SPF ${integrations.dns.spf.ok ? "OK" : "—"} · DMARC ${
                    integrations.dns.dmarc.ok ? "OK" : "—"
                  }`
                : "Chưa kiểm tra"}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="border border-border px-3 py-1.5 text-xs hover:border-brand/40"
              onClick={() => void loadIntegrations(true)}
            >
              Kiểm tra DNS
            </button>
            <Link
              href="/admin/integrations"
              className="border border-brand bg-brand px-3 py-1.5 text-xs text-white"
            >
              Tích hợp / API
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStage("all")}
          className={cn(
            "border px-3 py-2 text-sm",
            stage === "all"
              ? "border-brand bg-brand text-white"
              : "border-border bg-white",
          )}
        >
          Tất cả ({total})
        </button>
        {FUNNEL_STAGES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStage(s)}
            className={cn(
              "border px-3 py-2 text-sm",
              stage === s
                ? "border-brand bg-brand text-white"
                : "border-border bg-white",
            )}
          >
            {FUNNEL_STAGE_LABELS[s]} ({counts[s] ?? 0})
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          className="h-10 min-w-[16rem] flex-1 border border-input px-3 text-sm"
          placeholder="Tìm tên / công ty / email / giải pháp…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void load();
          }}
        />
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm"
          onClick={() => void load()}
        >
          Lọc
        </button>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-5 space-y-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : items.length === 0 ? (
          <p className="border border-dashed border-border bg-white p-6 text-sm text-muted-foreground">
            Chưa có lead nào
            {stage !== "all"
              ? ` ở tầng “${FUNNEL_STAGE_LABELS[stage]}”`
              : ""}
            .
          </p>
        ) : (
          items.map((lead) => {
            const open = expandedId === lead.id;
            return (
              <article
                key={lead.id}
                className="border border-border bg-white"
                data-lead-id={lead.id}
              >
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left"
                  onClick={() =>
                    setExpandedId((prev) => (prev === lead.id ? null : lead.id))
                  }
                  aria-expanded={open}
                >
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold text-steel">
                      {lead.name} · {lead.company}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {lead.email} · {lead.phone}
                      {lead.solutionLabel ? ` · ${lead.solutionLabel}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {priorityBadge(lead.javisPriority)}
                    {statusBadge("javis", lead.javisStatus)}
                    {statusBadge("systeme", lead.systemeStatus)}
                    <span className="border border-border px-2 py-0.5 font-mono text-[0.65rem] uppercase">
                      {FUNNEL_STAGE_LABELS[lead.funnelStage]}
                    </span>
                  </div>
                </button>

                {open ? (
                  <div className="space-y-4 border-t border-border px-4 py-4 md:px-5">
                    <div className="grid gap-3 text-sm md:grid-cols-2">
                      <p>
                        <span className="text-muted-foreground">Ngành: </span>
                        {lead.industryLabel || lead.industryId || "—"}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Giải pháp: </span>
                        {lead.solutionLabel || lead.solutionId || "—"}
                      </p>
                      <p>
                        <span className="text-muted-foreground">UTM: </span>
                        {[lead.utmSource, lead.utmMedium, lead.utmCampaign]
                          .filter(Boolean)
                          .join(" / ") || "—"}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Ngôn ngữ: </span>
                        {lead.lang.toUpperCase()}
                      </p>
                      <p className="md:col-span-2">
                        <span className="text-muted-foreground">Mô tả: </span>
                        {lead.message || "—"}
                      </p>
                    </div>

                    <div className="border border-border bg-[#F8FAFB] p-4">
                      <p className="font-display text-sm font-semibold">
                        Phân tích từ Javis (qua API)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {statusBadge("javis", lead.javisStatus)}
                        {priorityBadge(lead.javisPriority)}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed">
                        {lead.javisSummary ||
                          "Chưa có tóm tắt — Javis sẽ PATCH /api/v1/leads/[id] sau khi nhận webhook hoặc poll."}
                      </p>
                      {lead.javisSuggestedSolutions.length ? (
                        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                          {lead.javisSuggestedSolutions.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      ) : null}
                      {lead.javisSurveyQuestions.length ? (
                        <div className="mt-3">
                          <p className="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
                            Câu hỏi khảo sát
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                            {lead.javisSurveyQuestions.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border border-border p-4">
                      {statusBadge("systeme", lead.systemeStatus)}
                      {lead.systemeContactId ? (
                        <span className="font-mono text-xs text-muted-foreground">
                          contact {lead.systemeContactId}
                        </span>
                      ) : null}
                      {lead.systemeTags?.length ? (
                        <span className="text-xs text-muted-foreground">
                          tags: {lead.systemeTags.join(", ")}
                        </span>
                      ) : null}
                      {integrations?.webhook.enabled ? (
                        <button
                          type="button"
                          disabled={busyId === lead.id}
                          className="ml-auto border border-border bg-white px-3 py-1.5 text-xs hover:border-brand/40 disabled:opacity-60"
                          onClick={() => void resendWebhook(lead.id)}
                        >
                          Gửi lại Webhook
                        </button>
                      ) : null}
                    </div>

                    <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          Tầng phễu
                        </label>
                        <select
                          className="h-10 w-full border border-input bg-white px-2.5 text-sm"
                          value={lead.funnelStage}
                          disabled={busyId === lead.id}
                          onChange={(e) =>
                            void patchLead(lead.id, {
                              funnelStage: e.target.value as FunnelStage,
                            })
                          }
                        >
                          {FUNNEL_STAGES.map((s) => (
                            <option key={s} value={s}>
                              {FUNNEL_STAGE_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                          Ghi chú nội bộ
                        </label>
                        <textarea
                          className="min-h-20 w-full border border-input px-2.5 py-2 text-sm"
                          defaultValue={lead.notes ?? ""}
                          key={`${lead.id}-${lead.updatedAt}`}
                          onBlur={(e) => {
                            const next = e.target.value.trim();
                            if (next === (lead.notes ?? "")) return;
                            void patchLead(lead.id, {
                              notes: next || null,
                            });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}
