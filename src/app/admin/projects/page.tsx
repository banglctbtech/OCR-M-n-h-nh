"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminEntityCard } from "@/components/admin/admin-entity-card";
import { AdminShell } from "@/components/admin/admin-shell";
import { ImageField } from "@/components/admin/image-field";
import { ProjectVideoField } from "@/components/admin/project-video-field";
import { RelationChecklist } from "@/components/admin/relation-checklist";
import { useAdminContent } from "@/hooks/use-admin-content";
import { IMAGE_SLOTS } from "@/lib/content/image-display";
import type { SiteProject } from "@/lib/content/types";

function emptyProject(defaultSolutionId: string): SiteProject {
  return {
    id: `project-${Date.now()}`,
    name: "Dự án mới",
    nameEn: "",
    category: defaultSolutionId,
    industry: "",
    outcome: "",
    detail: "",
    image: "/images/projects/cnc-mill.jpg",
    imageAlt: "",
    sourceUrl: "https://tbtech.com.vn/",
    quoteValue: defaultSolutionId,
    solutionIds: defaultSolutionId ? [defaultSolutionId] : [],
    industryIds: [],
    capabilityIds: [],
    quoteSolutionId: defaultSolutionId,
    specs: [],
    referencePrice: "",
    referencePriceEn: "",
  };
}

