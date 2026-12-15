"use client";

import { useEffect, useState } from "react";
import { AdminEntityCard } from "@/components/admin/admin-entity-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { ImageField } from "@/components/admin/image-field";
import { RelationChecklist } from "@/components/admin/relation-checklist";
import { useAdminContent } from "@/hooks/use-admin-content";
import { IMAGE_SLOTS } from "@/lib/content/image-display";
import { createSolutionId } from "@/lib/content/sync";
import type { SiteSolution, SolutionPillarId } from "@/lib/content/types";

const PILLAR_OPTIONS: { value: SolutionPillarId; label: string }[] = [
  { value: "machinery", label: "Machinery / cơ khí" },
  { value: "robotics", label: "Robotics / tự động hóa" },
  { value: "conveyor", label: "Conveyor / băng tải" },
  { value: "integration", label: "Integration / tích hợp" },
];

function emptySolution(existing: SiteSolution[]): SiteSolution {
  const titleVi = "Giải pháp mới";
  return {
    id: createSolutionId(existing, titleVi),
    titleVi,
    titleEn: "New Solution",
    copy: "Mô tả ngắn phạm vi giải pháp.",
    bullets: ["Năng lực 1", "Năng lực 2", "Năng lực 3"],
    image: "/images/solutions/solution-machining.jpg",
    imageAlt: "Ảnh giải pháp",
    pillarId: "machinery",
    industryIds: [],
    capabilityIds: [],
    showInHeroScope: false,
    showInVisualStrip: false,
    sortOrder: existing.length,
  };
}

