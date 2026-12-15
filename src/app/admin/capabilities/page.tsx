"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminContent } from "@/hooks/use-admin-content";
import { createEntityId } from "@/lib/content/sync";
import type { SiteCapability } from "@/lib/content/types";

function emptyCapability(existing: SiteCapability[]): SiteCapability {
  const titleVi = "Năng lực mới";
  return {
    id: createEntityId(
      existing.map((c) => c.id),
      titleVi,
      "cap",
    ),
    titleVi,
    titleEn: "",
    bodyVi: "Mô tả ngắn năng lực kỹ thuật.",
    bodyEn: "",
    sortOrder: existing.length,
  };
}

export default function AdminCapabilitiesPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const data = content;
  const items = [...(data.capabilities ?? [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  function commit(next: SiteCapability[]) {
    setContent({
      ...data,
      capabilities: next.map((item, index) => ({
        ...item,
        sortOrder: index,
      })),
    });
  }

  function update(index: number, patch: Partial<SiteCapability>) {
    commit(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= items.length) return;
    const copy = [...items];
    const [row] = copy.splice(index, 1);
    copy.splice(next, 0, row);
    commit(copy);
  }

  function remove(index: number) {
    if (!window.confirm("Xóa năng lực này?")) return;
    commit(items.filter((_, i) => i !== index));
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            Năng lực kỹ thuật
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nguồn duy nhất cho lưới #nang-luc trên trang chủ. VI bắt buộc · EN
            tuỳ chọn.
          </p>
        </div>
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm font-medium hover:border-brand/40"
          onClick={() => commit([...items, emptyCapability(items)])}
        >
          + Thêm năng lực
        </button>
      </div>

      <div className="mt-6 space-y-5">
        {items.map((item, index) => (
          <article
            key={item.id}
            className="border border-border bg-white p-5 md:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs tracking-[0.16em] text-brand-deep uppercase">
                {String(index + 1).padStart(2, "0")} · {item.id}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="border border-border px-2.5 py-1 text-xs disabled:opacity-40"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="border border-border px-2.5 py-1 text-xs disabled:opacity-40"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="border border-destructive/30 px-2.5 py-1 text-xs text-destructive"
                  onClick={() => remove(index)}
                >
                  Xóa
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Tiêu đề VI *</label>
                <input
                  className="h-10 w-full border border-input px-2.5 text-sm"
                  value={item.titleVi}
                  onChange={(e) => update(index, { titleVi: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Title EN (tuỳ chọn)</label>
                <input
                  className="h-10 w-full border border-input px-2.5 text-sm"
                  value={item.titleEn ?? ""}
                  onChange={(e) => update(index, { titleEn: e.target.value })}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium">Mô tả VI *</label>
                <textarea
                  className="min-h-20 w-full border border-input px-2.5 py-2 text-sm"
                  value={item.bodyVi}
                  onChange={(e) => update(index, { bodyVi: e.target.value })}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium">Body EN (tuỳ chọn)</label>
                <textarea
                  className="min-h-20 w-full border border-input px-2.5 py-2 text-sm"
                  value={item.bodyEn ?? ""}
                  onChange={(e) => update(index, { bodyEn: e.target.value })}
                />
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="sticky bottom-4 mt-6 flex flex-wrap items-center gap-3 border border-border bg-white/95 p-4 backdrop-blur">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save({ ...data, capabilities: items })}
          className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {saving ? "Đang lưu…" : "Lưu năng lực"}
        </button>
        {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </AdminShell>
  );
}
