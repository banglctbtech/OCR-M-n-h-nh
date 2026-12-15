"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ASPECT_PRESETS,
  type AspectPresetId,
} from "@/lib/content/image-display";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fresh file from disk (preferred). */
  sourceFile?: File | null;
  /** Existing CMS image URL for re-crop. */
  sourceUrl?: string | null;
  slotAspectRatio: number;
  slotLabel: string;
  recommendedWidth: number;
  recommendedHeight: number;
  onComplete: (file: File) => void;
};

type LoadedSource = {
  element: HTMLImageElement | ImageBitmap;
  width: number;
  height: number;
  originalFile: File | null;
  hasAlpha: boolean;
};

const MAX_EDGE = 1600;
const QUALITY = 0.88;

async function blobHasAlpha(blob: Blob): Promise<boolean> {
  if (blob.type === "image/jpeg") return false;
  if (blob.type === "image/png" || blob.type === "image/webp" || blob.type === "image/gif") {
    return true;
  }
  return false;
}

/**
 * Load image pixels without tainting the canvas.
 * Same-origin `/images`, `/uploads`, `/api/uploads` are fetched as blobs.
 */
async function loadSource(opts: {
  file?: File | null;
  url?: string | null;
}): Promise<LoadedSource> {
  if (opts.file) {
    const bitmap = await createImageBitmap(opts.file);
    return {
      element: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      originalFile: opts.file,
      hasAlpha: await blobHasAlpha(opts.file),
    };
  }

  const rawUrl = opts.url?.trim() ?? "";
  if (!rawUrl) throw new Error("Không có ảnh để cắt.");

  let fetchUrl = rawUrl;
  if (rawUrl.startsWith("/")) {
    fetchUrl = `${window.location.origin}${rawUrl}`;
  }

  const res = await fetch(fetchUrl, { credentials: "same-origin", mode: "cors" });
  if (!res.ok) {
    throw new Error("Không tải được ảnh để cắt. Thử tải lại file từ máy.");
  }
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);
  const name =
    rawUrl.split("/").pop()?.split("?")[0] || `image-${Date.now()}.jpg`;
  const originalFile = new File([blob], name, {
    type: blob.type || "image/jpeg",
  });
  return {
    element: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    originalFile,
    hasAlpha: await blobHasAlpha(blob),
  };
}

function exportCrop(params: {
  source: LoadedSource;
  aspectRatio: number;
  zoom: number;
  panX: number;
  panY: number;
}): Promise<File> {
  const { source, aspectRatio, zoom, panX, panY } = params;
  const iw = source.width;
  const ih = source.height;

  // Source crop rectangle that maps to the frame (cover at zoom=1).
  let cropW: number;
  let cropH: number;
  if (iw / ih > aspectRatio) {
    cropH = ih / zoom;
    cropW = cropH * aspectRatio;
  } else {
    cropW = iw / zoom;
    cropH = cropW / aspectRatio;
  }

  // Pan is in normalized [-1,1] of remaining slack
  const maxPanX = Math.max(0, (iw - cropW) / 2);
  const maxPanY = Math.max(0, (ih - cropH) / 2);
  const sx = iw / 2 - cropW / 2 + panX * maxPanX;
  const sy = ih / 2 - cropH / 2 + panY * maxPanY;

  let outW = Math.round(cropW);
  let outH = Math.round(cropH);
  const longEdge = Math.max(outW, outH);
  if (longEdge > MAX_EDGE) {
    const scale = MAX_EDGE / longEdge;
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Canvas không khả dụng."));

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    source.element as CanvasImageSource,
    sx,
    sy,
    cropW,
    cropH,
    0,
    0,
    outW,
    outH,
  );

  const preferLossless = source.hasAlpha;
  const mime = preferLossless ? "image/webp" : "image/jpeg";
  const ext = preferLossless ? "webp" : "jpg";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Không xuất được ảnh đã cắt."));
          return;
        }
        resolve(
          new File([blob], `crop-${Date.now()}.${ext}`, {
            type: blob.type || mime,
          }),
        );
      },
      mime,
      QUALITY,
    );
  });
}