export default function AdminSolutionsPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    if (!content || booted) return;
    setExpandedId(content.solutions[0]?.id ?? null);
    setBooted(true);
  }, [content, booted]);

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const data = content;
  const industryOptions = (data.industries ?? []).map((i) => ({
    id: i.id,
    label: i.titleVi,
  }));
  const capabilityOptions = (data.capabilities ?? []).map((c) => ({
    id: c.id,
    label: c.titleVi,
  }));

  function updateSolution(index: number, patch: Partial<SiteSolution>) {
    const solutions = data.solutions.map((s, i) =>
      i === index ? { ...s, ...patch } : s,
    );
    setContent({ ...data, solutions });
  }

  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= data.solutions.length) return;
    const solutions = [...data.solutions];
    const [item] = solutions.splice(index, 1);
    solutions.splice(next, 0, item);
    setContent({
      ...data,
      solutions: solutions.map((s, i) => ({ ...s, sortOrder: i })),
    });
  }

  function remove(index: number) {
    if (!window.confirm("Xóa giải pháp này?")) return;
    const removed = data.solutions[index];
    const solutions = data.solutions
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, sortOrder: i }));
    setContent({ ...data, solutions });
    if (expandedId === removed?.id) {
      setExpandedId(solutions[0]?.id ?? null);
    }
  }

  function addSolution() {
    const next = emptySolution(data.solutions);
    setContent({
      ...data,
      solutions: [...data.solutions, next],
    });
    setExpandedId(next.id);
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            Các dòng giải pháp
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {data.solutions.length} hạng mục — thẻ thu gọn, mở từng mục để sửa
            ảnh / liên kết / cờ Hero & VisualStrip.
          </p>
        </div>
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm font-medium hover:border-brand/40"
          onClick={addSolution}
        >
          + Thêm giải pháp
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {data.solutions.map((solution, index) => {
          const expanded = expandedId === solution.id;
          const badges = [
            solution.pillarId ?? "machinery",
            ...(solution.showInHeroScope ? ["Hero"] : []),
            ...(solution.showInVisualStrip ? ["Strip"] : []),
          ];
          return (
            <AdminEntityCard
              key={solution.id}
              index={index}
              id={solution.id}
              title={solution.titleVi}
              imageSrc={solution.image}
              badges={badges}
              meta={`${solution.industryIds?.length ?? 0} ngành · ${solution.capabilityIds?.length ?? 0} NL`}
              expanded={expanded}
              onToggle={() =>
                setExpandedId((prev) =>
                  prev === solution.id ? null : solution.id,
                )
              }
              onMoveUp={() => move(index, -1)}
              onMoveDown={() => move(index, 1)}
              canMoveUp={index > 0}
              canMoveDown={index < data.solutions.length - 1}
              onDelete={() => remove(index)}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Tiêu đề tiếng Việt
                  </label>
                  <input
                    className="h-10 w-full border border-input px-2.5 text-sm"
                    value={solution.titleVi}
                    onChange={(e) =>
                      updateSolution(index, { titleVi: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">English subtitle</label>
                  <input
                    className="h-10 w-full border border-input px-2.5 text-sm"
                    value={solution.titleEn}
                    onChange={(e) =>
                      updateSolution(index, { titleEn: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                <label className="text-sm font-medium">Mô tả VI</label>
                <textarea
                  className="min-h-20 w-full border border-input px-2.5 py-2 text-sm"
                  value={solution.copy}
                  onChange={(e) =>
                    updateSolution(index, { copy: e.target.value })
                  }
                />
              </div>
              <div className="mt-4 space-y-1.5">
                <label className="text-sm font-medium">Copy EN (tuỳ chọn)</label>
                <textarea
                  className="min-h-16 w-full border border-input px-2.5 py-2 text-sm"
                  value={solution.copyEn ?? ""}
                  onChange={(e) =>
                    updateSolution(index, { copyEn: e.target.value })
                  }
                />
              </div>
              <div className="mt-4 space-y-1.5">
                <label className="text-sm font-medium">
                  Bullets VI (mỗi dòng một ý)
                </label>
                <textarea
                  className="min-h-24 w-full border border-input px-2.5 py-2 font-mono text-sm"
                  value={solution.bullets.join("\n")}
                  onChange={(e) =>
                    updateSolution(index, {
                      bullets: e.target.value
                        .split("\n")
                        .map((l) => l.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Pillar</label>
                  <select
                    className="h-10 w-full border border-input bg-white px-2.5 text-sm"
                    value={solution.pillarId ?? "machinery"}
                    onChange={(e) =>
                      updateSolution(index, {
                        pillarId: e.target.value as SolutionPillarId,
                      })
                    }
                  >
                    {PILLAR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!solution.showInHeroScope}
                      onChange={(e) =>
                        updateSolution(index, {
                          showInHeroScope: e.target.checked,
                        })
                      }
                    />
                    Hiện ở Hero Scope
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!solution.showInVisualStrip}
                      onChange={(e) =>
                        updateSolution(index, {
                          showInVisualStrip: e.target.checked,
                        })
                      }
                    />
                    Hiện ở VisualStrip
                  </label>
                </div>
              </div>
              <div className="mt-4 space-y-4">
                <RelationChecklist
                  label="Ngành liên quan"
                  options={industryOptions}
                  value={solution.industryIds ?? []}
                  onChange={(industryIds) =>
                    updateSolution(index, { industryIds })
                  }
                  emptyHint="Chưa có ngành — tạo ở /admin/industries."
                />
                <RelationChecklist
                  label="Năng lực liên quan"
                  options={capabilityOptions}
                  value={solution.capabilityIds ?? []}
                  onChange={(capabilityIds) =>
                    updateSolution(index, { capabilityIds })
                  }
                  emptyHint="Chưa có năng lực — tạo ở /admin/capabilities."
                />
              </div>
              <div className="mt-4">
                <ImageField
                  label="Ảnh giải pháp"
                  value={solution.image}
                  onChange={(url) => updateSolution(index, { image: url })}
                  aspectRatio={IMAGE_SLOTS.solution.aspectRatio}
                  recommendedWidth={IMAGE_SLOTS.solution.recommendedWidth}
                  recommendedHeight={IMAGE_SLOTS.solution.recommendedHeight}
                  slotLabel={IMAGE_SLOTS.solution.label}
                  imageFit={solution.imageFit}
                  imagePosition={solution.imagePosition}
                  onDisplayChange={({ imageFit, imagePosition }) =>
                    updateSolution(index, { imageFit, imagePosition })
                  }
                />
              </div>
              <div className="mt-3 space-y-1.5">
                <label className="text-sm font-medium">Alt ảnh</label>
                <input
                  className="h-10 w-full border border-input px-2.5 text-sm"
                  value={solution.imageAlt}
                  onChange={(e) =>
                    updateSolution(index, { imageAlt: e.target.value })
                  }
                />
              </div>
            </AdminEntityCard>
          );
        })}
      </div>
      <div className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center gap-3 border border-border bg-white/95 p-4 shadow-sm backdrop-blur">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save(data)}
          className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {saving ? "Đang lưu…" : "Lưu giải pháp"}
        </button>
        {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </AdminShell>
  );
}
