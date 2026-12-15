"use client";

import { useRef, useState } from "react";
import type { NamedRegion } from "@/lib/ocr/regions";
import { createNamedRegion } from "@/lib/ocr/regions";
import { cn } from "@/lib/utils";

type Props = {
  enabled: boolean;
  regions: NamedRegion[];
  selectedId: string | null;
  readings?: Record<string, string>;
  onChange: (regions: NamedRegion[]) => void;
  onSelect: (id: string | null) => void;
};

type DragMode =
  | { type: "create"; x0: number; y0: number }
  | { type: "move"; id: string; ox: number; oy: number; start: NamedRegion }
  | {
      type: "resize";
      id: string;
      corner: "se";
      start: NamedRegion;
    };

export function MultiRegionOverlay({
  enabled,
  regions,
  selectedId,
  readings,
  onChange,
  onSelect,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragMode | null>(null);

  const toNorm = (clientX: number, clientY: number) => {
    const el = rootRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  const onPointerDownBg = (e: React.PointerEvent) => {
    if (!enabled) return;
    if ((e.target as HTMLElement).dataset.region) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toNorm(e.clientX, e.clientY);
    setDrag({ type: "create", x0: p.x, y0: p.y });
    onSelect(null);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!enabled || !drag) return;
    const p = toNorm(e.clientX, e.clientY);
    if (drag.type === "create") {
      const x = Math.min(drag.x0, p.x);
      const y = Math.min(drag.y0, p.y);
      const width = Math.abs(p.x - drag.x0);
      const height = Math.abs(p.y - drag.y0);
      // Preview via temporary region id __draft
      const draft = createNamedRegion({
        name: "…",
        x,
        y,
        width,
        height,
      });
      draft.id = "__draft";
      onChange([...regions.filter((r) => r.id !== "__draft"), draft]);
      return;
    }
    if (drag.type === "move") {
      const dx = p.x - drag.ox;
      const dy = p.y - drag.oy;
      onChange(
        regions.map((r) =>
          r.id === drag.id
            ? {
                ...r,
                x: clamp01(drag.start.x + dx, drag.start.width),
                y: clamp01(drag.start.y + dy, drag.start.height),
              }
            : r,
        ),
      );
      return;
    }
    if (drag.type === "resize") {
      const width = Math.max(0.02, p.x - drag.start.x);
      const height = Math.max(0.02, p.y - drag.start.y);
      onChange(
        regions.map((r) =>
          r.id === drag.id
            ? {
                ...r,
                width: Math.min(width, 1 - drag.start.x),
                height: Math.min(height, 1 - drag.start.y),
              }
            : r,
        ),
      );
    }
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.type === "create") {
      const draft = regions.find((r) => r.id === "__draft");
      if (draft && draft.width >= 0.02 && draft.height >= 0.02) {
        const next = createNamedRegion({
          x: draft.x,
          y: draft.y,
          width: draft.width,
          height: draft.height,
          name: `Vùng ${regions.filter((r) => r.id !== "__draft").length + 1}`,
        });
        onChange([...regions.filter((r) => r.id !== "__draft"), next]);
        onSelect(next.id);
      } else {
        onChange(regions.filter((r) => r.id !== "__draft"));
      }
    }
    setDrag(null);
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "absolute inset-0 z-10",
        enabled ? "cursor-crosshair" : "pointer-events-none",
      )}
      onPointerDown={onPointerDownBg}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {regions.map((region) => {
        const selected = region.id === selectedId;
        const reading = readings?.[region.id];
        return (
          <div
            key={region.id}
            data-region={region.id}
            className={cn(
              "absolute border-2 bg-black/10",
              selected ? "ring-2 ring-white/80" : "",
            )}
            style={{
              left: `${region.x * 100}%`,
              top: `${region.y * 100}%`,
              width: `${region.width * 100}%`,
              height: `${region.height * 100}%`,
              borderColor: region.color,
            }}
            onPointerDown={(e) => {
              if (!enabled) return;
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = toNorm(e.clientX, e.clientY);
              onSelect(region.id);
              setDrag({
                type: "move",
                id: region.id,
                ox: p.x,
                oy: p.y,
                start: region,
              });
            }}
          >
            <span
              className="absolute -top-5 left-0 max-w-full truncate rounded px-1 text-[10px] font-medium text-white"
              style={{ background: region.color }}
            >
              {region.name}
              {reading ? `: ${reading}` : ""}
            </span>
            {enabled && selected ? (
              <button
                type="button"
                aria-label="Resize"
                className="absolute -bottom-1.5 -right-1.5 size-3 cursor-se-resize rounded-sm bg-white shadow"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ type: "resize", id: region.id, corner: "se", start: region });
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function clamp01(start: number, size: number): number {
  return Math.min(Math.max(0, start), 1 - size);
}