export function ImageCropDialog({
  open,
  onOpenChange,
  sourceFile,
  sourceUrl,
  slotAspectRatio,
  slotLabel,
  recommendedWidth,
  recommendedHeight,
  onComplete,
}: Props) {
  const [source, setSource] = useState<LoadedSource | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preset, setPreset] = useState<AspectPresetId>("slot");
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const dragRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const aspectRatio = useMemo(() => {
    if (preset === "slot") return slotAspectRatio;
    if (preset === "original" && source) {
      return source.width / Math.max(1, source.height);
    }
    const found = ASPECT_PRESETS.find((p) => p.id === preset);
    if (found && "ratio" in found && typeof found.ratio === "number") {
      return found.ratio;
    }
    return slotAspectRatio;
  }, [preset, slotAspectRatio, source]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadError("");
    setSource(null);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setPreset("slot");
    setBusy(false);

    (async () => {
      try {
        const loaded = await loadSource({ file: sourceFile, url: sourceUrl });
        if (!cancelled) setSource(loaded);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Không tải được ảnh.",
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, sourceFile, sourceUrl]);

  const previewStyle = useMemo(() => {
    if (!source) return null;
    const iw = source.width;
    const ih = source.height;
    let cropW: number;
    let cropH: number;
    if (iw / ih > aspectRatio) {
      cropH = ih / zoom;
      cropW = cropH * aspectRatio;
    } else {
      cropW = iw / zoom;
      cropH = cropW / aspectRatio;
    }
    const maxPanX = Math.max(0, (iw - cropW) / 2);
    const maxPanY = Math.max(0, (ih - cropH) / 2);
    const sx = iw / 2 - cropW / 2 + panX * maxPanX;
    const sy = ih / 2 - cropH / 2 + panY * maxPanY;

    // CSS: scale image so cropW maps to 100% of frame width
    const scale = 100 / (cropW / iw); // percent of frame
    const left = (-sx / cropW) * 100;
    const top = (-sy / cropH) * 100;

    return {
      width: `${scale}%`,
      height: "auto",
      left: `${left}%`,
      top: `${top}%`,
      maxWidth: "none",
    } as const;
  }, [source, aspectRatio, zoom, panX, panY]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, panX, panY };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.x) / Math.max(1, rect.width);
    const dy = (e.clientY - dragRef.current.y) / Math.max(1, rect.height);
    // Dragging image right → pan negative (show left side)
    setPanX(Math.max(-1, Math.min(1, dragRef.current.panX - dx * 2)));
    setPanY(Math.max(-1, Math.min(1, dragRef.current.panY - dy * 2)));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const applyCrop = useCallback(async () => {
    if (!source) return;
    setBusy(true);
    setLoadError("");
    try {
      const file = await exportCrop({
        source,
        aspectRatio,
        zoom,
        panX,
        panY,
      });
      onComplete(file);
      onOpenChange(false);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Xuất ảnh thất bại.");
    } finally {
      setBusy(false);
    }
  }, [source, aspectRatio, zoom, panX, panY, onComplete, onOpenChange]);

  const useOriginal = useCallback(() => {
    if (!source?.originalFile) {
      setLoadError("Không có file gốc để dùng.");
      return;
    }
    onComplete(source.originalFile);
    onOpenChange(false);
  }, [source, onComplete, onOpenChange]);

  const objectUrl = useMemo(() => {
    if (!source?.originalFile) return null;
    return URL.createObjectURL(source.originalFile);
  }, [source]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto rounded-none border border-border bg-white p-0 sm:max-w-2xl"
        showCloseButton
      >
        <div className="space-y-4 p-5 md:p-6">
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="font-display text-xl font-semibold text-steel">
              Cắt / chỉnh ảnh
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {slotLabel}. Gợi ý kích thước: {recommendedWidth}×
              {recommendedHeight}px. Kéo để dịch ảnh, dùng thanh zoom.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-1.5">
            {ASPECT_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPreset(item.id);
                  setPanX(0);
                  setPanY(0);
                  setZoom(1);
                }}
                className={cn(
                  "border px-2.5 py-1 text-xs font-medium transition",
                  preset === item.id
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-card text-steel hover:border-brand/40",
                )}
              >
                {item.id === "slot" ? `Theo khung (${formatRatio(slotAspectRatio)})` : item.label}
              </button>
            ))}
          </div>

          <div
            ref={frameRef}
            className="relative mx-auto w-full max-w-lg cursor-grab touch-none overflow-hidden border border-border bg-[#0C161D] active:cursor-grabbing"
            style={{ aspectRatio: String(aspectRatio) }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {objectUrl && previewStyle ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={objectUrl}
                alt=""
                draggable={false}
                className="pointer-events-none absolute select-none"
                style={previewStyle}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-white/70">
                {loadError || "Đang tải ảnh…"}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/30" />
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between text-sm text-steel">
              <span>Zoom</span>
              <span className="font-mono text-xs text-muted-foreground">
                {zoom.toFixed(2)}×
              </span>
            </label>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-[var(--brand,#1F7A4D)]"
              disabled={!source}
            />
          </div>

          {loadError ? (
            <p className="text-sm text-destructive" role="alert">
              {loadError}
            </p>
          ) : null}

          <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0 sm:justify-between">
            <button
              type="button"
              onClick={useOriginal}
              disabled={!source || busy}
              className="h-10 border border-border px-3 text-sm text-steel hover:border-brand/40 disabled:opacity-60"
            >
              Dùng ảnh gốc không cắt
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-10 border border-border px-4 text-sm"
                disabled={busy}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void applyCrop()}
                disabled={!source || busy}
                className="h-10 bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-70"
              >
                {busy ? "Đang xuất…" : "Áp dụng vùng cắt"}
              </button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatRatio(ratio: number): string {
  const known: [number, string][] = [
    [16 / 9, "16:9"],
    [16 / 10, "16:10"],
    [4 / 3, "4:3"],
    [4 / 5, "4:5"],
    [5 / 4, "5:4"],
    [1, "1:1"],
  ];
  for (const [value, label] of known) {
    if (Math.abs(value - ratio) < 0.02) return label;
  }
  return ratio.toFixed(2);
}
