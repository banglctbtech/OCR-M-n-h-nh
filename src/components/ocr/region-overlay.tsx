"use client";

import { useCallback, useRef, useState } from "react";

export type Region = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type Props = {
  enabled: boolean;
  region: Region | null;
  onChange: (region: Region | null) => void;
};

/** Drag-to-select crop region over a preview (normalized 0–1). */
export function RegionOverlay({ enabled, region, onChange }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const toNorm = useCallback((clientX: number, clientY: number) => {
    const el = rootRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!enabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toNorm(e.clientX, e.clientY);
    startRef.current = p;
    setDragging(true);
    onChange({ x: p.x, y: p.y, width: 0, height: 0 });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!enabled || !dragging || !startRef.current) return;
    const p = toNorm(e.clientX, e.clientY);
    const x = Math.min(startRef.current.x, p.x);
    const y = Math.min(startRef.current.y, p.y);
    const width = Math.abs(p.x - startRef.current.x);
    const height = Math.abs(p.y - startRef.current.y);
    onChange({ x, y, width, height });
  };

  const onPointerUp = () => {
    setDragging(false);
    startRef.current = null;
    if (region && (region.width < 0.02 || region.height < 0.02)) {
      onChange(null);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`absolute inset-0 z-10 ${enabled ? "cursor-crosshair" : "pointer-events-none"}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {region && region.width > 0 && region.height > 0 ? (
        <div
          className="absolute border-2 border-sky-400 bg-sky-400/15 shadow-[0_0_0_9999px_rgba(8,15,24,0.45)]"
          style={{
            left: `${region.x * 100}%`,
            top: `${region.y * 100}%`,
            width: `${region.width * 100}%`,
            height: `${region.height * 100}%`,
          }}
        />
      ) : null}
    </div>
  );
}
