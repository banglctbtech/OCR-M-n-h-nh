"use client";

import { useRef, useState } from "react";
import { ImageCropDialog } from "@/components/admin/image-crop-dialog";
import {
  POSITION_ANCHORS,
  imageFrameSurfaceClass,
  imageObjectClassName,
  resolveImageFit,
  resolveImagePosition,
} from "@/lib/content/image-display";
import type { ImageFit } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  aspectRatio: number;
  recommendedWidth: number;
  recommendedHeight: number;
  slotLabel: string;
  imageFit?: ImageFit;
  imagePosition?: string;
  onDisplayChange?: (next: {
    imageFit: ImageFit;
    imagePosition: string;
  }) => void;
};

export function ImageField({
  label,
  value,
  onChange,
  aspectRatio,
  recommendedWidth,
  recommendedHeight,
  slotLabel,
  imageFit,
  imagePosition,
  onDisplayChange,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropUrl, setCropUrl] = useState<string | null>(null);

  const fit = resolveImageFit(imageFit);
  const position = resolveImagePosition(imagePosition);

  async function uploadFile(file: File) {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  function openCropForFile(file: File) {
    setCropFile(file);
    setCropUrl(null);
    setCropOpen(true);
  }

  function openCropForExisting() {
    if (!value) return;
    setCropFile(null);
    setCropUrl(value);
    setCropOpen(true);
  }

  function onFilePicked(file: File | null) {
    if (!file) return;
    openCropForFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function patchDisplay(next: Partial<{ imageFit: ImageFit; imagePosition: string }>) {
    onDisplayChange?.({
      imageFit: next.imageFit ?? fit,
      imagePosition: next.imagePosition ?? position,
    });
  }

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="w-full max-w-sm space-y-2">
          <p className="font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
            Xem trước khung {slotLabel}
          </p>
          <div
            className={cn(
              "relative w-full overflow-hidden border border-border",
              imageFrameSurfaceClass(fit),
            )}
            style={{ aspectRatio: String(aspectRatio) }}
          >
            {value ? (
              // Native <img> — next/image lazy loading left many admin
              // previews blank in long scrolled lists / Playwright shots.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value}
                alt=""
                loading="eager"
                decoding="async"
                className={cn(
                  "absolute inset-0 h-full w-full",
                  imageObjectClassName(fit),
                )}
                style={{ objectPosition: position }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Chưa có ảnh
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Gợi ý: {recommendedWidth}×{recommendedHeight}px
          </p>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-full border border-input bg-white px-2.5 text-sm"
            placeholder="/images/... hoặc /api/uploads/..."
          />

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center border border-border bg-card px-3 py-2 text-sm hover:border-brand/40">
              {busy ? "Đang tải…" : "Tải ảnh lên"}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
                onChange={(e) => onFilePicked(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="button"
              disabled={!value || busy}
              onClick={openCropForExisting}
              className="border border-border bg-card px-3 py-2 text-sm hover:border-brand/40 disabled:opacity-50"
            >
              Cắt / chỉnh ảnh
            </button>
          </div>

          {onDisplayChange ? (
            <div className="space-y-3 border border-border bg-[#F8FAFB] p-3">
              <p className="text-sm font-medium text-steel">Chế độ hiển thị</p>
              <div className="flex flex-wrap gap-2">
                <ModeButton
                  active={fit === "cover"}
                  onClick={() => patchDisplay({ imageFit: "cover" })}
                  label="Lấp đầy khung"
                  hint="cover"
                />
                <ModeButton
                  active={fit === "contain"}
                  onClick={() => patchDisplay({ imageFit: "contain" })}
                  label="Hiển thị trọn ảnh"
                  hint="contain"
                />
              </div>

              {fit === "cover" ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Căn vị trí ảnh (điểm tiêu)
                  </p>
                  <div className="grid w-max grid-cols-3 gap-1">
                    {POSITION_ANCHORS.map((anchor) => (
                      <button
                        key={anchor.value}
                        type="button"
                        title={anchor.label}
                        onClick={() =>
                          patchDisplay({ imagePosition: anchor.value })
                        }
                        className={cn(
                          "h-8 w-8 border text-[0.65rem]",
                          position === anchor.value
                            ? "border-brand bg-brand text-white"
                            : "border-border bg-white text-steel hover:border-brand/40",
                        )}
                      >
                        {anchor.label
                          .split(" ")
                          .map((w) => w[0])
                          .join("")}
                      </button>
                    ))}
                  </div>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">
                    object-position: {position}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Chế độ trọn ảnh căn giữa trên nền nhẹ — phù hợp sơ đồ / thiết
                  bị cần thấy đủ khung hình. Có thể dùng “Dùng ảnh gốc không
                  cắt” khi tải lên.
                </p>
              )}
            </div>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </div>

      <ImageCropDialog
        open={cropOpen}
        onOpenChange={setCropOpen}
        sourceFile={cropFile}
        sourceUrl={cropUrl}
        slotAspectRatio={aspectRatio}
        slotLabel={slotLabel}
        recommendedWidth={recommendedWidth}
        recommendedHeight={recommendedHeight}
        onComplete={(file) => {
          void uploadFile(file);
        }}
      />
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "border px-3 py-1.5 text-left text-sm transition",
        active
          ? "border-brand bg-brand text-white"
          : "border-border bg-white text-steel hover:border-brand/40",
      )}
    >
      <span className="block font-medium">{label}</span>
      <span
        className={cn(
          "font-mono text-[0.65rem]",
          active ? "text-white/80" : "text-muted-foreground",
        )}
      >
        {hint}
      </span>
    </button>
  );
}
