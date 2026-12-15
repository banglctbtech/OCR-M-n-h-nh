"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminContent } from "@/hooks/use-admin-content";
import { createEntityId } from "@/lib/content/sync";
import type { SiteIndustry } from "@/lib/content/types";

function emptyIndustry(existing: SiteIndustry[]): SiteIndustry {
  const titleVi = "Ngành mới";
  return {
    id: createEntityId(
      existing.map((i) => i.id),
      titleVi,
      "nganh",
    ),
    titleVi,
    titleEn: "",
    sortOrder: existing.length,
  };
}

export default function AdminIndustriesPage() {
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
  const items = [...(data.industries ?? [])]
    .filter((item) => item.id !== "khac")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  function commit(next: SiteIndustry[]) {
    setContent({
      ...data,
      industries: next.map((item, index) => ({
        ...item,
        sortOrder: index,
      })),
    });
  }

  function update(index: number, patch: Partial<SiteIndustry>) {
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
    if (!window.confirm("Xóa ngành này?")) return;
    commit(items.filter((_, i) => i !== index));
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Ngành phục vụ</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nguồn duy nhất cho #nganh và dropdown ngành trong form RFQ. VI bắt
            buộc · EN tuỳ chọn.
          </p>
        </div>
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm font-medium hover:border-brand/40"
          onClick={() => commit([...items, emptyIndustry(items)])}
        >
          + Thêm ngành
        </button>
      </div>

      <div className="mt-6 space-y-4">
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
            </div>
          </article>
        ))}
      </div>

      <div className="sticky bottom-4 mt-6 flex flex-wrap items-center gap-3 border border-border bg-white/95 p-4 backdrop-blur">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save({ ...data, industries: items })}
          className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {saving ? "Đang lưu…" : "Lưu ngành"}
        </button>
        {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </AdminShell>
  );
}