export default function AdminProjectsPage() {
  const { content, setContent, loading, saving, message, error, save } =
    useAdminContent();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);
  const [query, setQuery] = useState("");
  const [solutionFilter, setSolutionFilter] = useState("all");
  const [showSpecEn, setShowSpecEn] = useState(false);

  useEffect(() => {
    if (!content || booted) return;
    setExpandedId(content.projects[0]?.id ?? null);
    setBooted(true);
  }, [content, booted]);

  const visibleIndexes = useMemo(() => {
    if (!content) return [] as number[];
    const q = query.trim().toLowerCase();
    return content.projects
      .map((project, index) => ({ project, index }))
      .filter(({ project }) => {
        if (solutionFilter !== "all") {
          const ids = project.solutionIds?.length
            ? project.solutionIds
            : project.category
              ? [project.category]
              : [];
          if (!ids.includes(solutionFilter)) return false;
        }
        if (!q) return true;
        const hay = [
          project.name,
          project.nameEn,
          project.outcome,
          project.detail,
          project.industry,
          ...(project.solutionIds ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .map(({ index }) => index);
  }, [content, query, solutionFilter]);

  if (loading || !content) {
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Đang tải…</p>
      </AdminShell>
    );
  }

  const data = content;
  const solutionOptions = data.solutions.map((s) => ({
    id: s.id,
    label: s.titleVi,
  }));
  const industryOptions = (data.industries ?? []).map((i) => ({
    id: i.id,
    label: i.titleVi,
  }));
  const capabilityOptions = (data.capabilities ?? []).map((c) => ({
    id: c.id,
    label: c.titleVi,
  }));
  const rfqOptions = [
    ...data.solutions.map((s) => ({ value: s.id, label: s.titleVi })),
    { value: "che-tao-jig", label: "Chế tạo jig" },
    { value: "tu-van", label: "Tư vấn tổng thể / kết hợp nhiều giải pháp" },
  ];
  const defaultSolution = solutionOptions[0]?.id ?? "gia-cong";
  const solutionLabel = (id: string) =>
    data.solutions.find((s) => s.id === id)?.titleVi ?? id;

  function update(index: number, patch: Partial<SiteProject>) {
    const projects = data.projects.map((p, i) => {
      if (i !== index) return p;
      const next = { ...p, ...patch };
      if (patch.solutionIds) {
        const primary = patch.solutionIds[0] ?? next.category;
        next.category = primary;
        if (!patch.quoteSolutionId && !patch.quoteValue) {
          next.quoteSolutionId = primary;
          next.quoteValue = primary;
        }
      }
      if (patch.quoteSolutionId !== undefined) {
        next.quoteValue = patch.quoteSolutionId;
      }
      if (patch.industryIds) {
        const labels = patch.industryIds
          .map(
            (id) =>
              (data.industries ?? []).find((ind) => ind.id === id)?.titleVi,
          )
          .filter(Boolean);
        if (labels.length) next.industry = labels.join(" · ");
      }
      return next;
    });
    setContent({ ...data, projects });
  }

  function remove(index: number) {
    const removed = data.projects[index];
    const projects = data.projects.filter((_, i) => i !== index);
    setContent({ ...data, projects });
    if (expandedId === removed?.id) {
      setExpandedId(projects[0]?.id ?? null);
    }
  }

  function addProject() {
    const next = emptyProject(defaultSolution);
    setContent({
      ...data,
      projects: [next, ...data.projects],
    });
    setExpandedId(next.id);
    setQuery("");
    setSolutionFilter("all");
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Dự án tiêu biểu</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Thẻ thu gọn + lọc theo giải pháp — mở từng dự án để gắn liên kết /
            ảnh / video.
          </p>
        </div>
        <button
          type="button"
          className="h-10 border border-border bg-white px-4 text-sm font-medium hover:border-brand/40"
          onClick={addProject}
        >
          + Thêm dự án
        </button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <input
          className="h-10 border border-input bg-white px-3 text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên / mô tả / giải pháp…"
        />
        <select
          className="h-10 border border-input bg-white px-2.5 text-sm"
          value={solutionFilter}
          onChange={(e) => setSolutionFilter(e.target.value)}
        >
          <option value="all">Tất cả giải pháp</option>
          {solutionOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-2 font-mono text-xs text-muted-foreground">
        Hiển thị {visibleIndexes.length}/{data.projects.length} dự án
      </p>

      <div className="mt-4 space-y-3">
        {visibleIndexes.map((index) => {
          const project = data.projects[index];
          const expanded = expandedId === project.id;
          const linkedSolutions = (
            project.solutionIds?.length
              ? project.solutionIds
              : project.category
                ? [project.category]
                : []
          ).slice(0, 2);
          const badges = [
            ...linkedSolutions.map(solutionLabel),
            ...(project.videoUrl ? ["Video"] : []),
          ];
          return (
            <AdminEntityCard
              key={project.id}
              index={index}
              id={project.id}
              title={project.name}
              imageSrc={project.image}
              badges={badges}
              meta={`${project.industryIds?.length ?? 0} ngành`}
              expanded={expanded}
              onToggle={() =>
                setExpandedId((prev) =>
                  prev === project.id ? null : project.id,
                )
              }
              onDelete={() => remove(index)}
            >
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Tên dự án VI
                  </label>
                  <input
                    className="h-10 w-full border border-input px-2.5 text-sm"
                    value={project.name}
                    onChange={(e) => update(index, { name: e.target.value })}
                    placeholder="Tên dự án"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Name EN (tuỳ chọn)
                  </label>
                  <input
                    className="h-10 w-full border border-input px-2.5 text-sm"
                    value={project.nameEn ?? ""}
                    onChange={(e) => update(index, { nameEn: e.target.value })}
                    placeholder="English name"
                  />
                </div>
                <textarea
                  className="min-h-16 border border-input px-2.5 py-2 text-sm md:col-span-2"
                  value={project.outcome}
                  onChange={(e) => update(index, { outcome: e.target.value })}
                  placeholder="Tóm tắt kết quả"
                />
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Mô tả kỹ thuật dự án
                  </label>
                  <textarea
                    className="min-h-16 w-full border border-input px-2.5 py-2 text-sm"
                    value={project.detail}
                    onChange={(e) => update(index, { detail: e.target.value })}
                    placeholder="Mô tả kỹ thuật dự án"
                  />
                </div>

                <div className="space-y-2 border border-border bg-mist2/40 p-3 md:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      Thông số kỹ thuật (tùy chọn)
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={showSpecEn}
                        onChange={(e) => setShowSpecEn(e.target.checked)}
                        className="size-3.5 accent-brand"
                      />
                      Hiện trường EN
                    </label>
                  </div>
                  <p className="text-[0.7rem] text-muted-foreground">
                    Tự ẩn ngoài website nếu để trống.
                  </p>
                  <div className="space-y-2">
                    {(project.specs ?? []).map((row, rowIndex) => (
                      <div
                        key={`spec-${project.id}-${rowIndex}`}
                        className="grid gap-2 border border-border bg-white p-2 sm:grid-cols-[1fr_1fr_auto]"
                      >
                        <input
                          className="h-9 border border-input px-2 text-sm"
                          value={row.label}
                          onChange={(e) => {
                            const specs = [...(project.specs ?? [])];
                            specs[rowIndex] = {
                              ...specs[rowIndex],
                              label: e.target.value,
                            };
                            update(index, { specs });
                          }}
                          placeholder="Nhãn"
                          aria-label="Nhãn thông số"
                        />
                        <input
                          className="h-9 border border-input px-2 text-sm"
                          value={row.value}
                          onChange={(e) => {
                            const specs = [...(project.specs ?? [])];
                            specs[rowIndex] = {
                              ...specs[rowIndex],
                              value: e.target.value,
                            };
                            update(index, { specs });
                          }}
                          placeholder="Giá trị"
                          aria-label="Giá trị thông số"
                        />
                        <button
                          type="button"
                          className="h-9 border border-border px-2.5 text-xs text-muted-foreground hover:border-destructive hover:text-destructive"
                          onClick={() => {
                            const specs = (project.specs ?? []).filter(
                              (_, i) => i !== rowIndex,
                            );
                            update(index, { specs });
                          }}
                          aria-label="Xóa thông số"
                        >
                          Xóa
                        </button>
                        {showSpecEn ? (
                          <>
                            <input
                              className="h-9 border border-input px-2 text-sm"
                              value={row.labelEn ?? ""}
                              onChange={(e) => {
                                const specs = [...(project.specs ?? [])];
                                specs[rowIndex] = {
                                  ...specs[rowIndex],
                                  labelEn: e.target.value,
                                };
                                update(index, { specs });
                              }}
                              placeholder="Label EN"
                              aria-label="Label EN"
                            />
                            <input
                              className="h-9 border border-input px-2 text-sm sm:col-span-2"
                              value={row.valueEn ?? ""}
                              onChange={(e) => {
                                const specs = [...(project.specs ?? [])];
                                specs[rowIndex] = {
                                  ...specs[rowIndex],
                                  valueEn: e.target.value,
                                };
                                update(index, { specs });
                              }}
                              placeholder="Value EN"
                              aria-label="Value EN"
                            />
                          </>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="h-9 border border-border bg-white px-3 text-xs font-medium hover:border-brand/40"
                    onClick={() =>
                      update(index, {
                        specs: [
                          ...(project.specs ?? []),
                          { label: "", value: "" },
                        ],
                      })
                    }
                  >
                    + Thêm thông số
                  </button>
                </div>

                <div className="space-y-2 border border-border bg-mist2/40 p-3 md:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Mức đầu tư tham khảo (tùy chọn)
                  </label>
                  <input
                    className="h-10 w-full border border-input bg-white px-2.5 text-sm"
                    value={project.referencePrice ?? ""}
                    onChange={(e) =>
                      update(index, { referencePrice: e.target.value })
                    }
                    placeholder="VD: 450–680 triệu VNĐ (tùy cấu hình)"
                  />
                  {showSpecEn ? (
                    <input
                      className="h-10 w-full border border-input bg-white px-2.5 text-sm"
                      value={project.referencePriceEn ?? ""}
                      onChange={(e) =>
                        update(index, { referencePriceEn: e.target.value })
                      }
                      placeholder="Indicative budget EN (optional)"
                    />
                  ) : null}
                  <p className="text-[0.7rem] text-muted-foreground">
                    Tự ẩn nếu để trống; ngoài website luôn kèm ghi chú chỉ mang
                    tính tham khảo tùy cấu hình thực tế.
                  </p>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Giải pháp mặc định cho form RFQ
                  </label>
                  <select
                    className="h-10 w-full border border-input bg-white px-2.5 text-sm"
                    value={
                      project.quoteSolutionId ||
                      project.quoteValue ||
                      project.solutionIds?.[0] ||
                      ""
                    }
                    onChange={(e) =>
                      update(index, {
                        quoteSolutionId: e.target.value,
                        quoteValue: e.target.value,
                      })
                    }
                  >
                    {rfqOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  className="h-10 border border-input px-2.5 text-sm md:col-span-2"
                  value={project.sourceUrl}
                  onChange={(e) => update(index, { sourceUrl: e.target.value })}
                  placeholder="URL tham chiếu (https://…)"
                />
              </div>

              <div className="mt-4 space-y-4">
                <RelationChecklist
                  label="Giải pháp liên kết"
                  options={solutionOptions}
                  value={
                    project.solutionIds?.length
                      ? project.solutionIds
                      : project.category
                        ? [project.category]
                        : []
                  }
                  onChange={(solutionIds) => update(index, { solutionIds })}
                />
                <RelationChecklist
                  label="Ngành liên kết"
                  options={industryOptions}
                  value={project.industryIds ?? []}
                  onChange={(industryIds) => update(index, { industryIds })}
                  emptyHint="Chưa có ngành — tạo ở /admin/industries."
                />
                <RelationChecklist
                  label="Năng lực liên kết"
                  options={capabilityOptions}
                  value={project.capabilityIds ?? []}
                  onChange={(capabilityIds) =>
                    update(index, { capabilityIds })
                  }
                  emptyHint="Chưa có năng lực — tạo ở /admin/capabilities."
                />
              </div>

              <div className="mt-4">
                <ImageField
                  label="Ảnh dự án"
                  value={project.image}
                  onChange={(url) => update(index, { image: url })}
                  aspectRatio={IMAGE_SLOTS.project.aspectRatio}
                  recommendedWidth={IMAGE_SLOTS.project.recommendedWidth}
                  recommendedHeight={IMAGE_SLOTS.project.recommendedHeight}
                  slotLabel={IMAGE_SLOTS.project.label}
                  imageFit={project.imageFit}
                  imagePosition={project.imagePosition}
                  onDisplayChange={({ imageFit, imagePosition }) =>
                    update(index, { imageFit, imagePosition })
                  }
                />
              </div>
              <input
                className="mt-3 h-10 w-full border border-input px-2.5 text-sm"
                value={project.imageAlt}
                onChange={(e) => update(index, { imageAlt: e.target.value })}
                placeholder="Alt ảnh"
              />
              <ProjectVideoField
                videoUrl={project.videoUrl}
                videoCaption={project.videoCaption}
                poster={project.image}
                onChange={(next) => update(index, next)}
              />
            </AdminEntityCard>
          );
        })}
        {visibleIndexes.length === 0 ? (
          <p className="border border-dashed border-border bg-white p-6 text-sm text-muted-foreground">
            Không có dự án khớp bộ lọc.
          </p>
        ) : null}
      </div>

      <div className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center gap-3 border border-border bg-white/95 p-4 shadow-sm backdrop-blur">
        <button
          type="button"
          disabled={saving}
          onClick={() => void save(data)}
          className="h-10 bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
        >
          {saving ? "Đang lưu…" : "Lưu dự án"}
        </button>
        {message ? <p className="text-sm text-brand-deep">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </AdminShell>
  );
}
