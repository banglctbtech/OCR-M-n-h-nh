"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_WHITELISTS,
  createNamedRegion,
  newPairId,
  sampleLayeringTemplate,
  type NamedRegion,
  type RegionOcrReading,
  type RegionPair,
  type RegionTemplate,
} from "@/lib/ocr/regions";
import {
  exportTemplateJson,
  importTemplateJson,
  loadActiveTemplate,
  loadTemplates,
  saveActiveTemplate,
  saveTemplates,
} from "@/lib/ocr/templates";
import {
  buildPairDrafts,
  markAccepted,
  updateStability,
  type StabilityState,
} from "@/lib/ocr/pairing";
import { cn } from "@/lib/utils";

type Props = {
  regions: NamedRegion[];
  pairs: RegionPair[];
  selectedId: string | null;
  readings: RegionOcrReading[];
  onRegionsChange: (regions: NamedRegion[]) => void;
  onPairsChange: (pairs: RegionPair[]) => void;
  onSelect: (id: string | null) => void;
  onTemplateName?: (name: string) => void;
  stability: StabilityState;
  onStabilityChange: (s: StabilityState) => void;
  onAcceptRecord: (draft: {
    layer: string;
    value_id: string;
    label_confidence: number;
    value_confidence: number;
  }) => void;
};

export function RegionWorkspace({
  regions,
  pairs,
  selectedId,
  readings,
  onRegionsChange,
  onPairsChange,
  onSelect,
  onTemplateName,
  stability,
  onStabilityChange,
  onAcceptRecord,
}: Props) {
  const [templates, setTemplates] = useState<RegionTemplate[]>([]);
  const [templateName, setTemplateName] = useState("Mẫu của tôi");
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = regions.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    setTemplates(loadTemplates());
    const active = loadActiveTemplate();
    if (active) {
      onRegionsChange(active.regions);
      onPairsChange(active.pairs);
      setTemplateName(active.name);
      onTemplateName?.(active.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once
  }, []);

  const drafts = useMemo(
    () => buildPairDrafts(pairs, regions, readings, stability),
    [pairs, regions, readings, stability],
  );

  useEffect(() => {
    // Advance stability from latest readings for each pair
    let next = stability;
    let changed = false;
    for (const pair of pairs) {
      const valueReading = readings.find((r) => r.regionId === pair.valueRegionId);
      const value = valueReading?.text || "";
      const result = updateStability(
        next,
        pair.id,
        value,
        pair.stableCount,
      );
      if (result.hits !== (next[pair.id]?.hits ?? 0) || result.state[pair.id]?.value !== next[pair.id]?.value) {
        next = result.state;
        changed = true;
      }
    }
    if (changed) onStabilityChange(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readings, pairs]);

  useEffect(() => {
    for (const d of drafts) {
      if (!d.ready || d.emptyValue || d.invalidValue) continue;
      onAcceptRecord({
        layer: d.layer,
        value_id: d.id,
        label_confidence: d.labelConfidence,
        value_confidence: d.valueConfidence,
      });
      onStabilityChange(markAccepted(stability, d.pairId, d.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts]);

  const persistActive = (regs: NamedRegion[], p: RegionPair[], name: string) => {
    const tpl: RegionTemplate = {
      version: 1,
      name,
      updatedAt: Date.now(),
      regions: regs,
      pairs: p,
    };
    saveActiveTemplate(tpl);
  };

  const updateSelected = (patch: Partial<NamedRegion>) => {
    if (!selected) return;
    const next = regions.map((r) =>
      r.id === selected.id ? { ...r, ...patch } : r,
    );
    onRegionsChange(next);
    persistActive(next, pairs, templateName);
  };

  const saveNamedTemplate = () => {
    const tpl: RegionTemplate = {
      version: 1,
      name: templateName || "Mẫu",
      updatedAt: Date.now(),
      regions,
      pairs,
    };
    const next = [tpl, ...templates.filter((t) => t.name !== tpl.name)].slice(
      0,
      20,
    );
    setTemplates(next);
    saveTemplates(next);
    saveActiveTemplate(tpl);
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white/80 p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-slate-500">
          Tên mẫu vùng
          <input
            value={templateName}
            onChange={(e) => {
              setTemplateName(e.target.value);
              onTemplateName?.(e.target.value);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={saveNamedTemplate}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white"
        >
          Lưu mẫu (local)
        </button>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([exportTemplateJson({
              version: 1,
              name: templateName,
              updatedAt: Date.now(),
              regions,
              pairs,
            })], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${templateName || "ocr-template"}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          Export JSON
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          Import JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const tpl = importTemplateJson(await file.text());
              onRegionsChange(tpl.regions);
              onPairsChange(tpl.pairs);
              setTemplateName(tpl.name);
              saveActiveTemplate(tpl);
            } catch (err) {
              alert(err instanceof Error ? err.message : "Import lỗi");
            }
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => {
            const tpl = sampleLayeringTemplate();
            onRegionsChange(tpl.regions);
            onPairsChange(tpl.pairs);
            setTemplateName(tpl.name);
            saveActiveTemplate(tpl);
          }}
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          Nạp mẫu Layering
        </button>
        {templates.length ? (
          <select
            className="rounded-lg border border-slate-200 px-2 py-2 text-sm"
            defaultValue=""
            onChange={(e) => {
              const tpl = templates.find((t) => t.name === e.target.value);
              if (!tpl) return;
              onRegionsChange(tpl.regions);
              onPairsChange(tpl.pairs);
              setTemplateName(tpl.name);
              saveActiveTemplate(tpl);
            }}
          >
            <option value="" disabled>
              Mẫu đã lưu…
            </option>
            {templates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <p className="text-xs text-slate-500">
        Kéo trên preview để vẽ nhiều vùng · click để chọn · kéo góc để resize ·
        mẫu lưu localStorage (Cursor preview có thể mất sau khi refresh host;
        self-host SQLite dùng cho bản ghi DB).
      </p>

      {selected ? (
        <div className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs text-slate-500">
            Tên vùng
            <input
              className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm"
              value={selected.name}
              onChange={(e) => updateSelected({ name: e.target.value })}
            />
          </label>
          <label className="text-xs text-slate-500">
            Vai trò
            <select
              className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm"
              value={selected.role}
              onChange={(e) =>
                updateSelected({
                  role: e.target.value as NamedRegion["role"],
                })
              }
            >
              <option value="label">Nhãn (label)</option>
              <option value="value">Giá trị (value)</option>
              <option value="other">Khác</option>
            </select>
          </label>
          <label className="text-xs text-slate-500">
            PSM
            <select
              className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm"
              value={selected.psm}
              onChange={(e) =>
                updateSelected({
                  psm: e.target.value as NamedRegion["psm"],
                })
              }
            >
              <option value="single_line">Một dòng</option>
              <option value="block">Khối chữ</option>
            </select>
          </label>
          <label className="text-xs text-slate-500 sm:col-span-2">
            Whitelist charset
            <input
              className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 font-mono text-sm"
              value={selected.whitelist}
              onChange={(e) => updateSelected({ whitelist: e.target.value })}
              placeholder="Để trống = tất cả"
            />
            <span className="mt-1 flex flex-wrap gap-1">
              {Object.entries(DEFAULT_WHITELISTS).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-600 ring-1 ring-slate-200"
                  onClick={() => updateSelected({ whitelist: v })}
                >
                  {k}
                </button>
              ))}
            </span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={selected.grayscale}
              onChange={(e) => updateSelected({ grayscale: e.target.checked })}
            />
            Xám hóa
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={selected.contrast}
              onChange={(e) => updateSelected({ contrast: e.target.checked })}
            />
            Tương phản
          </label>
          <button
            type="button"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            onClick={() => {
              const next = regions.filter((r) => r.id !== selected.id);
              const nextPairs = pairs.filter(
                (p) =>
                  p.labelRegionId !== selected.id &&
                  p.valueRegionId !== selected.id,
              );
              onRegionsChange(next);
              onPairsChange(nextPairs);
              onSelect(null);
              persistActive(next, nextPairs, templateName);
            }}
          >
            Xóa vùng
          </button>
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Chưa chọn vùng — kéo trên video để tạo, hoặc nạp mẫu Layering.
        </p>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">
            Ghép cặp nhãn ↔ giá trị
          </h3>
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
            onClick={() => {
              const labels = regions.filter((r) => r.role === "label");
              const values = regions.filter((r) => r.role === "value");
              if (!labels.length || !values.length) {
                const a = createNamedRegion({
                  name: "2Layer",
                  role: "label",
                  x: 0.1,
                  y: 0.4,
                  width: 0.1,
                  height: 0.06,
                });
                const b = createNamedRegion({
                  name: "2Layer_ID",
                  role: "value",
                  x: 0.28,
                  y: 0.4,
                  width: 0.2,
                  height: 0.06,
                  whitelist: DEFAULT_WHITELISTS.layerId,
                });
                const nextRegs = [...regions, a, b];
                const nextPairs = [
                  ...pairs,
                  {
                    id: newPairId(),
                    labelRegionId: a.id,
                    valueRegionId: b.id,
                    valueRegex: "^C\\d{9}$",
                    stableCount: 2,
                  },
                ];
                onRegionsChange(nextRegs);
                onPairsChange(nextPairs);
                persistActive(nextRegs, nextPairs, templateName);
                return;
              }
              const nextPairs = [
                ...pairs,
                {
                  id: newPairId(),
                  labelRegionId: labels[0].id,
                  valueRegionId: values[0].id,
                  valueRegex: "^C\\d{9}$",
                  stableCount: 2,
                },
              ];
              onPairsChange(nextPairs);
              persistActive(regions, nextPairs, templateName);
            }}
          >
            + Thêm cặp
          </button>
        </div>
        <div className="space-y-2">
          {pairs.map((pair) => (
            <div
              key={pair.id}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2 sm:grid-cols-5"
            >
              <select
                className="rounded border border-slate-200 px-2 py-1 text-sm"
                value={pair.labelRegionId}
                onChange={(e) => {
                  const next = pairs.map((p) =>
                    p.id === pair.id
                      ? { ...p, labelRegionId: e.target.value }
                      : p,
                  );
                  onPairsChange(next);
                  persistActive(regions, next, templateName);
                }}
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    Label: {r.name}
                  </option>
                ))}
              </select>
              <select
                className="rounded border border-slate-200 px-2 py-1 text-sm"
                value={pair.valueRegionId}
                onChange={(e) => {
                  const next = pairs.map((p) =>
                    p.id === pair.id
                      ? { ...p, valueRegionId: e.target.value }
                      : p,
                  );
                  onPairsChange(next);
                  persistActive(regions, next, templateName);
                }}
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    Value: {r.name}
                  </option>
                ))}
              </select>
              <input
                className="rounded border border-slate-200 px-2 py-1 font-mono text-xs"
                value={pair.valueRegex}
                placeholder="regex"
                onChange={(e) => {
                  const next = pairs.map((p) =>
                    p.id === pair.id
                      ? { ...p, valueRegex: e.target.value }
                      : p,
                  );
                  onPairsChange(next);
                  persistActive(regions, next, templateName);
                }}
              />
              <label className="flex items-center gap-1 text-xs text-slate-600">
                Ổn định
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="w-14 rounded border border-slate-200 px-1 py-1"
                  value={pair.stableCount}
                  onChange={(e) => {
                    const next = pairs.map((p) =>
                      p.id === pair.id
                        ? {
                            ...p,
                            stableCount: Math.max(1, Number(e.target.value) || 1),
                          }
                        : p,
                    );
                    onPairsChange(next);
                    persistActive(regions, next, templateName);
                  }}
                />
              </label>
              <button
                type="button"
                className="text-xs text-red-600"
                onClick={() => {
                  const next = pairs.filter((p) => p.id !== pair.id);
                  onPairsChange(next);
                  persistActive(regions, next, templateName);
                }}
              >
                Xóa cặp
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-800">
          Kết quả theo vùng / cặp
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-400">
              <tr>
                <th className="px-2 py-1">Layer</th>
                <th className="px-2 py-1">ID</th>
                <th className="px-2 py-1">Hits</th>
                <th className="px-2 py-1">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.pairId} className="border-t border-slate-100">
                  <td className="px-2 py-1 font-medium">{d.layer || "—"}</td>
                  <td
                    className={cn(
                      "px-2 py-1 font-mono",
                      d.invalidValue && "text-red-600",
                      d.emptyValue && "text-slate-400",
                    )}
                  >
                    {d.emptyValue ? "(trống)" : d.id}
                  </td>
                  <td className="px-2 py-1">
                    {d.stableHits}
                  </td>
                  <td className="px-2 py-1 text-xs">
                    {d.emptyValue
                      ? "Chờ giá trị"
                      : d.invalidValue
                        ? "Sai regex"
                        : d.ready
                          ? "Sẵn sàng ghi"
                          : "Đang ổn định…"}
                  </td>
                </tr>
              ))}
              {!drafts.length ? (
                <tr>
                  <td colSpan={4} className="px-2 py-3 text-slate-400">
                    Chưa có cặp — thêm cặp nhãn/giá trị.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <ul className="mt-2 space-y-1 text-xs text-slate-500">
          {readings.map((r) => (
            <li key={r.regionId}>
              <span className="font-medium text-slate-700">{r.name}</span>:{" "}
              <span className="font-mono">
                {r.empty ? "(trống)" : r.text}
              </span>{" "}
              · {r.confidence.toFixed(0)}% · {r.durationMs}ms
              {!r.valid ? " · không khớp regex vùng" : ""}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

